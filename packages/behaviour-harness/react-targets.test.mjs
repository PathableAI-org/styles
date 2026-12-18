import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { repositoryFeaturePaths } from './check.mjs'
import { loadFeature } from './feature.mjs'
import {
  accordionFixtureConfigurations,
  react,
  reactControlled,
  reference,
  targets,
} from './targets.mjs'

const fixtureNames = Object.keys(accordionFixtureConfigurations).sort()

test('the declared targets are the reference and both React targets, by name', () => {
  assert.deepEqual(
    targets.map((target) => target.name),
    ['reference', 'react', 'react-controlled'],
  )
})

for (const target of [react, reactControlled]) {
  test(`the ${target.name} target names exactly the canonical accordion fixtures as its examples`, () => {
    assert.deepEqual(Object.keys(target.examples).sort(), fixtureNames)
  })

  test(`the ${target.name} target limits the single-open examples to one open panel, as the reference does`, () => {
    assert.deepEqual(target.maxOpen, reference.maxOpen)
    assert.deepEqual(Object.keys(target.maxOpen).sort(), [
      'all-collapsed',
      'bordered',
      'default',
    ])
  })
}

test('the accordion specification declares the reference and both React targets', () => {
  const [file] = repositoryFeaturePaths().filter((path) =>
    path.endsWith('accordion.feature'),
  )
  const model = loadFeature(readFileSync(file, 'utf8'), file)
  assert.deepEqual(
    model.targets.map((target) => target.name),
    ['reference', 'react', 'react-controlled'],
  )
})
