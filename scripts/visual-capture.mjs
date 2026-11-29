#!/usr/bin/env node

/**
 * Visual capture: the mechanical half of a visual review.
 *
 * First classifies the diff (scripts/visual-capture/classify.mjs): when no
 * changed path can change the compiled styles or the fixture markup, it stops
 * with the verdict `not-required`. Otherwise it builds the styles package at
 * the base and head revisions in detached worktrees and compares the built
 * outputs; when they are identical and no fixture file changed, it stops with
 * `no-render-change`. Failing both, it chooses the fixture files "What it
 * captures" in docs/engineering/visual-review.md names, renders each in the
 * fixture harness page with the compiled bundle at both revisions, compares
 * each pair, measures contrast at the head, and writes a manifest of files
 * and numbers with a verdict. It judges nothing about what it renders; the
 * visual reviewer does. Output stays quiet so whoever runs it spends few
 * tokens: build logs go to files, and stdout is a short summary.
 *
 * Usage:
 *   node scripts/visual-capture.mjs [--base <sha> --head <sha>] [--out <dir>]
 *     [--fixture <folder|folder/file.html> ...] [--viewport <name> ...]
 *                             a full run. Give both revisions or neither.
 *                             With neither, a dirty working tree is compared
 *                             with HEAD through a snapshot commit (built
 *                             without touching the index, branch or stash
 *                             list) and a clean one is HEAD~1 against HEAD.
 *                             Without --out a fresh temporary directory is
 *                             used; the last line printed is `Output: <dir>`.
 *                             An --out inside the repository is refused.
 *                             --fixture (repeatable; a folder or a file)
 *                             replaces the captured fixture files and skips
 *                             the not-required and no-render-change stops;
 *                             --viewport (mobile, tablet, desktop;
 *                             repeatable) narrows the viewports.
 *   node scripts/visual-capture.mjs [--base <sha> --head <sha>] --classify
 *                             the gate only, no build: prints the verdict and
 *                             the render paths with their reasons; exit 0 when
 *                             a review is required, 3 when it is not
 *   node scripts/visual-capture.mjs --base <sha> --head <sha> --out <dir>
 *     --only --fixture <folder|folder/file.html> [--fixture ...]
 *     [--viewport <name> ...]
 *                             re-capture the named fixture files, reusing the
 *                             built worktrees; writes recapture-<n>.json
 *   node scripts/visual-capture.mjs --out <dir> --clean
 *                             remove the worktrees under <dir>
 *
 * With the verdict `no-render-change` or `no-difference` no reviewer runs, so
 * the script removes the worktrees itself and prints `Worktrees removed.`; for
 * `review` and for errors it leaves them for the reviewer and --only.
 *
 * The manifest is <dir>/manifest.json (or <dir>/recapture-<n>.json with
 * --only). Beside it the script writes a static, self-contained HTML report
 * (report.html, or recapture-<n>.html) and prints `Report: <path>` before the
 * final `Output: <dir>` line. The manifest's `verdict` is `not-required` (no
 * path can change what is captured), `no-render-change` (the built outputs
 * are identical and no fixture file changed), `no-difference` (every capture
 * matched) or `review` (the reviewer judges). Exit status: 0 when every capture ran or none was
 * needed, 1 when a build or a capture failed (the manifest says which), 2 on
 * bad arguments, 3 with --classify when no review is required.
 */

import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  createWriteStream,
  mkdtempSync,
  realpathSync,
  rmSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'

import { ORIGIN, serve } from '../fixtures/harness/axe.mjs'
import { allFolders, fixtureFiles } from '../fixtures/harness/folders.mjs'
import { renderPage } from '../fixtures/harness/modules.mjs'
import { classifyChanges, isFixtureHtml } from './visual-capture/classify.mjs'
import { renderReport } from './visual-capture/report.mjs'
import {
  changedRules,
  conditionsForRules,
  moduleTouch,
} from './visual-capture/css-diff.mjs'
import {
  DIFF_THRESHOLD,
  collectContrast,
  diffRgba,
} from './visual-capture/measure.mjs'
import {
  COMPARED_DIRS,
  classifyOutputChanges,
  compareTrees,
  isHashed,
} from './visual-capture/precheck.mjs'
import {
  WORKING_TREE,
  chooseViewports,
  expandFixtureRequests,
  isFixtureRequest,
  isOutputInsideRepo,
  resolveRevisions,
  selectionDifference,
} from './visual-capture/invocation.mjs'
import {
  VIEWPORTS,
  VIEWPORT_NAMES,
  captureVerdict,
  chooseFixtures,
  stageOneConditions,
  recaptureConditions,
  stageTwoConditions,
} from './visual-capture/select.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const SCHEMA_VERSION = 3
const CONCURRENCY = 4
const STYLES_DIST = 'packages/styles/dist'
const MANIFEST_FILE = `${STYLES_DIST}/css/manifest.json`
const NOT_FOLDERS = new Set(['harness', 'scripts', 'node_modules'])

