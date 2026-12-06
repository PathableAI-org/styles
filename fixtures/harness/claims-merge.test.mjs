import assert from 'node:assert/strict'
import { test } from 'node:test'

import { CLAIMS_SHARDS, CONDITIONS } from './claims.mjs'
import { mergeReports } from './claims-merge.mjs'

const PLAN = [
  {
    component: 'alert',
    fixture: '-',
    state: '-',
    condition: '-',
    family: '-',
    checker: '-',
    result: 'not-enrolled',
    detail: 'none',
  },
]
const row = (condition, checker = 'c') => ({
  component: 'button',
  fixture: 'default',
  state: '-',
  condition,
  family: 'f',
  checker,
  result: 'pass',
  detail: '',
})
const tools = {
  node: 'v1',
  playwright: '1',
  chromium: '2',
  axe: '3',
}

const LIGHT = { Canvas: 'rgb(255, 255, 255)' }
const DARK = { Canvas: 'rgb(0, 0, 0)' }
const PALETTES = {
  'forced-colours-light': { light: LIGHT },
  'forced-colours-dark': { dark: DARK },
}

/** A synthetic report of one shard: the plan rows, then a row per condition. */
const shardReport = (shard) => {
  const ids = CLAIMS_SHARDS.find(({ id }) => id === shard.id).conditions
  return {
    scope: { engines: ['chromium'] },
    tools,
    conditions: CONDITIONS.filter(({ id }) => ids.includes(id)),
    palettes: PALETTES[shard.id] ?? {},
    shard: shard.id,
    base: null,
    targets: [],
    declarationErrors: [],
    removed: [],
    results: [...PLAN, ...ids.map((id) => row(id))],
  }
}
const declarations = (base = 'origin/main', removed = ['gone']) => ({
  scope: { engines: ['chromium'] },
  tools: { node: 'v1' },
  conditions: [],
  palettes: {},
  shard: 'declarations',
  base,
  targets: [],
  declarationErrors: [],
  removed,
  results: [],
})
const all = () => [...CLAIMS_SHARDS.map(shardReport), declarations()]
const withoutDeclarations = () => CLAIMS_SHARDS.map(shardReport)

test('merged rows are the plan rows then the conditions in CONDITIONS order', () => {
  const { report, errors } = mergeReports(all().reverse())
  assert.deepEqual(errors, [])
  assert.deepEqual(report.results, [
    ...PLAN,
    ...CONDITIONS.map(({ id }) => row(id)),
  ])
  assert.deepEqual(report.conditions, CONDITIONS)
  assert.equal(report.shard, null)
})

test('removed and base come from the declarations report', () => {
  const { report } = mergeReports(all())
  assert.equal(report.base, 'origin/main')
  assert.deepEqual(report.removed, ['gone'])
  const other = mergeReports([
    ...CLAIMS_SHARDS.map(shardReport),
    declarations(null, []),
  ])
  assert.equal(other.report.base, null)
  assert.deepEqual(other.report.removed, [])
})

test('palettes are merged once each, in the order of CONDITIONS', () => {
  const byShard = (id) => all().find(({ shard }) => shard === id)
  const rest = all().filter(
    ({ shard }) => !String(shard).startsWith('forced-colours-'),
  )
  const reports = [
    byShard('forced-colours-dark'),
    byShard('forced-colours-light'),
    ...rest,
  ]
  const { report, errors } = mergeReports(reports)
  assert.deepEqual(errors, [])
  assert.deepEqual(report.palettes, { light: LIGHT, dark: DARK })
  assert.deepEqual(Object.keys(report.palettes), ['light', 'dark'])
})

test('a merge with no declarations report is an error', () => {
  const { errors } = mergeReports(withoutDeclarations())
  assert.ok(errors.some((e) => /no declarations report/u.test(e)))
})

test('a merge with two declarations reports is an error', () => {
  const { errors } = mergeReports([...all(), declarations()])
  assert.ok(errors.some((e) => /2 declarations reports/u.test(e)))
})

test('a missing condition is an error', () => {
  const reports = all().filter(({ shard }) => shard !== 'text')
  const { errors } = mergeReports(reports)
  assert.ok(errors.some((e) => /text-200-width-1280 is in no shard/u.test(e)))
})

test('a condition in two shards is an error', () => {
  const { errors } = mergeReports([...all(), shardReport(CLAIMS_SHARDS[0])])
  assert.ok(errors.some((e) => /width-1280 is in 2 shard/u.test(e)))
})

test('differing plan rows, declaration errors and bases are errors', () => {
  const plan = all()
  plan[0].results = []
  assert.ok(mergeReports(plan).errors.some((e) => /plan rows/u.test(e)))

  const errs = all()
  errs[1].declarationErrors = ['bad']
  assert.ok(
    mergeReports(errs).errors.some((e) =>
      /different declarationErrors/u.test(e),
    ),
  )

  const bases = [...all(), { ...declarations('other'), shard: 'declarations' }]
  assert.ok(mergeReports(bases).errors.some((e) => /different bases/u.test(e)))
})

test('differing tool versions are an error', () => {
  const reports = all()
  reports[0].tools = { ...tools, chromium: '9' }
  assert.ok(mergeReports(reports).errors.some((e) => /chromium/u.test(e)))
})

const SOME = {
  mode: 'some',
  reason: null,
  components: [{ slug: 'button', reasons: ['component page changed'] }],
}
const NONE = { mode: 'none', reason: null, components: [] }
const withAffected = (report, affected) => ({ ...report, affected })

test('the affected set is carried into the merged report', () => {
  const { report, errors } = mergeReports(
    all().map((one) => withAffected(one, SOME)),
  )
  assert.deepEqual(errors, [])
  assert.deepEqual(report.affected, SOME)
  assert.equal(mergeReports(all()).report.affected, null)
})

test('reports with different affected sets are an error', () => {
  const reports = all().map((one) => withAffected(one, SOME))
  reports[0] = withAffected(reports[0], { ...SOME, mode: 'all' })
  assert.ok(
    mergeReports(reports).errors.some((error) =>
      /different affected sets/u.test(error),
    ),
  )
  const missing = all().map((one) => withAffected(one, SOME))
  missing[0] = withAffected(missing[0], undefined)
  assert.ok(
    mergeReports(missing).errors.some((error) =>
      /different affected sets/u.test(error),
    ),
  )
})

test('with nothing affected the declarations report merges alone', () => {
  const { report, errors } = mergeReports([withAffected(declarations(), NONE)])
  assert.deepEqual(errors, [])
  assert.deepEqual(report.conditions, [])
  assert.deepEqual(report.affected, NONE)
  assert.deepEqual(report.results, [])
  assert.equal(report.base, 'origin/main')
  assert.deepEqual(report.removed, ['gone'])
})

test('with nothing affected a shard report is an error', () => {
  const reports = [
    withAffected(declarations(), NONE),
    withAffected(shardReport(CLAIMS_SHARDS[0]), NONE),
  ]
  assert.ok(
    mergeReports(reports).errors.some((error) =>
      /no component is affected/u.test(error),
    ),
  )
})

test('with nothing affected the declarations report is still required', () => {
  const { errors } = mergeReports([
    withAffected(shardReport(CLAIMS_SHARDS[0]), NONE),
  ])
  assert.ok(errors.includes('no declarations report was given'))
})
