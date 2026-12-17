/**
 * Chooses which enrolled components the accessibility claims jobs run on a
 * pull request (docs/testing/accessibility-claims.md, "Affected components").
 *
 *   node harness/claims-affected.mjs --all <reason>
 *   node harness/claims-affected.mjs --base <ref> --paths-only
 *   node harness/claims-affected.mjs --base <ref> --base-styles <dir> [--head-styles <dir>]
 *
 * Writes `{ mode, reason, components }` to .cache/claims-affected.json (or
 * FIXTURES_CLAIMS_AFFECTED), which claims.mjs reads with `--affected`. `mode`
 * is `all` (every enrolled component, with a `reason`), `some` (the listed
 * `components`, each with its `reasons`) or `none` (no claims input changed).
 */

import { execFileSync } from 'node:child_process'
import {
  appendFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import process from 'node:process'

import {
  implementationOf,
  isComponentPage,
  readPages,
} from '@pathableai/component-pages'
import { readFixtures } from '@pathableai/fixtures'

import { enrolled } from '@pathableai/component-docs/claims-declaration'
import { installedStylesRoot } from './css.mjs'
import { cachePath, packageRoot, takeFixtures } from './fixtures-root.mjs'
import { modulesFor } from '@pathableai/component-docs/css-modules'

/**
 * Paths whose change can alter any claim, so every enrolled component runs:
 * the harness, the fixtures workspace's code (its reader and checks) and
 * manifest, its dependencies, the setup action,
 * the Node version file it reads and the workflow itself.
 */
const FULL_RUN_PATHS = [
  (path) => path.startsWith('harness/'),
  // The fixtures workspace's code: the reader and the data checks.
  (path) => path.startsWith('fixtures/checks/'),
  (path) => path === 'fixtures/package.json',
  (path) => path === 'pnpm-lock.yaml',
  (path) => path === 'pnpm-workspace.yaml',
  (path) => path.startsWith('patches/'),
  (path) => path.startsWith('.github/actions/setup/'),
  (path) => path === '.node-version',
  (path) => path === '.github/workflows/ci-full.yml',
]

/** The reason a changed path forces a full run, or null when none does. */
export function fullRunReason(changedPaths) {
  const path = changedPaths.find((candidate) =>
    FULL_RUN_PATHS.some((test) => test(candidate)),
  )
  return path === undefined
    ? null
    : `${path} changed, which can affect every claim`
}

const allResult = (reason) => ({ mode: 'all', reason, components: [] })

/** The manifest in `dir`, or null when it is missing or unreadable. */
function manifestIn(dir) {
  try {
    const manifest = JSON.parse(
      readFileSync(join(dir, 'manifest.json'), 'utf8'),
    )
    return Array.isArray(manifest?.modules) ? manifest : null
  } catch {
    return null
  }
}

/**
 * The modules whose compiled CSS differs between two builds, or the reason
 * the comparison cannot be made: `{ names }` or `{ problem }`.
 */
function changedModules(baseDir, headDir) {
  const base = manifestIn(baseDir)
  if (base === null)
    return { problem: `the base build's manifest is missing or unreadable` }
  const head = manifestIn(headDir)
  if (head === null)
    return { problem: `the head build's manifest is missing or unreadable` }
  const baseNames = new Set(base.modules.map(({ name }) => name))
  const headNames = new Set(head.modules.map(({ name }) => name))
  const added = [...headNames].filter((name) => !baseNames.has(name))
  const removed = [...baseNames].filter((name) => !headNames.has(name))
  if (added.length > 0 || removed.length > 0) {
    return {
      problem: [
        added.length > 0 ? `module ${added.join(', ')} added` : null,
        removed.length > 0 ? `module ${removed.join(', ')} removed` : null,
      ]
        .filter(Boolean)
        .join(' and '),
    }
  }
  const names = new Set()
  for (const module of head.modules) {
    const baseModule = base.modules.find(({ name }) => name === module.name)
    const read = (dir, file) => {
      try {
        return readFileSync(join(dir, file))
      } catch {
        return null
      }
    }
    const before = read(baseDir, baseModule.file)
    const after = read(headDir, module.file)
    if (before === null || after === null) {
      return { problem: `the compiled CSS of module ${module.name} is missing` }
    }
    if (!before.equals(after)) names.add(module.name)
  }
  return { names, base, head }
}

/** The folders of a styles package root the harness serves besides dist/css. */
const ASSET_DIRS = ['fonts', 'img']

/** Every file under the asset folders of `root`, as sorted relative paths. */
function assetFiles(root) {
  return ASSET_DIRS.flatMap((dir) => {
    try {
      return readdirSync(join(root, dir), { recursive: true })
        .map((file) => `${dir}/${file}`)
        .filter((path) => statSync(join(root, path)).isFile())
    } catch {
      return []
    }
  }).sort()
}

/** The first served asset added, removed or differing between two roots. */
function changedAsset(baseRoot, headRoot) {
  const base = new Set(assetFiles(baseRoot))
  const head = new Set(assetFiles(headRoot))
  const paths = [...new Set([...base, ...head])].sort()
  return paths.find(
    (path) =>
      !base.has(path) ||
      !head.has(path) ||
      !readFileSync(join(baseRoot, path)).equals(
        readFileSync(join(headRoot, path)),
      ),
  )
}

/**
 * The slugs of the pages whose internal stylesheet (`dist/internal/<slug>.css`,
 * the slug being the file's base name) was added, removed or changed between
 * two styles package roots, sorted.
 */
function changedInternalSlugs(baseRoot, headRoot) {
  const list = (root) => {
    try {
      return readdirSync(join(root, 'dist/internal')).filter((file) =>
        file.endsWith('.css'),
      )
    } catch {
      return []
    }
  }
  const base = new Set(list(baseRoot))
  const head = new Set(list(headRoot))
  return [...new Set([...base, ...head])]
    .filter(
      (file) =>
        !base.has(file) ||
        !head.has(file) ||
        !readFileSync(join(baseRoot, 'dist/internal', file)).equals(
          readFileSync(join(headRoot, 'dist/internal', file)),
        ),
    )
    .map((file) => file.slice(0, -'.css'.length))
    .sort()
}

/**
 * Chooses the components to run.
 *
 * `pages` are the head component pages, `changedPaths` the repository paths
 * the pull request changes, `baseStyles` and `headStyles` the
 * @pathableai/styles package roots of the base and head builds (each with
 * dist/css/manifest.json, and the fonts/ and img/ the harness serves) and
 * `root` the fixtures folder. Returns `{ mode, reason, components }`.
 */
export function affectedComponents({
  pages,
  changedPaths,
  baseStyles,
  headStyles,
  root,
}) {
  const full = fullRunReason(changedPaths)
  if (full !== null) return allResult(full)

  const changed = changedModules(
    join(baseStyles, 'dist/css'),
    join(headStyles, 'dist/css'),
  )
  if (changed.problem !== undefined) {
    return allResult(`cannot tell which modules changed: ${changed.problem}`)
  }
  const asset = changedAsset(baseStyles, headStyles)
  if (asset !== undefined) {
    return allResult(
      `served asset ${asset} changed, which any fixture may load`,
    )
  }

  const internal = changedInternalSlugs(baseStyles, headStyles)
  const owners = new Set(
    pages
      .filter(
        (candidate) =>
          implementationOf(candidate, 'styles')?.visibility === 'internal' &&
          enrolled(candidate),
      )
      .map((candidate) => candidate.slug),
  )
  const orphan = internal.find((slug) => !owners.has(slug))
  if (orphan !== undefined) {
    return allResult(
      `dist/internal/${orphan}.css changed and no enrolled page declaring an internal styles implementation owns it`,
    )
  }

  const components = []
  for (const page of pages.filter(
    (candidate) => isComponentPage(candidate) && enrolled(candidate),
  )) {
    const reasons = []
    if (changed.names.size > 0) {
      const loads = new Map()
      for (const [state, { source: html }] of readFixtures(root, {
        folders: [page.slug],
      })[0].fixtures) {
        const file = `${state}.html`
        const modules = new Set([
          ...modulesFor(html, changed.base),
          ...modulesFor(html, changed.head),
        ])
        for (const name of modules) {
          if (!changed.names.has(name)) continue
          loads.set(name, [...(loads.get(name) ?? []), `${page.slug}/${file}`])
        }
      }
      for (const name of [...loads.keys()].sort()) {
        reasons.push(
          `module ${name} changed (loaded by ${loads.get(name).join(', ')})`,
        )
      }
    }
    if (internal.includes(page.slug)) {
      reasons.push(`internal CSS dist/internal/${page.slug}.css changed`)
    }
    if (changedPaths.includes(`components/pages/${page.slug}.md`))
      reasons.push('component page changed')
    if (changedPaths.some((path) => path.startsWith(`fixtures/${page.slug}/`)))
      reasons.push('fixture folder changed')
    if (reasons.length > 0) components.push({ slug: page.slug, reasons })
  }
  return {
    mode: components.length > 0 ? 'some' : 'none',
    reason: null,
    components,
  }
}

/** Parses the command line; throws on a flag it does not know or a bad mix. */
export function parseAffectedArgs(args) {
  const { fixtures, rest: argv } = takeFixtures(args)
  const options = fixtures === undefined ? {} : { fixtures }
  const value = (index, flag, what) => {
    const next = argv[index]
    if (!next) throw new Error(`${flag} needs ${what}`)
    return next
  }
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--all') options.all = value((index += 1), arg, 'a reason')
    else if (arg === '--base')
      options.base = value((index += 1), arg, 'a git ref')
    else if (arg === '--base-styles')
      options.baseStyles = value((index += 1), arg, 'a folder')
    else if (arg === '--head-styles')
      options.headStyles = value((index += 1), arg, 'a folder')
    else if (arg === '--paths-only') options.pathsOnly = true
    else throw new Error(`unknown option ${arg}`)
  }
  if (options.all !== undefined) {
    if (Object.keys(options).length > 1)
      throw new Error('--all cannot be combined with other options')
    return options
  }
  if (options.base === undefined)
    throw new Error('name --all <reason> or --base <ref>')
  if (options.pathsOnly && (options.baseStyles || options.headStyles))
    throw new Error('--paths-only cannot be combined with --base-styles')
  if (!options.pathsOnly && options.baseStyles === undefined)
    throw new Error(
      '--base-styles <dir> is needed unless --paths-only is given',
    )
  return options
}