function usage(message) {
  console.error(
    `${message}\nSee the usage notes at the top of ${relative(process.cwd(), import.meta.filename)}.`,
  )
  process.exit(2)
}

const { values: args } = parseArgs({
  options: {
    base: { type: 'string' },
    head: { type: 'string' },
    out: { type: 'string' },
    fixture: { type: 'string', multiple: true, default: [] },
    only: { type: 'boolean', default: false },
    classify: { type: 'boolean', default: false },
    clean: { type: 'boolean', default: false },
    viewport: { type: 'string', multiple: true, default: [] },
  },
})

const usageOf = (task) => {
  try {
    return task()
  } catch (error) {
    return usage(error.message)
  }
}

if (args.only && args.fixture.length === 0)
  usage('--only needs at least one --fixture.')
for (const request of args.fixture) {
  if (!isFixtureRequest(request))
    usage(`--fixture ${request} is not <folder> or <folder>/<file>.html.`)
}
const VIEWPORT_CHOICE = usageOf(() => chooseViewports(args.viewport))
if (!args.out && (args.only || args.clean)) usage('--out <dir> is required.')
if (args.out && isOutputInsideRepo(resolve(args.out), ROOT, realpathSync)) {
  usage(
    `--out ${args.out} is inside the repository; use a directory outside it.`,
  )
}
// Without --out, the temporary directory is made after validation (below).
let OUT = args.out ? resolve(args.out) : args.classify ? resolve('.') : null
let WORKTREES = null
const setOutput = (dir) => {
  OUT = dir
  WORKTREES = {
    base: join(OUT, 'worktrees/base'),
    head: join(OUT, 'worktrees/head'),
  }
}
if (OUT) setOutput(OUT)

/** Run a command; resolve with its exit code, sending output to `log` when given. */
function run(command, commandArgs, { cwd = ROOT, log } = {}) {
  return new Promise((resolvePromise) => {
    const child = spawn(command, commandArgs, {
      cwd,
      stdio: log ? ['ignore', 'pipe', 'pipe'] : ['ignore', 'pipe', 'inherit'],
      env: { ...process.env, CI: '1' },
    })
    let stdout = ''
    // Both pipes share one log stream, so neither may end it: the stream ends
    // when the child closes, and the promise resolves once it has flushed.
    const stream = log ? createWriteStream(log) : null
    if (stream) {
      child.stdout.pipe(stream, { end: false })
      child.stderr.pipe(stream, { end: false })
    } else {
      child.stdout.on('data', (chunk) => (stdout += chunk))
    }
    const finish = (code) => {
      if (!stream) return resolvePromise({ code, stdout })
      stream.end(() => resolvePromise({ code, stdout }))
    }
    child.on('close', (code) => finish(code ?? 1))
    child.on('error', () => finish(1))
  })
}

async function git(...gitArgs) {
  const { code, stdout } = await run('git', gitArgs)
  if (code !== 0) throw new Error(`git ${gitArgs.join(' ')} failed`)
  return stdout.trim()
}

function tail(file, lines = 30) {
  if (!existsSync(file)) return ''
  return readFileSync(file, 'utf8')
    .trimEnd()
    .split('\n')
    .slice(-lines)
    .join('\n')
}

/** Remove the base and head worktrees under the output directory. */
async function removeWorktrees() {
  for (const dir of Object.values(WORKTREES)) {
    if (existsSync(dir))
      await run('git', ['worktree', 'remove', '--force', dir])
  }
  await run('git', ['worktree', 'prune'])
}

if (args.clean) {
  await removeWorktrees()
  console.log(`Removed the capture worktrees under ${OUT}.`)
  process.exit(0)
}

const SNAPSHOT_LABEL = 'working tree'

