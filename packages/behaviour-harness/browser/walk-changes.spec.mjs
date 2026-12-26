import { expect, test } from '@playwright/test'
import { createAxeChecker } from '../a11y.mjs'
import { loadFeature } from '../feature.mjs'
import { createRunner } from '../runner.mjs'
import { defineTarget } from '../target.mjs'
import { actionAlphabet, walkFeature } from '../walk.mjs'
import { withFault } from './plant-fault.mjs'

// Self-tests of what a feature adds to its walks: Escape, dialog openers,
// hovers and a narrow walk from its scenarios, and keys from its `@walk-keys`
// tag. Each walk passes on a working test-owned target and fails on a fault that
// only that addition reaches.

/** A target with one example, named "Page", that `build` draws. */
const target = (build) =>
  defineTarget({
    name: 'reference',
    examples: {
      Page: async (page) => {
        await page.setContent(
          '<!doctype html><html lang="en"><title>Walk</title></html>',
        )
        await page.evaluate(build)
      },
    },
  })

/** The walk failures of a feature with these scenario and invariant steps. */
const walk = (page, each, steps, invariants, length = 2, tags = '') =>
  walkFeature(
    page,
    loadFeature(
      `@target:reference ${tags}
Feature: Walk

  Scenario: Needs
${steps.map((step) => `    Then ${step}`).join('\n')}

  @invariant
  Scenario: Holds
${invariants.map((step) => `    Then ${step}`).join('\n')}
`,
      'walk.feature',
      [each],
    ),
    { length, seed: 1, runs: 0, runLength: 1, maxPanels: 1 },
    {
      runner: createRunner(),
      axe: createAxeChecker(),
      contract: { check: async () => {} },
    },
  )

function disclosure() {
  document.body.innerHTML = `<main>
    <button type="button" aria-expanded="false" aria-controls="list">Languages</button>
    <ul id="list" hidden><li>Deutsch</li></ul>
  </main>`
  const button = document.querySelector('button')
  const expand = (open) => {
    button.setAttribute('aria-expanded', String(open))
    document.querySelector('#list').hidden = !open
  }
  button.addEventListener('click', () =>
    expand(button.getAttribute('aria-expanded') !== 'true'),
  )
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') expand(false)
  })
}

function escapeBreaks() {
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      document.querySelector('#list').hidden = false
    }
  })
}

const PANELS = ['every panel is visible exactly when its button is expanded']

test('W1: a walk presses Escape only when a scenario does', async ({
  page,
}) => {
  const pressesEscape = ['I press Escape']
  const working = target(disclosure)
  const broken = withFault(working, escapeBreaks)
  expect(await walk(page, working, pressesEscape, PANELS)).toEqual([])
  const failures = await walk(page, broken, pressesEscape, PANELS)
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain('1. I press Escape')
  expect(await walk(page, broken, ['I press Tab'], PANELS)).toEqual([])
})

function modal() {
  document.body.innerHTML = `<main>
    <button type="button" aria-controls="ask">Finish</button>
    <dialog id="ask" aria-label="Submit?"><button type="button">Keep editing</button></dialog>
  </main>`
  const dialog = document.querySelector('dialog')
  const opener = document.querySelector('button')
  opener.addEventListener('click', () => dialog.showModal())
  // One button: Tab keeps focus on it.
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') event.preventDefault()
  })
  dialog.querySelector('button').addEventListener('click', () => dialog.close())
}

// Planted: the dialog opens with focus left outside it.
function leavesFocusOutside() {
  const dialog = document.querySelector('dialog')
  dialog.showModal = () => {
    dialog.show()
    document.querySelector('button').focus()
  }
}

const HELD = ['while the "Submit?" dialog is open, focus is inside it']

test('W2: a walk presses a dialog opener, and not one behind a modal', async ({
  page,
}) => {
  const steps = ['I press Escape']
  const working = target(modal)
  // Sequences such as two presses of the opener finish: the second press is
  // one no user can make.
  expect(await walk(page, working, steps, HELD)).toEqual([])
  const broken = withFault(working, leavesFocusOutside)
  const failures = await walk(page, broken, steps, HELD)
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain('1. I press the "Finish" button')
  expect(failures[0]).toContain('expected focus inside the open dialog')
})

// Not modal: the dialog makes the rest of the page inert until it closes.
function inertDialog() {
  document.body.innerHTML = `<main>
    <button type="button" aria-controls="ask">Finish</button>
    <dialog id="ask" aria-label="Submit?"><button type="button">Keep editing</button></dialog>
  </main>`
  const dialog = document.querySelector('dialog')
  const opener = document.querySelector('button')
  const close = () => {
    opener.inert = false
    dialog.close()
  }
  opener.addEventListener('click', () => {
    opener.inert = true
    dialog.show()
  })
  dialog.querySelector('button').addEventListener('click', close)
  dialog.addEventListener('keydown', (event) => {
    // One button: Tab keeps focus on it.
    if (event.key === 'Tab') event.preventDefault()
    if (event.key === 'Escape') close()
  })
}

// Planted: Escape closes the dialog and leaves the page inert.
function escapeLeavesInert() {
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      document.querySelector('dialog').close()
    },
    true,
  )
}

