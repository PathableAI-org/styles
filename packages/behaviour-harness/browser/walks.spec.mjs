import { expect, test } from '@playwright/test'
import { createAxeChecker } from '../a11y.mjs'
import { loadFeature } from '../feature.mjs'
import { createRunner } from '../runner.mjs'
import { runFeature, runScenarios } from '../run.mjs'
import { defineTarget } from '../target.mjs'
import { selfTest as reference } from './self-test-target.mjs'
import { actionAlphabet, runSequence } from '../walk.mjs'
import { sequences } from '../walk-plan.mjs'

const FEATURE = `@target:reference
Feature: Planted accordion

  Scenario: Enter toggles a panel
    Given the "Accordion" example
    When I press Enter on the "Section 1" button
    Then the "Section 1" panel is expanded
    And the "Section 1" panel is visible

  Scenario: Space toggles a panel
    Given the "Accordion" example
    When I press Space on the "Section 2" button
    Then the "Section 2" panel is expanded

  Scenario: Opening a panel closes the others
    Given the "Accordion" example
    When I press the "Section 1" button
    And I press the "Section 2" button
    Then the "Section 1" panel is collapsed
    And the "Section 2" panel is expanded

  @invariant
  Scenario: Panels follow their buttons
    Then every panel is visible exactly when its button is expanded

  @invariant
  Scenario: A single-open accordion has at most one open panel
    Given the "Accordion" example
    Then at most one panel is expanded
`

const BOUNDS = { length: 2, seed: 1, runs: 2, runLength: 2, maxPanels: 3 }

/** A target whose examples run `fault` in the page after the reference render. */
function faulty(fault) {
  return defineTarget({
    name: 'reference',
    examples: Object.fromEntries(
      Object.entries(reference.examples).map(([name, render]) => [
        name,
        async (page, options) => {
          await render(page, options)
          await page.evaluate(fault)
        },
      ]),
    ),
    maxOpen: reference.maxOpen,
  })
}

const load = (text, target = reference) =>
  loadFeature(text, 'planted.feature', [target])

// Planted in the page after the reference behaviour: opening a panel right
// after a panel was closed leaves the opened panel hidden.
function openAfterCloseHidesPanel() {
  let closedLast = false
  for (const button of document.querySelectorAll('button[aria-controls]')) {
    button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') === 'true'
      if (expanded && closedLast) {
        document.getElementById(button.getAttribute('aria-controls')).hidden =
          true
      }
      closedLast = !expanded
    })
  }
}

// The first click hides its panel while aria-expanded says it is open; the
// next click puts it right again.
function transientHiddenState() {
  let pending = null
  for (const button of document.querySelectorAll('button[aria-controls]')) {
    button.addEventListener('click', () => {
      if (pending) pending.hidden = false
      pending = null
      if (button.getAttribute('aria-expanded') === 'true') {
        pending = document.getElementById(button.getAttribute('aria-controls'))
        pending.hidden = true
      }
    })
  }
}

// The first toggle adds an image with no text alternative.
function imageWithoutAlt() {
  document.querySelector('button[aria-controls]').addEventListener(
    'click',
    () => {
      document
        .querySelector('main')
        .insertAdjacentHTML(
          'beforeend',
          '<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">',
        )
    },
    { once: true },
  )
}

// Space no longer activates a button.
function spaceDoesNotToggle() {
  document.addEventListener(
    'keyup',
    (event) => {
      if (event.key === ' ') event.preventDefault()
    },
    true,
  )
}

test('V-007: the planted feature passes on the reference target', async ({
  page,
}) => {
  expect(await runFeature(page, load(FEATURE), { bounds: BOUNDS })).toEqual([])
})

test('V-008: a toggle that Space does not trigger fails the scenarios', async ({
  page,
}) => {
  const target = faulty(spaceDoesNotToggle)
  const failures = await runScenarios(page, load(FEATURE, target))
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain('planted.feature:')
  expect(failures[0]).toContain('Space toggles a panel')
  expect(failures[0]).toContain('the "Section 2" panel is expanded')
  expect(failures[0]).toContain('"reference"')
})

