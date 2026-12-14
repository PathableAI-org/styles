/**
 * React CSS coverage check: every component imports the CSS its examples need,
 * and no more.
 *
 *   node harness/react-css.mjs [folder …]    default: every component folder
 *
 * The React examples are rendered by the parity harness, which records the CSS
 * the built `@pathableai/react` imports and the module import graph. A
 * component's CSS is every `.css` file reachable in that graph from the module
 * that defines it, inside the `@pathableai/react` package. Each CSS file is
 * classified by the `@pathableai/styles` manifest. Judged per component across
 * all of its examples, the check fails, naming the component and the file,
 * when:
 *
 * - a file needed by a `pathable-*` class in an example's output (closed over
 *   the manifest's `requires`) is imported by none of the components the
 *   example uses;
 * - a component imports a per-component file none of its examples need;
 * - a component imports base or utility CSS, which only the root stylesheet
 *   carries.
 *
 * With no React examples the check passes; with examples and no built package
 * it fails naming the build.
 */

import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import process from 'node:process'
import { parseArgs } from 'node:util'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { readFixtures } from '@pathableai/fixtures'

import { recordedImportGraph } from './css-imports.mjs'
import { fixturesRoot, packageRoot } from './fixtures-root.mjs'
import { classesIn, classOwners, modulesFor, readManifest } from './modules.mjs'
import { findBuiltPackageEntry, checkReactParity } from './react-parity.mjs'
import { exportPath, owningPackageRoot } from './react-server.mjs'

const STYLES_PACKAGE = '@pathableai/styles'
const ROOT_FILES = new Set(['styles.css', 'utilities.css'])

/** The package.json directory nearest above `file`, or undefined. */
function packageDirOf(file) {
  for (let dir = dirname(file); ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'package.json'))) return dir
    if (dirname(dir) === dir) return undefined
  }
}

/**
 * Classifies a CSS URL: `{ kind: 'module', file }`, `{ kind: 'root' }` for
 * base or utility CSS, or `{ kind: 'other' }`.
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

/** Why `file` is needed by `html`: the class that names it, or its requirer. */
function neededBecause(file, html, manifest) {
  const owners = classOwners(manifest)
  const name = manifest.modules.find((module) => module.file === file)?.name
  for (const cls of classesIn(html)) {
    if (cls.startsWith('pathable-') && owners.get(cls) === name) return cls
  }
  return 'a module the example uses requires it'
}

/**
 * Checks the React examples of the folders; options as for checkReactParity,
 * plus `manifest` (default: the styles package's manifest). Returns
 * `{ checked, errors, examples }`, where `examples` counts the examples found.
 */
export async function checkReactCss(folders, options = {}) {
  const root = options.root ?? fixturesRoot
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
  const prefix = pathToFileURL(`${owningPackageRoot(realEntry)}/`).href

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
      if (!imported.has(file)) {
        errors.push(
          `${where}: ${imports.join(' + ')}: ${file} is needed by ${neededBecause(file, html, manifest)} but no component the example uses imports it`,
        )
      }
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
  const { positionals } = parseArgs({ args: argv, allowPositionals: true })
  const named = positionals
    .flatMap((arg) => arg.split(/[\s,]+/u))
    .filter(Boolean)
  const { checked, errors, examples } = await checkReactCss(
    named.length > 0 ? named : undefined,
  )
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
