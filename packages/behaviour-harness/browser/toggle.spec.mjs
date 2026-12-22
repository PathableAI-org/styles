import { expect, test } from '@playwright/test'
import { createAxeChecker } from '../a11y.mjs'
import { loadFeature } from '../feature.mjs'
import { createMarkupContract } from '../markup-contract.mjs'
import { createRunner } from '../runner.mjs'
import { runScenarios } from '../run.mjs'
import { defineTarget } from '../target.mjs'
import { walkFeature } from '../walk.mjs'
import { walkBounds } from '../walk-config.mjs'
import { renderReferenceAccordion } from '../reference/accordion.mjs'
import { withFault } from './plant-fault.mjs'

// A test-owned target: two toggle buttons before the reference accordion and
// outside its root. Its example takes no configuration.

/** Puts the toggle buttons before the accordion and runs their behaviour. */
function togglesBefore() {
  const bar = document.createElement('div')
  for (const [name, pressed] of [
    ['Bold', 'false'],
    ['Italic', 'true'],
  ]) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = name
    button.setAttribute('aria-pressed', pressed)
    button.addEventListener('click', () => {
      button.setAttribute(
        'aria-pressed',
        String(button.getAttribute('aria-pressed') !== 'true'),
      )
    })
    bar.append(button)
  }
  document.querySelector('main').prepend(bar)
}

async function renderToggles(page) {
  await renderReferenceAccordion(page, { panels: 1, multiple: false })
  await page.evaluate(togglesBefore)
}

const toggles = defineTarget({
  name: 'reference',
  examples: { Toggles: renderToggles },
})

// Planted: a capturing listener stops every click before a toggle sees it.
function toggleStays() {
  document.addEventListener(
    'click',
    (event) => {
      if (event.target.closest('button[aria-pressed]')) {
        event.stopImmediatePropagation()
      }
    },
    true,
  )
}

// Planted: after the toggle flips, its value becomes one that is not a state.
function invalidAfterPress() {
  document.addEventListener('click', (event) => {
    event.target
      .closest('button[aria-pressed]')
      ?.setAttribute('aria-pressed', 'yes')
  })
}

// Planted: a toggle button by role alone, in a state that is neither value.
function mixedRoleButton() {
  document
    .querySelector('main')
    .firstElementChild.insertAdjacentHTML(
      'beforeend',
      '<span role="button" tabindex="0" aria-pressed="mixed">Underline</span>',
    )
}

const FEATURE = `@target:reference
Feature: Toggle buttons

  Scenario: A press turns a toggle on
    Given the "Toggles" example
    Then the "Bold" button is not pressed
    When I press the "Bold" button
    Then the "Bold" button is pressed

  Scenario: A second press turns it off
    Given the "Toggles" example
    When I press the "Bold" button
    And I press the "Bold" button
    Then the "Bold" button is not pressed

  Scenario: A press turns a pressed toggle off
    Given the "Toggles" example
    Then the "Italic" button is pressed
    When I press the "Italic" button
    Then the "Italic" button is not pressed

  Scenario: Space turns a toggle on
    Given the "Toggles" example
    When I press Space on the "Bold" button
    Then the "Bold" button is pressed

  Scenario: Enter turns a toggle on
    Given the "Toggles" example
    When I press Enter on the "Bold" button
    Then the "Bold" button is pressed

  @invariant
  Scenario: A toggle always has a state
    Then every toggle button is pressed or not pressed
`

const contract = createMarkupContract('accordion')

const load = (target) => loadFeature(FEATURE, 'toggle.feature', [target])

const run = (page, target) =>
  runScenarios(page, load(target), createRunner(), contract)

const walk = (page, target, bounds) =>
  walkFeature(page, load(target), bounds, {
    runner: createRunner(),
    axe: createAxeChecker(),
    contract,
  })

const BOUNDS = { ...walkBounds(), length: 2, runs: 0 }

test('the working toggle target passes the scenarios and the walk', async ({
  page,
}) => {
  expect(await run(page, toggles)).toEqual([])
  expect(await walk(page, toggles, BOUNDS)).toEqual([])
})

test('a toggle that does not flip fails each scenario that expects a change', async ({
  page,
}) => {
  const failures = await run(page, withFault(toggles, toggleStays))
  const pressed = 'at the step "the "Bold" button is pressed"'
  // "A second press turns it off" ends in the state it started in.
  const expected = [
    ['A press turns a toggle on', pressed],
    [
      'A press turns a pressed toggle off',
      'at the step "the "Italic" button is not pressed"',
    ],
    ['Space turns a toggle on', pressed],
    ['Enter turns a toggle on', pressed],
  ]
  expect(failures).toHaveLength(expected.length)
  for (const [index, texts] of expected.entries()) {
    for (const text of texts) expect(failures[index]).toContain(text)
  }
})

test('a toggle set to an invalid value fails the walk at its first press', async ({
  page,
}) => {
  const failures = await walk(
    page,
    withFault(toggles, invalidAfterPress),
    BOUNDS,
  )
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain(
    'shortest failing sequence (1 step(s)):\n  1. I press the "Bold" button',
  )
  expect(failures[0]).toContain('every toggle button is pressed or not pressed')
  expect(failures[0]).toContain('the button "Bold" has aria-pressed="yes"')
})

test('a toggle button that is not a button element is held to the invariant', async ({
  page,
}) => {
  const failures = await walk(page, withFault(toggles, mixedRoleButton), BOUNDS)
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain('every toggle button is pressed or not pressed')
  expect(failures[0]).toContain(
    'the button "Underline" has aria-pressed="mixed"',
  )
})

test('a target that is not configurable is walked with no random configuration', async ({
  page,
}) => {
  const fixed = defineTarget({
    name: 'reference',
    examples: {
      Toggles: async (frame, options) => {
        if (options !== undefined) {
          throw new Error('this example takes no configuration')
        }
        await renderToggles(frame)
      },
    },
  })
  const bounds = { ...BOUNDS, length: 1, runs: 3 }
  expect(await walk(page, fixed, bounds)).toEqual([])
})
