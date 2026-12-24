import { expect, test } from '@playwright/test'
import { loadFeature } from '../feature.mjs'
import { createMarkupContract } from '../markup-contract.mjs'
import { createRunner } from '../runner.mjs'
import { runScenarios } from '../run.mjs'
import { defineTarget } from '../target.mjs'
import { renderReferenceAccordion } from '../reference/accordion.mjs'
import { withFault } from './plant-fault.mjs'

// A test-owned target: a "Save" button and live regions before the reference
// accordion and outside its root. Its example takes no configuration.

/**
 * Puts the controls before the accordion and runs their behaviour. "Progress"
 * is named through aria-labelledby and visually hidden, as a screen-reader-only
 * region is. "Upload progress" is named by two elements together, and "Total"
 * is a live region by the implicit role of its element. "Queue" is named by an
 * element with an aria-hidden part, beside a hidden region of the same name.
 */
function regionsBefore() {
  const bar = document.createElement('div')
  bar.innerHTML = [
    '<button type="button">Save</button>',
    // Its own wrapper, so a fault that hides an ancestor hides only "Updates".
    '<div><div role="status" aria-label="Updates"></div></div>',
    '<div role="alert" aria-label="Errors"></div>',
    '<div role="log" aria-live="off" aria-label="History"></div>',
    '<span id="progress-name">Progress</span>',
    '<div role="status" aria-labelledby="progress-name" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">\n  Step 1\n  of 2\n</div>',
    '<span id="upload-name">Upload</span> <span id="upload-part">progress</span>',
    '<div role="status" aria-labelledby="upload-name upload-part">Half done</div>',
    '<output aria-label="Total">3</output>',
    '<span id="queue-name">Queue<span aria-hidden="true"> (3)</span></span>',
    '<div role="status" aria-labelledby="queue-name">Visible text</div>',
    '<div hidden><div role="status" aria-live="assertive" aria-label="Queue">Stale hidden text</div></div>',
  ].join('')
  bar.querySelector('button').addEventListener('click', () => {
    bar.querySelector('[aria-label="Updates"]').textContent = 'Saved'
  })
  document.querySelector('main').prepend(bar)
}

const regions = defineTarget({
  name: 'reference',
  examples: {
    'Live regions': async (page) => {
      await renderReferenceAccordion(page, { panels: 1, multiple: false })
      await page.evaluate(regionsBefore)
    },
  },
})

// Planted: a capturing listener stops every click before the button sees it.
function nothingWritten() {
  document.addEventListener(
    'click',
    (event) => event.stopImmediatePropagation(),
    true,
  )
}

// Planted: the text goes into an element beside the live region.
function writtenElsewhere() {
  const region = document.querySelector('[aria-label="Updates"]')
  region.insertAdjacentHTML('afterend', '<div></div>')
  document.addEventListener(
    'click',
    (event) => {
      event.stopImmediatePropagation()
      region.nextElementSibling.textContent = 'Saved'
    },
    true,
  )
}

// Planted: the region interrupts instead of waiting.
function assertiveUpdates() {
  document
    .querySelector('[aria-label="Updates"]')
    .setAttribute('aria-live', 'assertive')
}

// Planted: each way of hiding the region.
function hiddenAttribute() {
  document.querySelector('[aria-label="Updates"]').hidden = true
}

function ariaHiddenAncestor() {
  document
    .querySelector('[aria-label="Updates"]')
    .parentElement.setAttribute('aria-hidden', 'true')
}

function displayNoneAncestor() {
  document.querySelector('[aria-label="Updates"]').parentElement.style.display =
    'none'
}

function visibilityHidden() {
  document.querySelector('[aria-label="Updates"]').style.visibility = 'hidden'
}

// Planted: a second live region takes the same name.
function secondRegion() {
  document
    .querySelector('[aria-label="Updates"]')
    .insertAdjacentHTML(
      'afterend',
      '<div role="status" aria-label="Updates"></div>',
    )
}

// Planted: the element keeps its name and is no longer a live region.
function noRole() {
  document.querySelector('[aria-label="Updates"]').removeAttribute('role')
}

const FEATURE = `@target:reference
Feature: Live regions

  Scenario: Saving says so
    Given the "Live regions" example
    Then the "Updates" live region is empty
    And the "Updates" live region is polite
    When I press the "Save" button
    Then the "Updates" live region says "Saved"

  Scenario: An alert is assertive by its role
    Given the "Live regions" example
    Then the "Errors" live region is assertive
    And the "Errors" live region is empty

  Scenario: An explicit value overrides the role
    Given the "Live regions" example
    Then the "History" live region is off

  Scenario: A visually hidden region named by another element
    Given the "Live regions" example
    Then the "Progress" live region is polite
    And the "Progress" live region says "Step 1 of 2"

  Scenario: A region named by two elements together
    Given the "Live regions" example
    Then the "Upload progress" live region says "Half done"

  Scenario: An output element is a polite region
    Given the "Live regions" example
    Then the "Total" live region is polite
    And the "Total" live region says "3"

  Scenario: A visible name leaves out the hidden part
    Given the "Live regions" example
    Then the "Queue" live region is polite
    And the "Queue" live region says "Visible text"
`

const contract = createMarkupContract('accordion')

const run = (page, target) =>
  runScenarios(
    page,
    loadFeature(FEATURE, 'live-region.feature', [target]),
    createRunner(),
    contract,
  )