test('V-005: a fault after a multi-step sequence fails the walk and names the shortest sequence', async ({
  page,
}) => {
  const target = faulty(openAfterCloseHidesPanel)
  const failures = await runFeature(page, load(FEATURE, target), {
    bounds: { ...BOUNDS, length: 3, runs: 0 },
  })
  expect(failures.length).toBeGreaterThan(0)
  const message = failures[0]
  expect(message).toContain('example "Accordion"')
  expect(message).toContain('shortest failing sequence (3 step(s))')
  expect(message).toContain('1. I press the "Section 1" button')
  expect(message).toContain('3. I press the "Section 1" button')
  expect(message).toContain('every panel is visible exactly when')
})

test('V-005: a random run failure prints the seed, configuration and sequence', async ({
  page,
}) => {
  const target = faulty(openAfterCloseHidesPanel)
  const failures = await runFeature(page, load(FEATURE, target), {
    bounds: { length: 1, seed: 7, runs: 6, runLength: 3, maxPanels: 3 },
  })
  const random = failures.find((each) => each.includes('random run'))
  expect(random).toContain('seed 7')
  expect(random).toContain('configuration: {"example"')
  expect(random).toContain('shortest failing sequence')
})

test('V-005: the invariants are checked after every step, not only at the end', async ({
  page,
}) => {
  const target = faulty(transientHiddenState)
  const model = load(FEATURE, target)
  const runner = createRunner()
  const context = {
    invariants: model.invariants.filter((each) => each.example === null),
    runner,
    axe: createAxeChecker(),
  }
  await target.examples['Multiselectable accordion'](page, undefined)
  const world = { page, target, example: 'Multiselectable accordion' }
  const failure = await runSequence(
    world,
    [
      'I press the "Section 1" button',
      'I press the "Section 2" button',
      'I press the "Section 2" button',
    ],
    context,
  )
  // The state after step 1 is bad. Only a check after every step reports
  // step 1: a check at the end would report step 3.
  expect(failure.step).toBe(1)
  expect(failure.sequence).toHaveLength(1)
})

test('V-006: an axe violation that appears only after interaction fails the run', async ({
  page,
}) => {
  const target = faulty(imageWithoutAlt)
  const failures = await runFeature(page, load(FEATURE, target), {
    bounds: { ...BOUNDS, runs: 0 },
  })
  expect(failures.length).toBeGreaterThan(0)
  expect(failures[0]).toContain('shortest failing sequence (1 step(s))')
  expect(failures[0]).toContain('image-alt')
})

test('axe runs once per distinct DOM state', async ({ page }) => {
  const model = load(FEATURE)
  const checker = createAxeChecker()
  let checks = 0
  const axe = {
    check: (each) => {
      checks += 1
      return checker.check(each)
    },
  }
  const bounds = { ...BOUNDS, length: 2, runs: 0 }
  expect(await runFeature(page, model, { bounds, axe })).toEqual([])

  // Count the distinct states of the same walks independently: the initial
  // state and the state after each step of each sequence, per example.
  const states = new Set()
  const runner = createRunner()
  for (const example of Object.keys(reference.examples)) {
    await reference.examples[example](page)
    const alphabet = await actionAlphabet(page)
    const world = { page, target: reference, example }
    const html = () =>
      page.evaluate(() => {
        const all = [...document.querySelectorAll('*')]
        return `${all.indexOf(document.activeElement)}\n${document.documentElement.outerHTML}`
      })
    for (const sequence of sequences(alphabet, bounds.length)) {
      await reference.examples[example](page)
      states.add(await html())
      for (const text of sequence) {
        await runner.run(world, text)
        states.add(await html())
      }
    }
  }
  // axe analyzed each distinct state once, though states repeat across steps.
  expect(checker.runs).toBe(states.size)
  expect(checker.runs).toBeGreaterThan(1)
  expect(checks).toBeGreaterThan(checker.runs)
})
