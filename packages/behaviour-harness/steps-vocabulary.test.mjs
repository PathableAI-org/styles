import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRunner } from './runner.mjs'

const { match } = createRunner()

test('the Escape key matches exactly one registry entry', () => {
  assert.equal(match('I press Escape').pattern, 'I press {key}')
  const named = match('I press Escape on the "Section 1" button')
  assert.equal(named.pattern, 'I press {key} on the {string} button')
  assert.deepEqual(
    named.args.map((arg) => arg.getValue(null)),
    ['Escape', 'Section 1'],
  )
})

test('focus containment matches exactly one entry for each container', () => {
  for (const role of ['dialog', 'navigation']) {
    const found = match(`focus is inside the "Settings" ${role}`)
    assert.equal(found.pattern, 'focus is inside the {string} {container}')
    assert.deepEqual(
      found.args.map((arg) => arg.getValue(null)),
      ['Settings', role],
    )
  }
})

test('focus containment matches no entry for another container', () => {
  assert.throws(
    () => match('focus is inside the "Settings" region'),
    /matches 0 registry entries/u,
  )
})