/** Only "Saving says so" fails, at `step`, with `message`. */
async function expectFailure(page, fault, step, message) {
  const failures = await run(page, withFault(regions, fault))
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain('Saving says so')
  expect(failures[0]).toContain(`at the step "${step}"`)
  expect(failures[0]).toContain(message)
}

const EMPTY = 'the "Updates" live region is empty'
const SAYS = 'the "Updates" live region says "Saved"'

test('the working live-region target passes the scenarios', async ({
  page,
}) => {
  expect(await run(page, regions)).toEqual([])
})

test('part of a name built from two elements finds no region', async ({
  page,
}) => {
  const partial = `@target:reference
Feature: Part of a name

  Scenario: One of two naming elements
    Given the "Live regions" example
    Then the "Upload" live region is polite
`
  const failures = await runScenarios(
    page,
    loadFeature(partial, 'live-region-part.feature', [regions]),
    createRunner(),
    contract,
  )
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain('found no live region named "Upload"')
})

test('a button that writes nothing fails the text step', async ({ page }) => {
  await expectFailure(page, nothingWritten, SAYS, 'but it says ""')
})

test('text written outside the live region fails the text step', async ({
  page,
}) => {
  await expectFailure(page, writtenElsewhere, SAYS, 'but it says ""')
})

test('a changed politeness fails the politeness step', async ({ page }) => {
  await expectFailure(
    page,
    assertiveUpdates,
    'the "Updates" live region is polite',
    'but it is "assertive"',
  )
})

for (const [how, fault] of [
  ['by the hidden attribute', hiddenAttribute],
  ['by an aria-hidden ancestor', ariaHiddenAncestor],
  ['by a display: none ancestor', displayNoneAncestor],
  ['by visibility: hidden', visibilityHidden],
]) {
  test(`a region hidden ${how} fails as hidden`, async ({ page }) => {
    await expectFailure(
      page,
      fault,
      EMPTY,
      'the live region named "Updates" is hidden',
    )
  })
}

test('a second region with the same name fails with the count', async ({
  page,
}) => {
  await expectFailure(
    page,
    secondRegion,
    EMPTY,
    'expected exactly one live region named "Updates", found 2',
  )
})

test('an element that lost its live-region role fails as not found', async ({
  page,
}) => {
  await expectFailure(
    page,
    noRole,
    EMPTY,
    'found no live region named "Updates"',
  )
})

// A second test-owned target, for `comes to say`: "Save" writes "Saved" after
// a delay and clears it shortly after, so the text shows only for a moment.
function delayedRegion({ delay, shown }) {
  document.body.innerHTML =
    '<main><h1>Delayed</h1><button type="button">Save</button><div role="status" aria-label="Updates">Waiting</div></main>'
  const region = document.querySelector('[role="status"]')
  document.querySelector('button').addEventListener('click', () => {
    setTimeout(() => {
      region.textContent = 'Saved'
      if (shown) setTimeout(() => (region.textContent = 'Waiting'), shown)
    }, delay)
  })
}

const delayed = (name, options) =>
  defineTarget({
    name: 'reference',
    examples: {
      [name]: async (page) => {
        await page.setContent('<!doctype html><title>Delayed</title>')
        await page.evaluate(delayedRegion, options)
      },
    },
  })

const COMES = `@target:reference
Feature: A region that comes to say

  Scenario: Saving comes to say so
    Given the "Delayed" example
    When I press the "Save" button
    Then the "Updates" live region comes to say "Saved"
`

const runComes = (page, options) =>
  runScenarios(
    page,
    loadFeature(COMES, 'comes.feature', [delayed('Delayed', options)]),
    createRunner(),
    { check: async () => {} },
  )

test('comes to say passes on a text written after a delay', async ({
  page,
}) => {
  expect(await runComes(page, { delay: 500 })).toEqual([])
})

test('comes to say passes on a text shown only for a moment', async ({
  page,
}) => {
  expect(await runComes(page, { delay: 500, shown: 5 })).toEqual([])
})

// "Save" writes "Saved" while CSS keeps the region hidden. An animation then
// shows it for 300 ms and hides it again before the time runs out, with no
// further change to the DOM, so only a repeated look can see it.
function shownByCss() {
  document.body.innerHTML = `<style>
      [role="status"].saved { visibility: hidden; animation: show 300ms 300ms }
      @keyframes show { from, to { visibility: visible } }
    </style>
    <main><h1>Delayed</h1><button type="button">Save</button><div role="status" aria-label="Updates">Waiting</div></main>`
  const region = document.querySelector('[role="status"]')
  document.querySelector('button').addEventListener('click', () => {
    setTimeout(() => {
      region.className = 'saved'
      region.textContent = 'Saved'
    }, 200)
  })
}

test('comes to say passes on a region that CSS alone comes to show', async ({
  page,
}) => {
  const target = defineTarget({
    name: 'reference',
    examples: {
      Delayed: async (rendered) => {
        await rendered.setContent('<!doctype html><title>Delayed</title>')
        await rendered.evaluate(shownByCss)
      },
    },
  })
  const failures = await runScenarios(
    page,
    loadFeature(COMES, 'comes.feature', [target]),
    createRunner(),
    { check: async () => {} },
  )
  expect(failures).toEqual([])
})

test('comes to say fails on a text written after the time runs out', async ({
  page,
}) => {
  const failures = await runComes(page, { delay: 4000 })
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain('after 2 seconds it says "Waiting"')
})
