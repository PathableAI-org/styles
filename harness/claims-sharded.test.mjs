import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

import { CLAIMS_SHARDS } from './claims.mjs'
import {
  cases,
  pageMarkdown,
  runClaims,
  runSharded,
  scratchOf,
} from './claims-probes.mjs'
import { outcomeSummary, plannedRuns } from './claims-sharded.mjs'

const SHARD_IDS = CLAIMS_SHARDS.map(({ id }) => id)
const RUN_IDS = ['declarations', ...SHARD_IDS]

/** Runs git in a scratch folder with a fixed identity. */
function git(cwd, ...args) {
  const result = spawnSync(
    'git',
    [
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.com',
      '-c',
      'commit.gpgsign=false',
      ...args,
    ],
    { cwd, encoding: 'utf8' },
  )
  assert.equal(result.status, 0, result.stderr)
}

/**
 * A committed scratch repository whose claims give every shard some work.
 * `table/bare` is the only violation, and only reflow (width-320) sees it.
 */
function repository() {
  const scratch = scratchOf({
    good: {
      fixtures: {
        default:
          '<style>button:focus-visible { outline: 2px solid }</style><button type="button">Save</button>',
      },
      claims: {
        'name-role-state': cases('default'),
        'text-resize': cases('default'),
        'forced-colours': cases('default'),
      },
    },
    table: {
      fixtures: {
        bare: '<table style="width: 600px"><tr><td>Wide table cell</td></tr></table>',
      },
      claims: {},
    },
    panel: {
      kind: 'interactive',
      fixtures: { default: '<p>Text</p>' },
      claims: {},
    },
  })
  git(scratch, 'init', '-q')
  git(scratch, 'add', 'components')
  git(scratch, 'commit', '-q', '-m', 'base')
  return scratch
}

/** The ids the output reports a status line for, one entry per line. */
function ended({ stdout }, status) {
  const line = new RegExp(`^\\[claims:sharded\\] (\\S+) ${status}`, 'gmu')
  return [...stdout.matchAll(line)].map((match) => match[1]).toSorted()
}

/** The ids of the failed runs named after all have ended. */
function named({ stderr }) {
  const line = /^\[claims:sharded\] failed: ([^;]+); run it alone:/gmu
  return [...stderr.matchAll(line)].map((match) => match[1])
}

test('the merged report equals the unsharded one, and a violation names only its shard', () => {
  const scratch = repository()
  const whole = runClaims(scratch, ['--base', 'HEAD'])
  assert.equal(whole.status, 1, whole.stderr)

  const run = runSharded(scratch, ['--base', 'HEAD'])
  assert.equal(run.status, 1, run.stderr)
  assert.deepEqual(run.report, whole.report)

  const passing = RUN_IDS.filter((id) => id !== 'reflow-and-motion')
  assert.deepEqual(ended(run, 'passed'), passing.toSorted())
  assert.deepEqual(ended(run, 'failed'), ['reflow-and-motion'])
  assert.deepEqual(named(run), ['reflow-and-motion'])
  assert.match(
    run.stderr,
    /pnpm --filter @pathableai\/harness check:claims --shard reflow-and-motion/u,
  )
  // Each run starts once: the command's summary line appears once per id.
  for (const id of RUN_IDS) {
    const summary = new RegExp(
      `^\\[${id}\\] \\[fixtures:claims\\] \\d+ result`,
      'gmu',
    )
    assert.equal(run.stdout.match(summary)?.length, 1, id)
  }
})

test('a passing run exits 0, and a removed declaration alone exits 1', () => {
  const scratch = repository()
  const passed = runSharded(scratch, ['good'])
  assert.equal(passed.status, 0, passed.stderr)
  assert.deepEqual(ended(passed, 'passed'), RUN_IDS.toSorted())

  writeFileSync(
    join(scratch, 'components', 'pages', 'panel.md'),
    pageMarkdown('panel', null, 'interactive'),
  )
  const removed = runSharded(scratch, ['--base', 'HEAD', 'good'])
  assert.equal(removed.status, 1, removed.stderr)
  assert.equal(removed.report.removed.length, 1)
  assert.deepEqual(named(removed), ['declarations'])
  assert.match(
    removed.stderr,
    /check:claims --declarations-only --base HEAD good --fixtures /u,
  )
})

