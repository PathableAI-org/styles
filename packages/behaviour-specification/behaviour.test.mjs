import assert from 'node:assert/strict'
import { test } from 'node:test'
import { behaviourOf } from './index.mjs'

const text = `@target:demo
Feature: Demo

  Intro line.

  Deviations from the references, each with its reason:
  - No Home key. The reference makes it
    optional.
  - A panel has no region role.

  Background:
    Given the "base" example

  Scenario: First
    When I press the "A" button
    Then the "A" panel is expanded
    But the "B" panel is hidden

  @invariant
  Scenario: Always one
    Then something holds

  Rule: Keys
    Scenario: Second
      Given the "x" example
      And more
`

test('scenarios are the non-invariant ones in file order, Rules included, without Background', () => {
  const read = behaviourOf(text, 'demo.feature')
  assert.equal(read.name, 'Demo')
  assert.deepEqual(
    read.scenarios.map((each) => each.name),
    ['First', 'Second'],
  )
  assert.deepEqual(read.scenarios[0].steps, [
    { keyword: 'When', text: 'I press the "A" button' },
    { keyword: 'Then', text: 'the "A" panel is expanded' },
    { keyword: 'But', text: 'the "B" panel is hidden' },
  ])
  assert.deepEqual(read.scenarios[1].steps[1], {
    keyword: 'And',
    text: 'more',
  })
})

test('invariants are the @invariant scenarios', () => {
  const read = behaviourOf(text, 'demo.feature')
  assert.deepEqual(read.invariants, [
    {
      name: 'Always one',
      steps: [{ keyword: 'Then', text: 'something holds' }],
    },
  ])
})

test('deviations are the bullets with continuation lines joined by single spaces', () => {
  assert.deepEqual(behaviourOf(text, 'demo.feature').deviations, [
    'No Home key. The reference makes it optional.',
    'A panel has no region role.',
  ])
})

test('a missing deviations paragraph gives an empty list', () => {
  const read = behaviourOf(
    'Feature: Plain\n\n  Scenario: S\n    Given a\n',
    'p.feature',
  )
  assert.deepEqual(read.deviations, [])
})

test('text that does not parse throws an error naming the file', () => {
  assert.throws(() => behaviourOf('not gherkin', 'bad.feature'), /bad\.feature/)
})
