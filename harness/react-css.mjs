/**
 * React CSS coverage check: the root stylesheet brings in every component's
 * CSS, in the order of the styles CSS manifest, and no component imports any.
 *
 *   node harness/react-css.mjs [folder …]    default: every component folder
 *
 * The React examples are rendered by the parity harness, which records the CSS
 * the built `@pathableai/react` imports and the module import graph. A
 * component's CSS is every `.css` file reachable in that graph from the module
 * that defines it, inside the `@pathableai/react` package. Each CSS file is
 * classified by the `@pathableai/styles` manifest. The check fails, naming the
 * component or the root stylesheet and the file, when:
 *
 * - a component imports a per-component file, which only the root stylesheet
 *   `@pathableai/react/styles.css` carries;
 * - the root stylesheet does not import base, every component module of the
 *   manifest in manifest order, and utilities, each once and nothing else;
 * - a file needed by a `pathable-*` class in an example's output (closed over
 *   the manifest's `requires`) is not imported by the root stylesheet;
 * - the internal stylesheet `dist/internal/<slug>.css` of a component page
 *   whose styles implementation is internal, needed by an example exactly when
 *   its output renders a class the stylesheet defines, is imported by none of
 *   the components the example uses, or a component imports one none of its
 *   examples need;
 * - a component imports base or utility CSS, which only the root stylesheet
 *   carries.
 *
 * With no React examples the check passes; with examples and no built package
 * it fails naming the build.
 */

import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { readFixtures } from '@pathableai/fixtures'

import { recordedImportGraph } from '@pathableai/component-docs/css-imports'
import {
  fixturesFromArgv,
  foldersFromArgv,
  packageRoot,
} from './fixtures-root.mjs'
import {
  classesIn,
  classOwners,
  modulesFor,
} from '@pathableai/component-docs/css-modules'
import { installedStylesRoot } from './css.mjs'
import { readManifest } from './modules.mjs'
import { findBuiltPackageEntry, checkReactParity } from './react-parity.mjs'
import { exportPath, owningPackageRoot } from './react-server.mjs'

const STYLES_PACKAGE = '@pathableai/styles'
const ROOT_FILES = new Set(['styles.css', 'utilities.css'])

const ROOT_STYLESHEET = 'styles.css'
const STYLES_CSS = `${STYLES_PACKAGE}/css/`

/** The package.json directory nearest above `file`, or undefined. */
function packageDirOf(file) {
  for (let dir = dirname(file); ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'package.json'))) return dir
    if (dirname(dir) === dir) return undefined
  }
}