test('an indeterminate result exits 1', () => {
  // The browser's own focus ring cannot be measured in forced colours.
  const scratch = scratchOf({
    plain: {
      fixtures: { default: '<button type="button">Save</button>' },
      claims: { 'forced-colours': cases('default') },
    },
  })
  const run = runSharded(scratch)
  assert.equal(run.status, 1, run.stderr)
  assert.deepEqual(
    [...new Set(run.report.results.map(({ result }) => result))].toSorted(),
    ['indeterminate', 'not-applicable', 'pass'],
  )
  assert.deepEqual(named(run), ['forced-colours-light', 'forced-colours-dark'])
})

test('a declaration error exits 1 with the unsharded report', () => {
  const scratch = scratchOf({
    bare: { fixtures: { default: '<p>Text</p>' } },
  })
  const run = runSharded(scratch)
  assert.equal(run.status, 1, run.stderr)
  assert.equal(run.report.declarationErrors.length, 1)
  assert.deepEqual(run.report, runClaims(scratch).report)
})

test('a merge that fails after every run passed exits 1', () => {
  const scratch = repository()
  const failMerge = `if (process.argv[1]?.endsWith('claims-merge.mjs')) process.exit(3)`
  const run = runSharded(scratch, ['good'], {
    NODE_OPTIONS: `--import=data:text/javascript,${encodeURIComponent(failMerge)}`,
  })
  assert.equal(run.status, 1, run.stderr)
  assert.deepEqual(ended(run, 'passed'), RUN_IDS.toSorted())
  assert.match(run.stderr, /every run passed; only the merge failed/u)
})

test('runs that write no report fail, and no stale report survives', () => {
  const scratch = repository()
  const stale = join(scratch, 'report.json')
  const staleShard = join(`${stale}.shards`, 'text.json')
  mkdirSync(`${stale}.shards`)
  for (const file of [stale, staleShard]) writeFileSync(file, '{}\n')
  const run = runSharded(scratch, ['missing'])
  assert.equal(run.status, 1)
  assert.equal(existsSync(stale), false)
  assert.equal(existsSync(staleShard), false)
  assert.deepEqual(named(run).toSorted(), RUN_IDS.toSorted())
})

test('one shard that crashed, or a failed merge alone, exits 1', () => {
  const runs = plannedRuns({ base: undefined, targets: [] })
  const outcomes = runs.map((run) => ({ ...run, code: 0, signal: null }))
  assert.deepEqual(outcomeSummary(outcomes, 0), { exitCode: 0, lines: [] })

  const crashed = outcomes.map((outcome) =>
    outcome.id === 'text'
      ? { ...outcome, code: null, signal: 'SIGKILL' }
      : outcome,
  )
  const summary = outcomeSummary(crashed, 1)
  assert.equal(summary.exitCode, 1)
  assert.deepEqual(summary.lines, [
    'failed: text; run it alone: pnpm --filter @pathableai/harness check:claims --shard text',
  ])

  const merge = outcomeSummary(outcomes, 1)
  assert.equal(merge.exitCode, 1)
  assert.match(merge.lines.join('\n'), /only the merge failed/u)
})

test('the runs are the declarations run and one per shard, with --base on the first only', () => {
  const runs = plannedRuns({
    base: 'main',
    targets: ['button'],
    fixtures: '/fx',
  })
  const rest = ['button', '--fixtures', '/fx']
  assert.deepEqual(
    runs.map(({ id, args }) => ({ id, args })),
    [
      {
        id: 'declarations',
        args: ['--declarations-only', '--base', 'main', ...rest],
      },
      ...SHARD_IDS.map((id) => ({ id, args: ['--shard', id, ...rest] })),
    ],
  )
})

test('--shard, --declarations-only and --affected are refused', () => {
  const scratch = scratchOf({})
  for (const args of [
    ['--shard', 'text'],
    ['--declarations-only'],
    ['--affected', 'affected.json'],
  ]) {
    const run = runSharded(scratch, args)
    assert.equal(run.status, 1)
    assert.match(run.stderr, new RegExp(`${args[0]} is not accepted`, 'u'))
    assert.equal(run.stdout, '')
  }
})
