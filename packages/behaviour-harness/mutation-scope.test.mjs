import assert from 'node:assert/strict'
import { test } from 'node:test'
import { behaviourCode } from './target.mjs'
import { targets } from './targets.mjs'
import { oraclePaths } from './oracle.mjs'
import { decide } from './mutation-scope.mjs'

const [code] = behaviourCode(targets)
const oracle = 'packages/behaviour-harness/registry.mjs'

test('skips, with the reason, when neither behaviour code nor an oracle path changed', () => {
  const decision = decide({
    files: [
      'README.md',
      'packages/styles/src/foo.scss',
      'packages/react/src/components/Accordion/AccordionItem.tsx',
    ],
  })
  assert.equal(decision.mutate, false)
  assert.equal(decision.reason, 'no behaviour code or oracle path changed')
  assert.deepEqual(decision.behaviourCode, [])
  assert.deepEqual(decision.oracle, [])
})

test('skips a pull request that changes nothing', () => {
  assert.equal(decide({ files: [] }).mutate, false)
})

test('mutates on every behaviour-code path', () => {
  assert.ok(behaviourCode(targets).length > 0)
  for (const path of behaviourCode(targets)) {
    const decision = decide({ files: ['README.md', path] })
    assert.equal(decision.mutate, true, path)
    assert.deepEqual(decision.behaviourCode, [path])
  }
})

test('mutates on every oracle path', () => {
  for (const { pattern } of oraclePaths) {
    const path = pattern.replace('*', 'x')
    const decision = decide({ files: [path] })
    assert.equal(decision.mutate, true, path)
    assert.deepEqual(decision.oracle, [path])
  }
})

test('mutates when a file is renamed from behaviour code or an oracle path', () => {
  for (const from of [code, oracle]) {
    const decision = decide({
      files: [{ filename: 'somewhere/else.tsx', previous_filename: from }],
    })
    assert.equal(decision.mutate, true, from)
  }
})

test('mutates when a file is renamed into behaviour code', () => {
  assert.equal(
    decide({ files: [{ filename: code, previous_filename: 'old.tsx' }] })
      .mutate,
    true,
  )
})

test('a record without a previous name counts by its filename', () => {
  assert.equal(decide({ files: [{ filename: oracle }] }).mutate, true)
  assert.equal(decide({ files: [{ filename: 'a.md' }] }).mutate, false)
})