/** A commit of the working tree, made without touching the index, refs or stash. */
async function snapshotWorkingTree() {
  const index = join(
    mkdtempSync(join(tmpdir(), 'visual-capture-index-')),
    'index',
  )
  const env = {
    ...process.env,
    GIT_INDEX_FILE: index,
    GIT_AUTHOR_NAME: 'visual-capture',
    GIT_AUTHOR_EMAIL: 'visual-capture@localhost',
    GIT_COMMITTER_NAME: 'visual-capture',
    GIT_COMMITTER_EMAIL: 'visual-capture@localhost',
  }
  const exec = (gitArgs) => {
    const result = spawnSync('git', gitArgs, {
      cwd: ROOT,
      env,
      encoding: 'utf8',
      maxBuffer: 1 << 30,
    })
    if (result.status !== 0)
      throw new Error(`git ${gitArgs.join(' ')} failed: ${result.stderr}`)
    return result.stdout.trim()
  }
  try {
    const date = exec(['log', '-1', '--format=%cI', 'HEAD'])
    env.GIT_AUTHOR_DATE = date
    env.GIT_COMMITTER_DATE = date
    exec(['read-tree', 'HEAD'])
    exec(['add', '-A'])
    const tree = exec(['write-tree'])
    return exec([
      'commit-tree',
      tree,
      '-p',
      'HEAD',
      '-m',
      'visual-capture working-tree snapshot',
    ])
  } finally {
    rmSync(dirname(index), { recursive: true, force: true })
  }
}

let revisions
if (args.only) {
  if (!args.base || !args.head)
    usage('--base <sha> and --head <sha> are required.')
  revisions = { base: args.base, head: args.head, source: 'explicit' }
} else {
  const dirty =
    !args.base && !args.head && (await git('status', '--porcelain')) !== ''
  revisions = usageOf(() =>
    resolveRevisions({ base: args.base, head: args.head, dirty }),
  )
  if (revisions.source === 'last-commit') {
    const parents = await git('rev-list', '--parents', '-n', '1', 'HEAD')
    if (parents.split(' ').length < 2)
      usage('HEAD has no parent commit; give --base and --head.')
  }
}

const sha = {}
for (const side of ['base', 'head']) {
  if (revisions[side] === WORKING_TREE) {
    sha.head = await snapshotWorkingTree()
    continue
  }
  try {
    sha[side] = await git(
      'rev-parse',
      '--verify',
      `${revisions[side]}^{commit}`,
    )
  } catch {
    usage(`${side} ${revisions[side]} is not a commit in this repository.`)
  }
}
const revisionsRecord = {
  source: revisions.source,
  base: revisions.base,
  head: revisions.head === WORKING_TREE ? SNAPSHOT_LABEL : revisions.head,
}
const revisionsNote = {
  explicit: 'explicit revisions',
  'working-tree': `working tree snapshot ${sha.head.slice(0, 7)}`,
  'last-commit': 'clean working tree',
}[revisions.source]
console.log(
  revisions.source === 'working-tree'
    ? `Revisions: ${revisionsRecord.base}..${revisionsNote}`
    : `Revisions: ${revisionsRecord.base}..${revisionsRecord.head} (${revisionsNote})`,
)

// Expand --fixture requests against the head's fixture files before building.
const requestedFixtures =
  args.fixture.length > 0
    ? (() => {
        const ids = (
          spawnSync(
            'git',
            ['ls-tree', '-r', '--name-only', sha.head, '--', 'fixtures/'],
            { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 30 },
          ).stdout ?? ''
        )
          .split('\n')
          .filter((path) => path && isFixtureHtml(path))
          .map((path) => path.slice('fixtures/'.length))
        const { fixtures: expanded, unknown } = expandFixtureRequests(
          args.fixture,
          ids,
        )
        if (unknown.length > 0)
          usage(
            `--fixture ${unknown.join(', ')} matches no fixture file at the head.`,
          )
        return expanded
      })()
    : null
const overridden = !args.only && requestedFixtures !== null

const changed = (
  await git('diff', '--name-status', '--no-renames', `${sha.base}..${sha.head}`)
)
  .split('\n')
  .filter(Boolean)
  .map((line) => {
    const [status, ...paths] = line.split('\t')
    return { status, path: paths.at(-1) }
  })

