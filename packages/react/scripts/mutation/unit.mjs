/**
 * One unit's mutation work for the Mutation testing workflow: a Stryker run on
 * the head and, when asked and possible, one on the base, then the kill rule.
 * Writes reports/mutation/<unit>/{head,base,result}.json and exits 1 when the
 * kill rule fails.
 *
 *   node scripts/mutation/unit.mjs --unit components/Accordion
 *     [--base-run --merge-base <sha>] [--count-changes]
 *
 * The base run restores packages/react/src to the merge base in the working
 * tree, keeping the head's installed dependencies, configuration and scripts,
 * runs the same Stryker command and then puts the head's source back.
 * `--count-changes` (with `--merge-base`) tells added and changed test cases
 * from unchanged ones; a manual dispatch omits it, so nothing counts as added
 * or changed.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { parseArgs } from 'node:util'
import { evaluate } from './kill-rule.mjs'
import {
  git,
  isRuntimeTest,
  packageDir,
  packagePrefix,
  showAt,
  unitSlug,
} from './lib.mjs'

const budgetSeconds = 5 * 60

const { values } = parseArgs({
  options: {
    unit: { type: 'string' },
    'base-run': { type: 'boolean', default: false },
    'merge-base': { type: 'string' },
    'count-changes': { type: 'boolean', default: false },
  },
})
const unit = values.unit
if (!unit) throw new Error('unit: --unit is required')
const mergeBase = values['merge-base'] ?? null
const outDir = join(packageDir, 'reports/mutation', unitSlug(unit))
rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })

const stryker = (reportPath) => {
  const result = spawnSync(
    'pnpm',
    ['exec', 'stryker', 'run', 'stryker.config.mjs'],
    {
      cwd: packageDir,
      stdio: 'inherit',
      env: { ...process.env, MUTATION_UNIT: unit, MUTATION_REPORT: reportPath },
    },
  )
  if (result.status !== 0) throw new Error(`Stryker failed for ${unit}`)
  return JSON.parse(readFileSync(reportPath, 'utf8'))
}

/** The package-relative files under src that differ between two revisions. */
const srcDifferences = (from, to) =>
  git(['diff', '--name-status', '--no-renames', from, to, '--', 'src'])
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [status, path] = line.split('\t')
      return { status, path: path.slice(packagePrefix.length + 1) }
    })

const writeAt = (path, content) => {
  mkdirSync(dirname(join(packageDir, path)), { recursive: true })
  writeFileSync(join(packageDir, path), content)
}

/** Whether the base has the unit: source and at least one runtime test. */
const baseHasUnit = () => {
  const files = git([
    'ls-tree',
    '-r',
    '--name-only',
    '--full-name',
    mergeBase,
    '--',
    `src/${unit}/`,
  ])
    .split('\n')
    .filter(Boolean)
  return (
    files.some((file) => isRuntimeTest(file)) &&
    files.some((file) => !file.includes('/__tests__/'))
  )
}

/** Runs Stryker with src at the merge base, then puts the head's src back. */
const baseRun = (reportPath) => {
  const differences = srcDifferences(mergeBase, 'HEAD')
  try {
    for (const { status, path } of differences) {
      if (status === 'A') rmSync(join(packageDir, path), { force: true })
      else writeAt(path, showAt(mergeBase, path))
    }
    return stryker(reportPath)
  } finally {
    for (const { status, path } of differences) {
      if (status === 'D') rmSync(join(packageDir, path), { force: true })
      else writeAt(path, showAt('HEAD', path))
    }
  }
}

if (values['base-run']) {
  const dirty = git(['status', '--porcelain', '--', 'src']).trim()
  if (dirty) {
    console.error(
      `unit: --base-run restores src to the merge base and would overwrite uncommitted changes; commit or revert them first:\n${dirty}`,
    )
    process.exit(1)
  }
}

const started = Date.now()
const headReport = stryker(join(outDir, 'head.json'))
let baseReport = null
let baseNote = 'not requested'
if (values['base-run']) {
  if (!mergeBase) throw new Error('unit: --base-run needs --merge-base')
  if (baseHasUnit()) {
    baseReport = baseRun(join(outDir, 'base.json'))
    baseNote = 'run'
  } else {
    baseNote = 'the unit does not exist on the base, so every test case is new'
  }
}
const seconds = Math.round((Date.now() - started) / 1000)

const outcome = evaluate({
  headReport,
  baseReport,
  baseRef: values['count-changes'] ? mergeBase : null,
})
const result = {
  unit,
  baseNote,
  seconds,
  budgetSeconds,
  overBudget: seconds > budgetSeconds,
  ...outcome,
}
writeFileSync(
  join(outDir, 'result.json'),
  `${JSON.stringify(result, null, 2)}\n`,
)

if (result.overBudget) {
  console.log(
    `::warning title=Mutation soft budget::${unit} took ${seconds}s, over the ${budgetSeconds}s soft budget`,
  )
}
console.log(
  `${unit}: ${seconds}s of ${budgetSeconds}s budget; base run ${baseNote}; ${result.failures.length} kill-rule failure(s); ${result.zeroKillUnchanged.length} unchanged zero-kill test case(s)`,
)
for (const failure of result.failures) {
  console.log(
    `::error title=Kill rule::${failure.file} > ${failure.name}: ${failure.reason}`,
  )
}
process.exit(result.failures.length > 0 ? 1 : 0)
