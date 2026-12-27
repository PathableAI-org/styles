import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import process from 'node:process'
import { after, test } from 'node:test'

import { outcomeSummary, plannedParts } from './check-all.mjs'

const CHECK = join(import.meta.dirname, 'check-all.mjs')
const PART_IDS = ['contract', 'axe', 'modules', 'dark-background']
// A utility page: it needs no React example and has no variant to cover.
const FOLDER = 'utilities-margin-and-padding'

/** Runs the real command against one scratch fixture, reports kept beside it. */
function check(markup) {
  const scratch = mkdtempSync(join(tmpdir(), 'check-all-test-'))
  after(() => rmSync(scratch, { recursive: true, force: true }))
  const fixtures = join(scratch, 'fx')
  mkdirSync(join(fixtures, FOLDER), { recursive: true })
  writeFileSync(join(fixtures, FOLDER, 'default.html'), `${markup}\n`)
  const result = spawnSync(
    process.execPath,
    [CHECK, FOLDER, '--fixtures', fixtures],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_STEP_SUMMARY: '',
        FIXTURES_AXE_REPORT: join(scratch, 'axe.json'),
        FIXTURES_DARK_REPORT: join(scratch, 'dark.json'),
      },
    },
  )
  return { ...result, fixtures }
}

/** The ids the output reports a status line for. */
function ended({ stdout }, status) {
  const line = new RegExp(`^\\[check\\] (\\S+) ${status}`, 'gmu')
  return [...stdout.matchAll(line)].map((match) => match[1]).toSorted()
}

test('a passing run exits 0 and every part reports passed', () => {
  const run = check('<div class="margin-2">Text</div>')
  assert.equal(run.status, 0, run.stdout + run.stderr)
  assert.deepEqual(ended(run, 'passed'), PART_IDS.toSorted())
  assert.deepEqual(ended(run, 'failed'), [])
})

test('one failing part is named alone, and every line has an owner', () => {
  // An unlabelled input: only axe checks names.
  const run = check('<input type="text">')
  assert.equal(run.status, 1, run.stdout + run.stderr)
  assert.deepEqual(ended(run, 'failed'), ['axe'])
  assert.deepEqual(
    ended(run, 'passed'),
    PART_IDS.filter((id) => id !== 'axe').toSorted(),
  )
  assert.deepEqual(run.stderr.match(/^\[check\] .*$/gmu), [
    `[check] failed: axe; run it alone: pnpm --filter @pathableai/harness check:axe ${FOLDER} --fixtures ${run.fixtures}`,
  ])
  for (const id of PART_IDS) {
    assert.match(
      run.stdout,
      new RegExp(`^\\[${id}\\] \\[fixtures:${id}\\] \\d+ `, 'mu'),
    )
  }
  const owned = new RegExp(`^\\[(?:check|${PART_IDS.join('|')})\\] `, 'u')
  for (const line of `${run.stdout}${run.stderr}`.split('\n').filter(Boolean)) {
    assert.match(line, owned)
  }
})

test('a part ended by a signal counts as failed', () => {
  const outcomes = plannedParts([]).map((part) => ({
    ...part,
    code: 0,
    signal: null,
  }))
  assert.deepEqual(outcomeSummary(outcomes), { exitCode: 0, lines: [] })
  const killed = outcomes.map((outcome) =>
    outcome.id === 'modules'
      ? { ...outcome, code: null, signal: 'SIGKILL' }
      : outcome,
  )
  assert.deepEqual(outcomeSummary(killed), {
    exitCode: 1,
    lines: [
      'failed: modules; run it alone: pnpm --filter @pathableai/harness check:modules',
    ],
  })
})

test('the parts are the scripts package.json names for each id', () => {
  const { scripts } = JSON.parse(
    readFileSync(join(import.meta.dirname, 'package.json'), 'utf8'),
  )
  const parts = plannedParts([])
  assert.deepEqual(
    parts.map(({ id }) => id),
    PART_IDS,
  )
  for (const { id, script } of parts) {
    assert.equal(scripts[`check:${id}`], `node ${basename(script)}`, id)
  }
})
