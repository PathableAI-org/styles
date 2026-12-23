import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFixtures } from '@pathableai/fixtures'
import {
  accordionFixtureConfigurations,
  react,
  reactControlled,
  targets,
} from './targets.mjs'

const [record] = readFixtures(undefined, { folders: ['accordion'] })
const fixtureNames = [...record.fixtures.keys()].sort()

test('the declared targets are the reference and the React targets, by name', () => {
  assert.deepEqual(
    targets.map((target) => target.name),
    [
      'reference',
      'react',
      'react-controlled',
      'react-button',
      'react-button-controlled',
      'react-footer',
      'react-footer-controlled',
    ],
  )
})

test('the fixture configurations are keyed by exactly the canonical fixtures', () => {
  assert.deepEqual(
    Object.keys(accordionFixtureConfigurations).sort(),
    fixtureNames,
  )
})

for (const target of [react, reactControlled]) {
  test(`the ${target.name} target names exactly the canonical accordion fixtures as its examples`, () => {
    assert.deepEqual(Object.keys(target.examples).sort(), fixtureNames)
  })

  test(`the ${target.name} target limits exactly the single-open fixtures to one open panel`, () => {
    const singleOpen = fixtureNames.filter(
      (state) => !accordionFixtureConfigurations[state].multiple,
    )
    assert.deepEqual(Object.keys(target.maxOpen).sort(), singleOpen)
    assert.ok(singleOpen.length > 0)
    for (const state of singleOpen) assert.equal(target.maxOpen[state], 1)
  })
}
