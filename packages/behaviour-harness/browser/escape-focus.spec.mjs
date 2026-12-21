import { expect, test } from '@playwright/test'
import { loadFeature } from '../feature.mjs'
import { createMarkupContract } from '../markup-contract.mjs'
import { createRunner } from '../runner.mjs'
import { runScenarios } from '../run.mjs'
import { defineTarget } from '../target.mjs'
import { renderReferenceAccordion } from '../reference/accordion.mjs'
import { withFault } from './plant-fault.mjs'

// A test-owned target: the reference accordion inside a modal dialog that
// contains Tab and closes on Escape, with a button before it to return to.

/** Wraps the accordion in the dialog and runs the dialog's behaviour. */
function dialogAround() {
  const main = document.querySelector('main')
  const accordion = main.firstElementChild
  const opener = document.createElement('button')
  opener.type = 'button'
  opener.textContent = 'Open settings'
  const dialog = document.createElement('div')
  dialog.setAttribute('role', 'dialog')
  dialog.setAttribute('aria-modal', 'true')
  dialog.setAttribute('aria-label', 'Settings')
  const close = document.createElement('button')
  close.type = 'button'
  close.textContent = 'Close'
  main.prepend(opener)
  opener.after(dialog)
  dialog.append(accordion, close)
  dialog.addEventListener('keydown', (event) => {
    const tabbable = [...dialog.querySelectorAll('button')]
    const first = tabbable[0]
    const last = tabbable[tabbable.length - 1]
    if (event.key === 'Tab') {
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    } else if (event.key === 'Escape') {
      dialog.hidden = true
      opener.focus()
    }
  })
}

const settings = defineTarget({
  name: 'reference',
  examples: {
    Settings: async (page) => {
      await renderReferenceAccordion(page, { panels: 2, multiple: false })
      await page.evaluate(dialogAround)
    },
  },
})

// Planted: a capturing listener stops every Tab before the dialog sees it.
function noContainment() {
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Tab') event.stopImmediatePropagation()
    },
    true,
  )
}

// Planted: a capturing listener stops every Escape before the dialog sees it.
function escapeIgnored() {
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') event.stopImmediatePropagation()
    },
    true,
  )
}

const FEATURE = `@target:reference
Feature: Escape and focus containment

  Scenario: Shift+Tab on the first button wraps inside the dialog
    Given the "Settings" example
    When I press Shift+Tab on the "Section 1" button
    Then focus is inside the "Settings" dialog
    And focus is on the "Close" button

  Scenario: Tab on the last button wraps inside the dialog
    Given the "Settings" example
    When I press Tab on the "Close" button
    Then focus is inside the "Settings" dialog
    And focus is on the "Section 1" button

  Scenario: Escape returns focus to the opener
    Given the "Settings" example
    When I press Escape on the "Section 1" button
    Then focus is on the "Open settings" button
`

const contract = createMarkupContract('accordion')

const run = (page, target) =>
  runScenarios(
    page,
    loadFeature(FEATURE, 'escape-focus.feature', [target]),
    createRunner(),
    contract,
  )

test('the working dialog target passes the Escape and containment scenarios', async ({
  page,
}) => {
  expect(await run(page, settings)).toEqual([])
})

test('a dialog that does not contain Tab fails the containment scenarios', async ({
  page,
}) => {
  const failures = await run(page, withFault(settings, noContainment))
  expect(failures).toHaveLength(2)
  for (const failure of failures) {
    expect(failure).toContain('focus is inside the "Settings" dialog')
    expect(failure).toContain(
      'expected focus inside the dialog named "Settings"',
    )
  }
})

test('a dialog that ignores Escape fails the Escape scenario', async ({
  page,
}) => {
  const failures = await run(page, withFault(settings, escapeIgnored))
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain('Escape returns focus to the opener')
  expect(failures[0]).toContain('focus is on the "Open settings" button')
})

test('focus inside a dialog that does not exist fails and names it', async ({
  page,
}) => {
  await page.setContent('<button>Alone</button>')
  await page.getByRole('button', { name: 'Alone' }).focus()
  await expect(
    createRunner().run({ page }, 'focus is inside the "Settings" dialog'),
  ).rejects.toThrow(/expected exactly one dialog named "Settings", found 0/u)
})

test('focus inside a navigation passes inside it and fails outside it', async ({
  page,
}) => {
  await page.setContent(
    '<nav aria-label="Menu"><a href="#a">Home</a></nav><button>Outside</button>',
  )
  const world = { page }
  const runner = createRunner()
  await page.getByRole('link', { name: 'Home' }).focus()
  await runner.run(world, 'focus is inside the "Menu" navigation')
  await page.getByRole('button', { name: 'Outside' }).focus()
  await expect(
    runner.run(world, 'focus is inside the "Menu" navigation'),
  ).rejects.toThrow(/expected focus inside the navigation named "Menu"/u)
})