/** A file's text at a revision, or `null` when the path is missing there. */
function readAt(side, path) {
  const result = spawnSync('git', ['show', `${sha[side]}:${path}`], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 1 << 30,
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  return result.status === 0 ? result.stdout : null
}

const classification = classifyChanges({ changes: changed, readFile: readAt })
const renderPaths = classification.paths.filter((entry) => entry.render)

if (args.classify) {
  const noneCount = classification.paths.length - renderPaths.length
  console.log(
    [
      `Verdict: ${classification.required ? 'review required' : 'not required'}`,
      ...renderPaths.map((entry) => `render ${entry.path}: ${entry.reason}`),
      `${noneCount} path(s) cannot lead to a capture.`,
    ].join('\n'),
  )
  process.exit(classification.required ? 0 : 3)
}

if (!OUT) setOutput(mkdtempSync(join(tmpdir(), 'visual-capture-')))
mkdirSync(join(OUT, 'logs'), { recursive: true })

const errors = []
const runName = args.only
  ? `recapture-${readdirSync(OUT).filter((name) => name.startsWith('recapture-') && name.endsWith('.json')).length + 1}`
  : 'captures'

/** The manifest keys of a run that computed nothing. */
const EMPTY = {
  precheck: { status: 'skipped' },
  outputs: { everyFixture: null, modules: [] },
  diffConditions: [],
  selection: {
    automatic: [],
    captured: [],
    viewports: [...VIEWPORT_NAMES],
    requested: { fixtures: null, viewports: null },
  },
  removedFixtures: [],
  pairs: [],
}

/** The path of the last report written, printed by `finish`. */
let reportFile = null

/** Write a manifest and its report, and print the summary; the caller exits. */
function writeManifest(manifest, lines = []) {
  const file = join(OUT, args.only ? `${runName}.json` : 'manifest.json')
  const full = {
    schemaVersion: SCHEMA_VERSION,
    baseSha: sha.base,
    headSha: sha.head,
    revisions: revisionsRecord,
    run: runName,
    createdAt: new Date().toISOString(),
    rules: 'docs/engineering/visual-review.md#what-it-captures',
    threshold: DIFF_THRESHOLD,
    changedPaths: changed,
    gate: classification,
    ...EMPTY,
    ...manifest,
    errors,
  }
  const written = {
    schemaVersion: full.schemaVersion,
    baseSha: full.baseSha,
    headSha: full.headSha,
    revisions: revisionsRecord,
    run: full.run,
    createdAt: full.createdAt,
    rules: full.rules,
    threshold: full.threshold,
    changedPaths: full.changedPaths,
    gate: full.gate,
    precheck: full.precheck,
    outputs: full.outputs,
    diffConditions: full.diffConditions,
    selection: full.selection,
    removedFixtures: full.removedFixtures,
    pairs: full.pairs,
    errors: full.errors,
    verdict: full.verdict,
  }
  writeFileSync(file, `${JSON.stringify(written, null, 2)}\n`)
  reportFile = join(OUT, args.only ? `${runName}.html` : 'report.html')
  writeFileSync(reportFile, renderReport(written))
  console.log(
    [`Manifest: ${file}`, `Verdict: ${manifest.verdict}`, ...lines].join('\n'),
  )
}

/** Print the report path and the output directory as the last line, and exit. */
function finish(code) {
  if (reportFile) console.log(`Report: ${reportFile}`)
  console.log(`Output: ${OUT}`)
  process.exit(code)
}

if (!classification.required && !args.only && !overridden) {
  writeManifest(
    {
      verdict: 'not-required',
      precheck: { status: 'skipped', reason: 'not required' },
    },
    ['No changed path can lead to a capture.'],
  )
  finish(0)
}

// ---------------------------------------------------------------------------
// Worktrees and builds
// ---------------------------------------------------------------------------

async function prepare(side) {
  const dir = WORKTREES[side]
  const current = existsSync(dir)
    ? (await run('git', ['-C', dir, 'rev-parse', 'HEAD'])).stdout.trim()
    : null
  if (current !== sha[side]) {
    if (existsSync(dir))
      await run('git', ['worktree', 'remove', '--force', dir])
    mkdirSync(dirname(dir), { recursive: true })
    const added = await run(
      'git',
      ['worktree', 'add', '--detach', dir, sha[side]],
      {
        log: join(OUT, 'logs', `${side}-worktree.log`),
      },
    )
    if (added.code !== 0) return `worktree (see logs/${side}-worktree.log)`
  }
  const steps = [
    ['install', ['install', '--frozen-lockfile']],
    ['build-styles', ['--filter', '@pathableai/styles', 'build']],
  ]
  const done = join(dir, '.visual-capture-built')
  const built = existsSync(done) ? readFileSync(done, 'utf8').split('\n') : []
  for (const [name, pnpmArgs] of steps) {
    if (built.includes(name)) continue
    const log = join(OUT, 'logs', `${side}-${name}.log`)
    console.log(`${side}: ${name}`)
    const { code } = await run('pnpm', pnpmArgs, { cwd: dir, log })
    if (code !== 0) {
      errors.push({
        step: `${side} ${name}`,
        log: relative(OUT, log),
        tail: tail(log),
      })
      return `${name} (see logs/${side}-${name}.log)`
    }
    built.push(name)
    writeFileSync(done, built.join('\n'))
  }
  return null
}

const failures = {}
for (const side of ['base', 'head']) failures[side] = await prepare(side)
for (const side of ['base', 'head']) {
  if (failures[side])
    errors.push({ step: `${side} build`, detail: failures[side] })
}
if (failures.base || failures.head) {
  writeManifest(
    {
      verdict: 'review',
      precheck: { status: 'skipped', reason: 'a build failed' },
    },
    errors.map((error) => `Error: ${error.step}: ${error.detail ?? error.log}`),
  )
  finish(1)
}

// ---------------------------------------------------------------------------
// Compared outputs and fixture files
// ---------------------------------------------------------------------------

/** SHA-256 of every hashed file under the compared output directories. */
function hashOutputs(side) {
  const hashes = new Map()
  const walk = (dir) => {
    for (const name of readdirSync(join(WORKTREES[side], dir))) {
      const path = `${dir}/${name}`
      if (statSync(join(WORKTREES[side], path)).isDirectory()) walk(path)
      else if (isHashed(path)) {
        hashes.set(
          path,
          createHash('sha256')
            .update(readFileSync(join(WORKTREES[side], path)))
            .digest('hex'),
        )
      }
    }
  }
  for (const dir of COMPARED_DIRS) {
    if (existsSync(join(WORKTREES[side], dir))) walk(dir)
  }
  return hashes
}

/** The fixture files of a worktree, as `[{ fixture, html }]`. */
function readFixtures(side) {
  const root = join(WORKTREES[side], 'fixtures')
  if (!existsSync(root)) return []
  return allFolders(root)
    .filter((folder) => !NOT_FOLDERS.has(folder))
    .flatMap((folder) =>
      fixtureFiles(folder, root).map((file) => ({
        fixture: `${folder}/${file}`,
        html: readFileSync(join(root, folder, file), 'utf8'),
      })),
    )
}

/** A file under a worktree as text, or `''` when it is missing. */
function readBuilt(side, path) {
  const file = join(WORKTREES[side], path)
  return existsSync(file) ? readFileSync(file, 'utf8') : ''
}

/** The parsed styles CSS manifest of a worktree, or `null`. */
function readManifestOf(side) {
  const file = join(WORKTREES[side], MANIFEST_FILE)
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
}

const fixtures = { base: readFixtures('base'), head: readFixtures('head') }
const changedFixtures = new Set(
  changed
    .filter(({ status, path }) => 'AM'.includes(status) && isFixtureHtml(path))
    .map(({ path }) => path.slice('fixtures/'.length)),
)
const headIds = new Set(fixtures.head.map((entry) => entry.fixture))
const removedFixtures = fixtures.base
  .map((entry) => entry.fixture)
  .filter((id) => !headIds.has(id))

const baseHashes = hashOutputs('base')
const headHashes = hashOutputs('head')
const compared = compareTrees(baseHashes, headHashes)
const precheck = {
  status: compared.same ? 'same' : 'different',
  files: { base: baseHashes.size, head: headHashes.size },
  added: compared.added,
  removed: compared.removed,
  changed: compared.changed,
  total: compared.total,
}

if (compared.same && changedFixtures.size === 0 && !args.only && !overridden) {
  writeManifest({ verdict: 'no-render-change', precheck, removedFixtures }, [
    `The compiled styles outputs are identical (${baseHashes.size} files).`,
  ])
  await removeWorktrees()
  console.log('Worktrees removed.')
  finish(0)
}

// ---------------------------------------------------------------------------
// Changed modules, conditions and fixture choice
// ---------------------------------------------------------------------------

const outputChanges = classifyOutputChanges([
  ...compared.all.added,
  ...compared.all.removed,
  ...compared.all.changed,
])
const manifests = { base: readManifestOf('base'), head: readManifestOf('head') }
const moduleMap = (manifest) =>
  new Map((manifest?.modules ?? []).map((module) => [module.name, module]))
const modulesBy = {
  base: moduleMap(manifests.base),
  head: moduleMap(manifests.head),
}
const changedFiles = new Set([
  ...compared.all.added,
  ...compared.all.removed,
  ...compared.all.changed,
])
const cssPath = (module) => `${STYLES_DIST}/css/${module.file}`

const changedModules = []
const ruleSets = []
for (const name of new Set([
  ...modulesBy.base.keys(),
  ...modulesBy.head.keys(),
])) {
  if (name === 'base') continue
  const before = modulesBy.base.get(name)
  const after = modulesBy.head.get(name)
  if (!before || !after) {
    ruleSets.push(
      changedRules(
        before ? readBuilt('base', cssPath(before)) : '',
        after ? readBuilt('head', cssPath(after)) : '',
      ),
    )
    changedModules.push({ name, selectors: null })
  } else if (
    changedFiles.has(cssPath(before)) ||
    changedFiles.has(cssPath(after))
  ) {
    const rules = changedRules(
      readBuilt('base', cssPath(before)),
      readBuilt('head', cssPath(after)),
    )
    ruleSets.push(rules)
    changedModules.push({ name, selectors: moduleTouch(rules) })
  } else if (
    outputChanges.manifestChanged &&
    JSON.stringify(before) !== JSON.stringify(after)
  ) {
    // Only the manifest entry changed (classes or requires): which fixtures
    // use the module is what changed, so the module choice reads the manifest.
    changedModules.push({ name, selectors: null })
  }
}
for (const path of [
  `${STYLES_DIST}/theme-default.css`,
  `${STYLES_DIST}/css/base.css`,
]) {
  if (changedFiles.has(path)) {
    ruleSets.push(
      changedRules(readBuilt('base', path), readBuilt('head', path)),
    )
  }
}
const diffConditions = conditionsForRules(ruleSets.flat())

const { automatic, removed } = chooseFixtures({
  head: fixtures.head,
  base: fixtures.base,
  changedFixtures,
  modules: changedModules,
  manifests,
  everyFixture: outputChanges.everyFixture,
})
const automaticIds = automatic.map((entry) => entry.fixture)
const captured = requestedFixtures ?? automaticIds

// ---------------------------------------------------------------------------
// Rendering and capturing
// ---------------------------------------------------------------------------

const CAPTURES = join(OUT, runName)
mkdirSync(CAPTURES, { recursive: true })

const STILL = `*, *::before, *::after {
  animation-duration: 0s !important; animation-delay: 0s !important;
  transition-duration: 0s !important; transition-delay: 0s !important;
  caret-color: transparent !important; }`

const BUNDLE_PAGE = renderPage(['/dist/styles.css'])
const htmlOf = {
  base: new Map(fixtures.base.map((entry) => [entry.fixture, entry.html])),
  head: new Map(fixtures.head.map((entry) => [entry.fixture, entry.html])),
}

async function mapLimit(items, worker) {
  const results = new Array(items.length)
  let next = 0
  const lane = async () => {
    while (next < items.length) {
      const index = next++
      results[index] = await worker(items[index])
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, items.length) }, lane),
  )
  return results
}