test('W2: a walk presses an opener left inert after its dialog closes, and fails', async ({
  page,
}) => {
  const steps = ['I press Escape']
  const working = target(inertDialog)
  // While the dialog is open the opener is inert, and no walk presses it.
  expect(await walk(page, working, steps, HELD, 3)).toEqual([])
  const broken = withFault(working, escapeLeavesInert)
  const failures = await walk(page, broken, steps, HELD, 3)
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain('1. I press the "Finish" button')
  expect(failures[0]).toContain('2. I press Escape')
  expect(failures[0]).toContain('3. I press the "Finish" button')
  expect(failures[0]).toContain('the step "I press the "Finish" button" failed')
})

function tooltip() {
  document.body.innerHTML = `<main style="padding: 40px">
    <button type="button" aria-describedby="tip">Save</button>
    <span role="tooltip" id="tip" hidden>Saves it</span>
  </main>`
  const button = document.querySelector('button')
  const tip = document.querySelector('#tip')
  button.addEventListener('mouseenter', () => (tip.hidden = false))
  button.addEventListener('mouseleave', () => (tip.hidden = true))
}

function hoverBreaks() {
  document.querySelector('button').addEventListener('mouseenter', () => {
    document.querySelector('#tip').removeAttribute('id')
  })
}

const DESCRIBED = ['the "Save" button is described by the "Saves it" tooltip']

test('W3: a walk hovers over a tooltip owner only when a scenario hovers', async ({
  page,
}) => {
  const hovers = ['I hover over the "Save" button']
  const working = target(tooltip)
  const broken = withFault(working, hoverBreaks)
  expect(await walk(page, working, hovers, DESCRIBED)).toEqual([])
  const failures = await walk(page, broken, hovers, DESCRIBED)
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain('1. I hover over the "Save" button')
  expect(await walk(page, broken, ['I press Tab'], DESCRIBED)).toEqual([])
})

// At a narrow width the toggle inside the drawer is hidden until the menu
// button opens the drawer.
function drawer() {
  document.body.innerHTML = `<main>
    <button type="button" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav id="nav" aria-label="Primary" hidden>
      <button type="button" aria-expanded="false" aria-controls="care">Care</button>
      <ul id="care" hidden><li>Roster</li></ul>
    </nav>
  </main>`
  for (const button of document.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true'
      button.setAttribute('aria-expanded', String(open))
      document.getElementById(button.getAttribute('aria-controls')).hidden =
        !open
    })
  }
}

function narrowToggleBreaks() {
  if (window.innerWidth > 320) return
  document
    .querySelector('[aria-controls="care"]')
    .addEventListener('click', () => {
      document.querySelector('#care').hidden = true
    })
}

test('W4: an example named at a narrow viewport is walked there, with its alphabet recomputed', async ({
  page,
}) => {
  const narrow = ['the "Page" example at a narrow viewport']
  const working = target(drawer)
  const broken = withFault(working, narrowToggleBreaks)
  expect(await walk(page, working, narrow, PANELS)).toEqual([])
  const failures = await walk(page, broken, narrow, PANELS)
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain('narrow walk')
  expect(failures[0]).toContain('1. I press the "Menu" button')
  expect(failures[0]).toContain('2. I press the "Care" button')
  expect(await walk(page, broken, ['the "Page" example'], PANELS)).toEqual([])
})

// The disclosure with its button's text uppercased by CSS, as a utility does,
// by a class rule that is itself !important.
function uppercaseDisclosure() {
  document.body.innerHTML = `<style>.caps { text-transform: uppercase !important }</style>
  <main>
    <button type="button" class="caps" aria-expanded="false" aria-controls="list">Languages</button>
    <ul id="list" hidden><li>Deutsch</li></ul>
  </main>`
  const button = document.querySelector('button')
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true'
    button.setAttribute('aria-expanded', String(open))
    document.querySelector('#list').hidden = !open
  })
}

test('a walk names a button that CSS uppercases as the press step finds it', async ({
  page,
}) => {
  const working = target(uppercaseDisclosure)
  await working.examples.Page(page)
  const alphabet = await actionAlphabet(page)
  expect(alphabet).toContain('I press the "Languages" button')
  const presses = page.getByRole('button', { name: 'Languages', exact: true })
  await expect(presses).toHaveCount(1)
  await expect(page.locator('button')).toHaveCSS('text-transform', 'uppercase')
  expect(await walk(page, working, ['I press Tab'], PANELS)).toEqual([])
})

function listbox() {
  document.body.innerHTML = `<main>
    <ul role="listbox" aria-label="Pathway" tabindex="0">
      <li role="option" aria-selected="false">Healthcare</li>
      <li role="option" aria-selected="false">Logistics</li>
    </ul>
  </main>`
}

// Planted: ArrowDown removes an option, and nothing else does.
function arrowDownBreaks() {
  document.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      document.querySelector('[role="option"]:last-child').remove()
    }
  })
}

const BOTH = [
  'the options of the "Pathway" listbox read "Healthcare, Logistics"',
]

test('W6: a walk presses a key that the feature declares in @walk-keys', async ({
  page,
}) => {
  const steps = ['I press Tab']
  const tag = '@walk-keys:ArrowDown'
  const working = target(listbox)
  const broken = withFault(working, arrowDownBreaks)
  expect(await walk(page, working, steps, BOTH, 2, tag)).toEqual([])
  const failures = await walk(page, broken, steps, BOTH, 2, tag)
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain('1. I press ArrowDown')
  expect(await walk(page, broken, steps, BOTH)).toEqual([])
})
