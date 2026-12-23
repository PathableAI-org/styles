import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { decide } from './oracle-guard.mjs'
import { matchesPattern, oraclePaths } from './oracle.mjs'
import { behaviourCode, defineTarget } from './target.mjs'
import { targets } from './targets.mjs'
import { reference } from './targets/reference.mjs'

const ORACLE = 'packages/behaviour-harness/registry.mjs'
const CODE = 'packages/react/src/components/Accordion/Accordion.tsx'
const T0 = '2026-01-01T10:00:00Z'
const T1 = '2026-01-01T11:00:00Z'
const T2 = '2026-01-01T12:00:00Z'
const approval = (at, actorType = 'User', event = 'labeled') => ({
  event,
  label: 'oracle-approved',
  at,
  actorType,
})
const base = {
  event: { name: 'pull_request', action: 'opened' },
  files: [ORACLE, CODE],
  labels: [],
  timeline: [],
  pushedAt: T1,
}

test('an oracle path with behaviour code is flagged and fails unapproved', () => {
  const result = decide(base)
  assert.equal(result.flagged, true)
  assert.deepEqual(result.oracleFiles, [ORACLE])
  assert.deepEqual(result.codeFiles, [CODE])
  assert.equal(result.pass, false)
  assert.deepEqual(result.labelsToAdd, ['oracle-change'])
  assert.match(result.comment, /^<!-- oracle-guard -->/)
})

test('only an oracle path, or only behaviour code, is not flagged', () => {
  for (const files of [[ORACLE], [CODE]]) {
    const result = decide({ ...base, files })
    assert.equal(result.flagged, false)
    assert.equal(result.pass, true)
    assert.equal(result.comment, null)
  }
})

test('a rename counts through both paths', () => {
  const result = decide({
    ...base,
    files: [CODE, { filename: 'docs/elsewhere.md', previous_filename: ORACLE }],
  })
  assert.equal(result.flagged, true)
  assert.deepEqual(result.oracleFiles, [ORACLE])
})

test('a force push after an approval makes it fail, though the head ran earlier', () => {
  const result = decide({
    ...base,
    pushedAt: T0,
    labels: ['oracle-approved'],
    timeline: [approval(T1)],
    forcePushes: [T2],
  })
  assert.equal(result.approved, false)
  assert.equal(result.pass, false)
  assert.deepEqual(result.labelsToRemove, ['oracle-approved'])
  assert.equal(
    decide({
      ...base,
      pushedAt: T0,
      labels: ['oracle-approved'],
      timeline: [approval(T2)],
      forcePushes: [T1],
    }).pass,
    true,
  )
})

test('a synchronize run never approves and removes the label', () => {
  const result = decide({
    ...base,
    event: { name: 'pull_request', action: 'synchronize' },
    pushedAt: T0,
    labels: ['oracle-approved'],
    timeline: [approval(T2)],
  })
  assert.equal(result.approved, false)
  assert.equal(result.pass, false)
  assert.deepEqual(result.labelsToRemove, ['oracle-approved'])
})

test('a labeled run with a stale label removes it', () => {
  const result = decide({
    ...base,
    event: { name: 'pull_request', action: 'labeled' },
    labels: ['oracle-approved'],
    timeline: [approval(T0)],
  })
  assert.equal(result.pass, false)
  assert.deepEqual(result.labelsToRemove, ['oracle-approved'])
})

test('one matcher: a **/ pattern matches a nested path', () => {
  assert.equal(matchesPattern('a/b/AGENTS.md', '**/AGENTS.md'), true)
  assert.equal(matchesPattern('AGENTS.md', '**/AGENTS.md'), true)
  assert.equal(matchesPattern('a/b/README.md', '**/AGENTS.md'), false)
})

test('a person approving after the latest push passes', () => {
  const result = decide({
    ...base,
    labels: ['oracle-approved', 'oracle-change'],
    timeline: [approval(T2)],
  })
  assert.equal(result.approved, true)
  assert.equal(result.pass, true)
})

test('an approval before the push, by a bot, or removed does not pass', () => {
  const labels = ['oracle-approved']
  assert.equal(
    decide({ ...base, labels, timeline: [approval(T0)] }).pass,
    false,
  )
  assert.equal(
    decide({ ...base, labels, timeline: [approval(T2, 'Bot')] }).pass,
    false,
  )
  assert.equal(
    decide({
      ...base,
      labels: [],
      timeline: [approval(T2), approval(T2, 'User', 'unlabeled')],
    }).pass,
    false,
  )
})