const browser = await chromium.launch()

/**
 * Open a fixture in the harness page of one revision, with the condition set
 * up. Returns `{ context, page }`; the caller closes the context. Throws when
 * an asset request found no file.
 */
async function openFixture({ side, fixture, viewport, condition }) {
  const context = await browser.newContext({
    viewport: VIEWPORTS[viewport],
    deviceScaleFactor: 1,
    reducedMotion: condition === 'reduced-motion' ? 'reduce' : 'no-preference',
    forcedColors: condition === 'forced-colors' ? 'active' : 'none',
  })
  try {
    const missing = new Set()
    // The markup is in the served page, so networkidle awaits its images and
    // sprite requests and a late 404 reaches `missing`.
    const state = {
      html: BUNDLE_PAGE.replace(
        '<main id="fixture"></main>',
        () => `<main id="fixture">${htmlOf[side].get(fixture)}</main>`,
      ),
    }
    await serve(
      context,
      join(WORKTREES[side], 'packages/styles'),
      missing,
      state,
    )
    const page = await context.newPage()
    await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle', timeout: 60_000 })
    await page.evaluate(() =>
      Promise.all(
        [...globalThis.document.images].map((image) =>
          image.complete ? null : image.decode().catch(() => null),
        ),
      ),
    )
    await page.addStyleTag({ content: STILL })
    if (condition === 'text-200') {
      await page.evaluate(() => {
        globalThis.document.documentElement.style.fontSize = '200%'
      })
    }
    await page.evaluate(() => globalThis.document.fonts.ready)
    if (condition === 'focus') await page.keyboard.press('Tab')
    await page.evaluate(
      () =>
        new Promise((done) =>
          globalThis.requestAnimationFrame(() =>
            globalThis.requestAnimationFrame(done),
          ),
        ),
    )
    if (missing.size > 0) {
      throw new Error(`missing assets: ${[...missing].sort().join(', ')}`)
    }
    return { context, page }
  } catch (error) {
    await context.close()
    throw error
  }
}