/** The `pathable-` classes in the selectors of an internal stylesheet's text. */
function classesInInternalCss(text) {
  const css = text
    .replace(/\/\*[\s\S]*?\*\//gu, '')
    .replace(/(["'])(?:\\.|(?!\1)[^\\])*\1/gu, '""')
  return new Set(
    [...css.matchAll(/\.(pathable-[\w-]*)/gu)].map((match) => match[1]),
  )
}

/**
 * The `pathable-` classes each internal stylesheet of the installed styles
 * package defines, by its file (`internal/<slug>.css`).
 */
function readInternalClasses() {
  const dir = join(installedStylesRoot(), 'dist', 'internal')
  if (!existsSync(dir)) return new Map()
  return new Map(
    readdirSync(dir)
      .filter((name) => name.endsWith('.css'))
      .map((name) => [
        `internal/${name}`,
        classesInInternalCss(readFileSync(join(dir, name), 'utf8')),
      ]),
  )
}

/**
 * Classifies a CSS URL: `{ kind: 'module', file }` (an internal stylesheet's
 * file is `internal/<slug>.css`), `{ kind: 'root' }` for base or utility CSS,
 * or `{ kind: 'other' }`.
 */
function classify(url) {
  const label = basename(fileURLToPath(url))
  return { ...classifyFile(url), label }
}

function classifyFile(url) {
  const path = fileURLToPath(url)
  const dir = packageDirOf(path)
  if (!dir) return { kind: 'other' }
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  if (pkg.name !== STYLES_PACKAGE) return { kind: 'other' }
  const inDist = relative(join(dir, 'dist'), path).split('\\').join('/')
  if (ROOT_FILES.has(inDist)) return { kind: 'root' }
  if (/^internal\/[^/]+\.css$/u.test(inDist)) {
    return { kind: 'module', file: inDist }
  }
  const manifestFile = join(dir, 'dist', 'css', 'manifest.json')
  if (!inDist.startsWith('css/') || !existsSync(manifestFile)) {
    return { kind: 'other' }
  }
  const { modules } = JSON.parse(readFileSync(manifestFile, 'utf8'))
  const found = modules.find(
    (module) => module.file === inDist.slice('css/'.length),
  )
  if (!found) return { kind: 'other' }
  if (found.name === 'base' || found.name === 'utilities') {
    return { kind: 'root' }
  }
  return { kind: 'module', file: found.file }
}

/** The `.css` URLs reachable from `start` inside `packageUrlPrefix`. */
function cssReachable(start, packageUrlPrefix) {
  const graph = recordedImportGraph()
  const seen = new Set()
  const queue = [start]
  const css = new Set()
  while (queue.length > 0) {
    const url = queue.shift()
    if (seen.has(url)) continue
    seen.add(url)
    if (new URL(url).pathname.endsWith('.css')) {
      css.add(url)
      continue
    }
    if (!url.startsWith(packageUrlPrefix)) continue
    queue.push(...(graph.get(url) ?? []))
  }
  return [...css]
}

/**
 * The problems of the root stylesheet of the React package at `packageDir`:
 * it must import base, every component module of the manifest in manifest
 * order, then utilities. Also returns `files`, the manifest files it imports.
 */
function checkRootStylesheet(packageDir, manifest) {
  const path = join(packageDir, ROOT_STYLESHEET)
  if (!existsSync(path)) {
    return { files: new Set(), errors: [`${ROOT_STYLESHEET}: is missing`] }
  }
  const text = readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//gu, '')
  const imported = [...text.matchAll(/@import\s+(['"])([^'"]+)\1\s*;/gu)].map(
    (match) => match[2],
  )
  const components = manifest.modules
    .map((module) => module.file)
    .filter((file) => !ROOT_FILES.has(file) && file !== 'base.css')
  const expected = ['base.css', ...components, 'utilities.css'].map(
    (file) => `${STYLES_CSS}${file}`,
  )
  const errors = []
  for (const specifier of expected) {
    if (!imported.includes(specifier)) {
      errors.push(`${ROOT_STYLESHEET}: does not import ${specifier}`)
    }
  }
  const seen = new Set()
  for (const specifier of imported) {
    if (!expected.includes(specifier)) {
      errors.push(
        `${ROOT_STYLESHEET}: imports ${specifier}, which is not base, utilities or a component module of the styles manifest`,
      )
    } else if (seen.has(specifier)) {
      errors.push(`${ROOT_STYLESHEET}: imports ${specifier} more than once`)
    }
    seen.add(specifier)
  }
  const present = expected.filter((specifier) => seen.has(specifier))
  const actual = [...seen].filter((specifier) => expected.includes(specifier))
  const at = present.findIndex(
    (specifier, index) => actual[index] !== specifier,
  )
  if (at !== -1) {
    errors.push(
      `${ROOT_STYLESHEET}: imports ${actual[at]} where the styles manifest order puts ${present[at]}`,
    )
  }
  const files = new Set(
    present.map((specifier) => specifier.slice(STYLES_CSS.length)),
  )
  return { files, errors }
}

/** Why `file` is needed by `html`: the class that names it, or its requirer. */
function neededBecause(file, html, manifest, internal) {
  const own = internal.get(file)
  if (own) {
    return [...classesIn(html)].find((cls) => own.has(cls))
  }
  const owners = classOwners(manifest)
  const name = manifest.modules.find((module) => module.file === file)?.name
  for (const cls of classesIn(html)) {
    if (cls.startsWith('pathable-') && owners.get(cls) === name) return cls
  }
  return 'a module the example uses requires it'
}

/**
 * Checks the React examples of the folders; options as for checkReactParity,
 * plus `manifest` (default: the styles package's manifest) and
 * `internalClasses` (a Map from `internal/<slug>.css` to the set of classes it
 * defines; default: read from the installed styles package). Returns
 * `{ checked, errors, examples }`, where `examples` counts the examples found.
 */
export async function checkReactCss(folders, options = {}) {
  const root = options.root
  const examples = readFixtures(root, { folders }).reduce(
    (total, record) => total + record.examples.size,
    0,
  )
  const parity = await checkReactParity(folders, options)
  if (parity.rendered === undefined || parity.rendered.length === 0) {
    return { checked: 0, errors: parity.errors.filter(isNotBuilt), examples }
  }

  const errors = []
  const manifest = options.manifest ?? readManifest()
  const internal = options.internalClasses ?? readInternalClasses()
  const entry = findBuiltPackageEntry(
    options.moduleDir ??
      join(packageRoot, 'node_modules', '.cache', 'react-parity'),
  )
  if (!entry) {
    return {
      checked: 0,
      errors: [
        'cannot find the built @pathableai/react entry; run `pnpm --filter @pathableai/react build`',
      ],
      examples,
    }
  }
  const realEntry = realpathSync(entry)
  const packageDir = owningPackageRoot(realEntry)
  const prefix = pathToFileURL(`${packageDir}/`).href
  const rootSheet = checkRootStylesheet(packageDir, manifest)
  errors.push(...rootSheet.errors)

  const cssOf = new Map()
  const filesOf = (name) => {
    if (!cssOf.has(name)) {
      const path = exportPath(realEntry, name) ?? [realEntry]
      const start = pathToFileURL(path.at(-1)).href
      cssOf.set(name, cssReachable(start, prefix).map(classify))
    }
    return cssOf.get(name)
  }

  const needed = new Map()
  const used = new Map()
  for (const { where, imports, html } of parity.rendered) {
    const files = modulesFor(html, manifest)
      .filter((name) => name !== 'base' && name !== 'utilities')
      .map((name) => manifest.modules.find((m) => m.name === name).file)
    const rendered = classesIn(html)
    for (const [file, classes] of internal) {
      if ([...classes].some((cls) => rendered.has(cls))) {
        files.push(file)
      }
    }
    needed.set(where, files)
    const imported = new Set()
    for (const name of imports) {
      if (!used.has(name)) used.set(name, new Set())
      for (const file of files) used.get(name).add(file)
      for (const entryCss of filesOf(name)) {
        if (entryCss.kind === 'module') imported.add(entryCss.file)
      }
    }
    for (const file of files) {
      const own = internal.has(file)
      if ((own ? imported : rootSheet.files).has(file)) continue
      const missing = own
        ? 'no component the example uses imports it'
        : 'the root stylesheet does not import it'
      errors.push(
        `${where}: ${imports.join(' + ')}: ${file} is needed by ${neededBecause(file, html, manifest, internal)} but ${missing}`,
      )
    }
  }

  for (const [name, wanted] of used) {
    for (const css of filesOf(name)) {
      if (css.kind === 'root') {
        errors.push(
          `${name}: imports ${css.label}; base and utility CSS come only from the root stylesheet`,
        )
      } else if (css.kind === 'other') {
        errors.push(
          `${name}: imports ${css.label}, which is not a per-component file in the styles manifest`,
        )
      } else if (!internal.has(css.file)) {
        errors.push(
          `${name}: imports ${css.file}; component CSS comes only from the root stylesheet`,
        )
      } else if (!wanted.has(css.file)) {
        errors.push(
          `${name}: imports ${css.file}, which none of its examples need`,
        )
      }
    }
  }
  return {
    checked: parity.rendered.length,
    errors: [...new Set(errors)],
    examples,
  }
}

/** Whether a parity error is the not-built failure, which this check repeats. */
function isNotBuilt(error) {
  return /is not built/u.test(error)
}

async function main(argv) {
  const named = foldersFromArgv(argv)
  const { checked, errors, examples } = await checkReactCss(named, {
    root: fixturesFromArgv(argv),
  })
  for (const error of errors)
    process.stderr.write(`[fixtures:react-css] ${error}\n`)
  if (examples === 0 && errors.length === 0) {
    process.stdout.write(
      '[fixtures:react-css] no React examples; nothing to check\n',
    )
    return
  }
  if (checked === 0 && errors.length === 0) {
    process.stdout.write(
      `[fixtures:react-css] 0 of ${examples} example(s) checked; the rest did not render and are left to the parity check\n`,
    )
    return
  }
  const skipped = examples - checked
  const count =
    skipped > 0
      ? `${checked} of ${examples} example(s) checked (${skipped} did not render; left to the parity check)`
      : `${checked} example(s) checked`
  process.stdout.write(
    `[fixtures:react-css] ${count}; ${errors.length} problem(s)\n`,
  )
  if (errors.length > 0) process.exitCode = 1
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`[fixtures:react-css] ${error.message}\n`)
    process.exitCode = 1
  })
}
