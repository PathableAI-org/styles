import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'
import { readFixtures } from '@pathableai/fixtures'
import { loadFeature } from '../feature.mjs'
import { runFeature, runScenarios } from '../run.mjs'
import { createMarkupContract } from '../markup-contract.mjs'
import { reference } from '../targets/reference.mjs'
import { withFault } from './plant-fault.mjs'

// The faults are planted on the declared reference target, over the canonical
// fixtures, and run against a small feature in the accordion's slug.
const FEATURE = `@target:reference
Feature: Planted accordion markup

  Scenario: A click toggles a section
    Given the "default" example
    When I press the "Eligibility" button
    Then the "Eligibility" panel is collapsed

  @invariant
  Scenario: Panels follow their buttons
    Given the "default" example
    Then every panel is visible exactly when its button is expanded
`

const BOUNDS = { length: 1, seed: 1, runs: 0, runLength: 1, maxPanels: 3 }

const contract = createMarkupContract('accordion')
const load = (target) => loadFeature(FEATURE, 'planted.feature', [target])

/** The failures of the planted feature on the reference target with `fault`. */
const failuresWith = (page, fault) =>
  runFeature(page, load(withFault(reference, fault)), {
    bounds: BOUNDS,
    contract,
  })

// A published class of another component: in the compiled manifest, in no
// accordion fixture. The fault runs in the page, so it repeats the literal.
const EXTRA_CLASS = 'pathable-tag'

// Planted in the initial state.
function extraClass() {
  document.querySelector('.pathable-accordion').classList.add('pathable-tag')
}

// Planted after the first click only.
function undeclaredDataAttributeAfterClick() {
  document
    .querySelector('button[aria-controls]')
    .addEventListener('click', () => {
      document
        .querySelector('.pathable-accordion__heading')
        .setAttribute('data-planted', 'x')
    })
}

// Planted after the first click only.
function styleAfterClick() {
  document
    .querySelector('button[aria-controls]')
    .addEventListener('click', () => {
      document
        .querySelector('.pathable-accordion__content')
        .setAttribute('style', 'color: red')
    })
}

test('the reference target over the canonical fixtures keeps the markup contract', async ({
  page,
}) => {
  expect(
    await runFeature(page, load(reference), { bounds: BOUNDS, contract }),
  ).toEqual([])
})

test('an extra class fails the run and names the target, example and state', async ({
  page,
}) => {
  const require = createRequire(import.meta.url)
  const manifest = JSON.parse(
    readFileSync(
      require.resolve('@pathableai/styles/css/manifest.json'),
      'utf8',
    ),
  )
  const published = manifest.modules.flatMap(({ classes }) => classes)
  const [record] = readFixtures(undefined, { folders: ['accordion'] })
  const fixtureHtml = [...record.fixtures.values()].map(({ html }) => html)
  expect(published).toContain(EXTRA_CLASS)
  expect(fixtureHtml.join('\n')).not.toContain(EXTRA_CLASS)
  const failures = (await failuresWith(page, extraClass)).join('\n')
  expect(failures).toContain('markup contract')
  expect(failures).toContain(`"${EXTRA_CLASS}"`)
  expect(failures).toContain('the target "reference"')
  expect(failures).toContain('example "default"')
  expect(failures).toContain('planted.feature:')
  expect(failures).toContain('walk failed on the target "reference"')
  expect(failures).toContain('(none: the initial state fails)')
})

test('an undeclared data-* attribute that appears after a click fails and names the sequence', async ({
  page,
}) => {
  const failures = await failuresWith(page, undeclaredDataAttributeAfterClick)
  const all = failures.join('\n')
  expect(all).toContain('"data-planted"')
  expect(all).toContain(
    'after the step "I press the "Eligibility" button" on the target "reference", example "default"',
  )
  const walk = failures.find((each) => each.startsWith('walk failed'))
  expect(walk).toContain('example "default"')
  expect(walk).toContain('1. I press the "Eligibility" button')
  expect(walk).toContain('after step 1:')
})

test('a style attribute that appears after a click fails and names the state', async ({
  page,
}) => {
  const failures = await failuresWith(page, styleAfterClick)
  const all = failures.join('\n')
  expect(all).toContain('style attribute is not allowed')
  expect(all).toContain('the target "reference"')
  const scenarios = await runScenarios(
    page,
    load(withFault(reference, styleAfterClick)),
    undefined,
    contract,
  )
  expect(scenarios).toHaveLength(1)
  expect(scenarios[0]).toContain('A click toggles a section')
})

test('a feature whose slug has no fixtures fails to build its contract', async ({
  page,
}) => {
  await expect(
    runFeature(page, load(reference), { bounds: BOUNDS }),
  ).rejects.toThrow(/planted\/: no such folder/u)
})