test('a later push makes an earlier approval fail again', () => {
  const approvedOnce = {
    ...base,
    labels: ['oracle-approved'],
    timeline: [approval(T1)],
  }
  assert.equal(decide({ ...approvedOnce, pushedAt: T0 }).pass, true)
  assert.equal(decide({ ...approvedOnce, pushedAt: T2 }).pass, false)
})

test('a synchronize action removes oracle-approved', () => {
  const result = decide({
    ...base,
    event: { name: 'pull_request', action: 'synchronize' },
    labels: ['oracle-approved', 'oracle-change'],
    timeline: [approval(T0)],
  })
  assert.deepEqual(result.labelsToRemove, ['oracle-approved'])
  assert.equal(result.pass, false)
})

test('oracle-change is removed once nothing is flagged', () => {
  const result = decide({
    ...base,
    files: [CODE],
    labels: ['oracle-change'],
    hasComment: true,
  })
  assert.deepEqual(result.labelsToRemove, ['oracle-change'])
  assert.match(result.comment, /no longer/)
})

test('merge_group passes', () => {
  const result = decide({ ...base, event: { name: 'merge_group' } })
  assert.equal(result.pass, true)
  assert.deepEqual(result.labelsToAdd, [])
})

test('the summary names the head, the decision and its reason', () => {
  const { summary } = decide({ ...base, headSha: 'abc123' })
  assert.match(summary, /abc123/)
  assert.match(summary, /Decision: fail/)
})

test('the behaviour-code set is the sorted union of the declared modules', () => {
  const set = behaviourCode(targets)
  assert.deepEqual(
    set,
    [...new Set(targets.flatMap((t) => t.modules ?? []))].sort(),
  )
  for (const name of ['Accordion', 'AccordionButton', 'AccordionPanel']) {
    assert.ok(
      set.includes(`packages/react/src/components/Accordion/${name}.tsx`),
    )
  }
  assert.ok(
    !set.includes('packages/react/src/components/Accordion/AccordionItem.tsx'),
  )
  assert.ok(!set.includes('packages/behaviour-harness/reference/accordion.mjs'))
  for (const module of set) {
    assert.ok(
      existsSync(fileURLToPath(new URL(`../../${module}`, import.meta.url))),
      module,
    )
  }
})

test('behaviourCode derives the set from the targets it is given', () => {
  const render = async () => {}
  const one = defineTarget({
    name: 'one',
    package: '@pathableai/behaviour-harness',
    examples: { a: render },
    modules: ['src/b.tsx', 'src/a.tsx'],
  })
  const two = defineTarget({
    name: 'two',
    package: '@pathableai/behaviour-harness',
    examples: { a: render },
    modules: ['src/a.tsx', 'src/c.tsx'],
  })
  assert.deepEqual(behaviourCode([one, two, reference]), [
    'src/a.tsx',
    'src/b.tsx',
    'src/c.tsx',
  ])
  assert.deepEqual(behaviourCode([reference]), [])
})

test('with its default set, the guard flags each declared behaviour module', () => {
  for (const module of [
    'packages/react/src/components/Accordion/Accordion.tsx',
    'packages/react/src/components/Accordion/AccordionButton.tsx',
    'packages/react/src/components/Accordion/AccordionPanel.tsx',
  ]) {
    const result = decide({ ...base, files: [ORACLE, module] })
    assert.equal(result.flagged, true, module)
    assert.deepEqual(result.codeFiles, [module])
  }
  const item = 'packages/react/src/components/Accordion/AccordionItem.tsx'
  assert.equal(decide({ ...base, files: [ORACLE, item] }).flagged, false)
})

test('defineTarget validates modules', () => {
  const examples = { A: async () => {} }
  assert.throws(() => defineTarget({ name: 'x', examples }))
  assert.throws(() => defineTarget({ name: 'x', examples, modules: [] }))
  assert.throws(() => defineTarget({ name: 'x', examples, modules: ['/a'] }))
  assert.throws(() => defineTarget({ name: 'x', examples, modules: ['../a'] }))
  assert.throws(() =>
    defineTarget({ name: 'x', examples, modules: ['a', 'a'] }),
  )
  assert.throws(() =>
    defineTarget({ name: 'reference', examples, modules: ['a'] }),
  )
  assert.equal(reference.modules, undefined)
  assert.ok(
    defineTarget({
      name: 'x',
      package: '@pathableai/behaviour-harness',
      examples,
      modules: ['a/b.mjs'],
    }),
  )
})

test('every oracle path names its kind', () => {
  for (const { pattern, kind } of oraclePaths) assert.ok(pattern && kind)
})
