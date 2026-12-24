import { expect, test } from '@playwright/test'
import { loadFeature } from '../feature.mjs'
import { createMarkupContract } from '../markup-contract.mjs'
import { createRunner } from '../runner.mjs'
import { runFeature, runScenarios } from '../run.mjs'
import { defineTarget } from '../target.mjs'
import { renderReferenceAccordion } from '../reference/accordion.mjs'
import { withFault } from './plant-fault.mjs'

// A test-owned target: a footer-like group of links, before the reference
// accordion and outside its root. It reads the width once, as it renders:
// below 480 CSS pixels the group starts collapsed, and otherwise expanded.

function footerBefore() {
  const narrow = window.innerWidth < 480
  const footer = document.createElement('div')
  footer.innerHTML = [
    `<button type="button" aria-expanded="${!narrow}" aria-controls="footer-links">Links</button>`,
    `<ul id="footer-links"${narrow ? ' hidden' : ''}><li><a href="#about">About</a></li></ul>`,
  ].join('')
  document.querySelector('main').prepend(footer)
}

async function renderFooter(page) {
  await renderReferenceAccordion(page, { panels: 1, multiple: false })
  await page.evaluate(footerBefore)
}

const footer = defineTarget({
  name: 'reference',
  examples: { Footer: renderFooter },
})

/** The footer target, noting the viewport each render finds as it starts. */
function recording(sizes) {
  return defineTarget({
    name: 'reference',
    examples: {
      Footer: async (page) => {
        sizes.push(
          await page.evaluate(
            () => `${window.innerWidth}x${window.innerHeight}`,
          ),
        )
        await renderFooter(page)
      },
    },
  })
}

const NARROW = 'Links start collapsed when narrow'
const DEFAULT = 'Links start expanded by default'

const FEATURE = `@target:reference
Feature: Narrow viewports

  Scenario: ${NARROW}
    Given the "Footer" example at a narrow viewport
    Then the "Links" panel is collapsed
    And the "Links" panel is hidden

  Scenario: ${DEFAULT}
    Given the "Footer" example
    Then the "Links" panel is expanded
    And the "Links" panel is visible
`

// The narrow scenario is last, so the walks start on the page it left.
const WALKED = `@target:reference
Feature: Walks after a narrow scenario

  Scenario: ${NARROW}
    Given the "Footer" example at a narrow viewport
    Then the "Links" panel is collapsed

  @invariant
  Scenario: Links are expanded at the default viewport
    Given the "Footer" example
    Then the "Links" panel is expanded
`

const contract = createMarkupContract('accordion')

const load = (text, target) => loadFeature(text, 'viewport.feature', [target])

const run = (page, target) =>
  runScenarios(page, load(FEATURE, target), createRunner(), contract)

/** Only the scenario `scenario` fails, at `step`, with `message`. */
async function expectFailure(page, fault, scenario, step, message) {
  const failures = await run(page, withFault(footer, fault))
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain(`the scenario "${scenario}"`)
  expect(failures[0]).toContain(`at the step "${step}"`)
  expect(failures[0]).toContain(message)
}

test('the working footer target passes the scenarios', async ({ page }) => {
  expect(await run(page, footer)).toEqual([])
})

// Planted: the group is expanded whatever the width.
function ignoresWidth() {
  document.querySelector('[aria-controls="footer-links"]').ariaExpanded = 'true'
  document.getElementById('footer-links').hidden = false
}

// Planted: the group is collapsed whatever the width.
function alwaysCollapsed() {
  document.querySelector('[aria-controls="footer-links"]').ariaExpanded =
    'false'
  document.getElementById('footer-links').hidden = true
}

// Planted: the style shows the links although they have the hidden attribute.
function shownWhileCollapsed() {
  const links = document.getElementById('footer-links')
  if (links.hidden) links.style.display = 'block'
}

// Planted: the style hides the links although they have no hidden attribute.
function hiddenWhileExpanded() {
  const links = document.getElementById('footer-links')
  if (!links.hidden) links.style.display = 'none'
}

for (const [how, fault, scenario, step, message] of [
  [
    'that ignores the width',
    ignoresWidth,
    NARROW,
    'the "Links" panel is collapsed',
    'expected the button named "Links" to have aria-expanded="false"',
  ],
  [
    'that is always collapsed',
    alwaysCollapsed,
    DEFAULT,
    'the "Links" panel is expanded',
    'expected the button named "Links" to have aria-expanded="true"',
  ],
  [
    'that shows its collapsed links',
    shownWhileCollapsed,
    NARROW,
    'the "Links" panel is hidden',
    'expected the panel of the button named "Links" to be hidden',
  ],
  [
    'that hides its expanded links',
    hiddenWhileExpanded,
    DEFAULT,
    'the "Links" panel is visible',
    'expected the panel of the button named "Links" to be visible',
  ],
]) {
  test(`a footer ${how} fails its scenario`, async ({ page }) => {
    await expectFailure(page, fault, scenario, step, message)
  })
}

test('each scenario renders in its own viewport, set before the render', async ({
  page,
}) => {
  const sizes = []
  expect(await run(page, recording(sizes))).toEqual([])
  expect(sizes).toEqual(['320x720', '1280x720'])
})

test('after a narrow scenario, the default walks render in the default viewport and the narrow walk at the narrow width', async ({
  page,
}) => {
  const sizes = []
  const failures = await runFeature(page, load(WALKED, recording(sizes)), {
    bounds: { length: 1, seed: 1, runs: 0, runLength: 1, maxPanels: 1 },
    contract,
  })
  // The invariant holds at the default width and, because the scenario names
  // the example at a narrow viewport, is also checked there, where it fails.
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain('(narrow walk up to 1 step(s)')
  expect(failures[0]).toContain(
    'the invariant "Links are expanded at the default viewport" failed',
  )
  // The scenario's render, then the default walk's, then the narrow walk's.
  const [scenario, ...walks] = sizes
  expect(scenario).toBe('320x720')
  expect(walks.join(' ')).toMatch(/^(1280x720 )+320x720( 320x720)*$/)
})