/** A Markdown job summary section for a result. */
export function renderAffectedSummary(result) {
  const lines = ['## Accessibility claims: affected components', '']
  if (result.mode === 'all') {
    lines.push(`Every enrolled component runs: ${result.reason}.`)
  } else if (result.mode === 'none') {
    lines.push('No enrolled component is affected; only declarations run.')
  } else {
    lines.push(
      ...result.components.map(
        ({ slug, reasons }) => `- ${slug}: ${reasons.join('; ')}`,
      ),
    )
  }
  return `${lines.join('\n')}\n`
}

const repoRoot = resolve(packageRoot, '..')

/** The repository paths changed from `base` to HEAD (merge-base diff). */
function changedPathsSince(base) {
  return execFileSync(
    'git',
    ['-c', 'core.quotepath=off', 'diff', '--name-only', `${base}...HEAD`],
    { cwd: repoRoot, encoding: 'utf8' },
  )
    .split('\n')
    .filter(Boolean)
}

function main(argv) {
  const options = parseAffectedArgs(argv)
  let result
  let decided = true
  if (options.all !== undefined) {
    result = allResult(options.all)
  } else {
    const changedPaths = changedPathsSince(options.base)
    if (options.pathsOnly) {
      const reason = fullRunReason(changedPaths)
      decided = reason !== null
      result = decided ? allResult(reason) : null
    } else {
      result = affectedComponents({
        pages: readPages(),
        changedPaths,
        root: options.fixtures,
        baseStyles: resolve(options.baseStyles),
        headStyles: resolve(options.headStyles ?? installedStylesRoot()),
      })
    }
  }

  if (result === null) {
    process.stdout.write(
      '[fixtures:affected] no path forces a full run; compare the builds next\n',
    )
  } else {
    const path = resolve(
      process.env.FIXTURES_CLAIMS_AFFECTED ?? cachePath('claims-affected.json'),
    )
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, `${JSON.stringify(result, null, 2)}\n`)
    if (result.mode === 'all') {
      process.stdout.write(
        `[fixtures:affected] every enrolled component: ${result.reason}\n`,
      )
    } else if (result.mode === 'none') {
      process.stdout.write(
        '[fixtures:affected] no enrolled component affected\n',
      )
    } else {
      for (const { slug, reasons } of result.components)
        process.stdout.write(
          `[fixtures:affected] ${slug}: ${reasons.join('; ')}\n`,
        )
    }
    if (process.env.GITHUB_STEP_SUMMARY)
      appendFileSync(
        process.env.GITHUB_STEP_SUMMARY,
        renderAffectedSummary(result),
      )
  }
  if (process.env.GITHUB_OUTPUT) {
    const lines = [`decided=${decided}`]
    if (result !== null) {
      lines.push(`mode=${result.mode}`, `affected=${JSON.stringify(result)}`)
    }
    appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`)
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    process.stderr.write(
      `[fixtures:affected] ${error.stack ?? error.message}\n`,
    )
    process.exitCode = 1
  }
}