async function capture(item, file) {
  let opened
  try {
    opened = await openFixture(item)
    await opened.page.screenshot({
      path: file,
      fullPage: true,
      animations: 'disabled',
    })
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error.message.split('\n')[0] }
  } finally {
    await opened?.context.close()
  }
}

/** The contrast rows of a fixture at the head, for the condition. */
async function measureContrast(item) {
  let opened
  try {
    opened = await openFixture({ ...item, side: 'head' })
    await opened.page.addScriptTag({
      content: `globalThis.__collectContrast = ${collectContrast.toString()}`,
    })
    const rows = await opened.page.evaluate(() =>
      globalThis.__collectContrast(),
    )
    return rows.filter(
      (row) => (item.condition === 'focus') === (row.kind === 'focus'),
    )
  } catch {
    return []
  } finally {
    await opened?.context.close()
  }
}

/** Compare two PNG files in the browser; write the difference image. */
async function compare(baseFile, headFile, diffFile) {
  const page = await browser.newPage()
  try {
    await page.addScriptTag({
      content: `globalThis.__diffRgba = ${diffRgba.toString()}`,
    })
    const result = await page.evaluate(
      async ({ a, b, threshold }) => {
        const load = async (data) => {
          const blob = await (
            await globalThis.fetch(`data:image/png;base64,${data}`)
          ).blob()
          return globalThis.createImageBitmap(blob)
        }
        const [imageA, imageB] = await Promise.all([load(a), load(b)])
        const sizeMismatch =
          imageA.width !== imageB.width || imageA.height !== imageB.height
        const width = Math.max(imageA.width, imageB.width)
        const height = Math.max(imageA.height, imageB.height)
        const pixels = (image) => {
          const canvas = new globalThis.OffscreenCanvas(width, height)
          const context = canvas.getContext('2d')
          context.drawImage(image, 0, 0)
          return context.getImageData(0, 0, width, height)
        }
        const dataA = pixels(imageA)
        const dataB = pixels(imageB)
        const canvas = new globalThis.OffscreenCanvas(width, height)
        const context = canvas.getContext('2d')
        const out = context.createImageData(width, height)
        const count = globalThis.__diffRgba(
          dataA.data,
          dataB.data,
          out.data,
          width,
          height,
          threshold,
        )
        context.putImageData(out, 0, 0)
        const blob = await canvas.convertToBlob({ type: 'image/png' })
        const bytes = new Uint8Array(await blob.arrayBuffer())
        let binary = ''
        for (let i = 0; i < bytes.length; i += 0x8000) {
          binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
        }
        return {
          differingPixels: count,
          sizeMismatch,
          base: [imageA.width, imageA.height],
          head: [imageB.width, imageB.height],
          diff: count > 0 || sizeMismatch ? globalThis.btoa(binary) : null,
        }
      },
      {
        a: readFileSync(baseFile).toString('base64'),
        b: readFileSync(headFile).toString('base64'),
        threshold: DIFF_THRESHOLD,
      },
    )
    if (result.diff) writeFileSync(diffFile, Buffer.from(result.diff, 'base64'))
    return {
      differingPixels: result.differingPixels,
      sizeMismatch: result.sizeMismatch,
      sizes: { base: result.base, head: result.head },
      diff: result.diff ? relative(OUT, diffFile) : null,
    }
  } finally {
    await page.close()
  }
}

const fileFor = (side, { fixture, viewport, condition }) =>
  join(
    CAPTURES,
    fixture.replace(/\.html$/, ''),
    `${viewport}-${condition}-${side}.png`,
  )

/** Capture one fixture, viewport and condition at both revisions. */
async function capturePair(item) {
  const { fixture, viewport, condition } = item
  mkdirSync(dirname(fileFor('head', item)), { recursive: true })
  const pair = { fixture, viewport, condition }
  if (!htmlOf.head.has(fixture)) {
    return { ...pair, status: 'error', error: 'not a fixture file at the head' }
  }
  const headFile = fileFor('head', item)
  const head = await capture({ ...item, side: 'head' }, headFile)
  if (!head.ok)
    return { ...pair, status: 'error', error: `head: ${head.error}` }
  pair.head = relative(OUT, headFile)
  if (!htmlOf.base.has(fixture)) return { ...pair, status: 'new' }
  const baseFile = fileFor('base', item)
  const base = await capture({ ...item, side: 'base' }, baseFile)
  if (!base.ok)
    return { ...pair, status: 'error', error: `base: ${base.error}` }
  pair.base = relative(OUT, baseFile)
  const result = await compare(baseFile, headFile, fileFor('diff', item))
  return {
    ...pair,
    status:
      result.differingPixels > 0 || result.sizeMismatch ? 'different' : 'same',
    ...result,
  }
}

const present = captured.filter((id) => htmlOf.head.has(id))
const pairs = captured
  .filter((id) => !htmlOf.head.has(id))
  .map((fixture) => ({
    fixture,
    viewport: null,
    condition: null,
    status: 'error',
    error: 'not a fixture file at the head',
  }))
const grid = (conditions, subset = present) =>
  subset.flatMap((fixture) =>
    VIEWPORT_CHOICE.flatMap((viewport) =>
      conditions.map((condition) => ({ fixture, viewport, condition })),
    ),
  )

const stageOne = await mapLimit(
  grid(
    args.only
      ? recaptureConditions(diffConditions)
      : stageOneConditions(diffConditions),
  ),
  capturePair,
)
pairs.push(...stageOne)
if (!args.only) {
  const needsMore = new Set(
    stageOne
      .filter(
        (pair) =>
          pair.condition === 'default' &&
          (pair.status === 'different' || pair.status === 'new'),
      )
      .map((pair) => `${pair.fixture}\n${pair.viewport}`),
  )
  const items = grid(
    stageTwoConditions(stageOneConditions(diffConditions)),
  ).filter((item) => needsMore.has(`${item.fixture}\n${item.viewport}`))
  pairs.push(...(await mapLimit(items, capturePair)))
}

await mapLimit(
  pairs.filter(
    (pair) =>
      (pair.status === 'different' || pair.status === 'new') &&
      (pair.condition === 'default' || pair.condition === 'focus'),
  ),
  async (pair) => {
    const contrast = await measureContrast(pair)
    if (contrast.length > 0) pair.contrast = contrast
  },
)

await browser.close()

// ---------------------------------------------------------------------------
// Manifest
// ---------------------------------------------------------------------------

for (const pair of pairs.filter((item) => item.status === 'error')) {
  errors.push({
    step: `capture ${pair.fixture} ${pair.viewport ?? ''} ${pair.condition ?? ''}`.replace(
      /\s+/g,
      ' ',
    ),
    detail: pair.error,
  })
}

const verdict = captureVerdict({ errors, pairs })

writeManifest({
  verdict,
  precheck,
  outputs: {
    everyFixture: outputChanges.everyFixture,
    modules: changedModules,
  },
  diffConditions,
  selection: {
    automatic,
    captured,
    viewports: VIEWPORT_CHOICE,
    requested: {
      fixtures: requestedFixtures,
      viewports: args.viewport.length > 0 ? VIEWPORT_CHOICE : null,
    },
  },
  removedFixtures: removed,
  pairs,
})

const count = (status) => pairs.filter((pair) => pair.status === status).length
const reasonCount = (test) =>
  automatic.filter((entry) => entry.reasons.some(test)).length
console.log(
  [
    `Fixtures: ${automatic.length} chosen (${reasonCount((reason) => reason === 'Its HTML changed.')} HTML changed, ${automatic.filter((entry) => entry.new).length} new, ${reasonCount((reason) => reason.startsWith('Module "'))} by module, ${outputChanges.everyFixture ? automatic.length : 0} every fixture); ${removed.length} removed`,
    selectionDifference({
      automatic: automaticIds,
      captured,
      viewports: VIEWPORT_CHOICE,
    }),
    `Pairs: ${pairs.length} (${count('different')} different, ${count('same')} same, ${count('new')} new, ${count('error')} errors)`,
    ...errors.map(
      (error) => `Error: ${error.step}: ${error.detail ?? error.log}`,
    ),
  ]
    .filter(Boolean)
    .join('\n'),
)
// No reviewer runs after a skipped verdict, so nothing else removes the
// worktrees.
if (verdict === 'no-difference' && !args.only) {
  await removeWorktrees()
  console.log('Worktrees removed.')
}
finish(errors.length > 0 ? 1 : 0)
