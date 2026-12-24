import { expect, test } from '@playwright/test'
import { loadFeature } from '../feature.mjs'
import { createRunner } from '../runner.mjs'
import { runScenarios } from '../run.mjs'
import { defineTarget } from '../target.mjs'
import { withFault } from './plant-fault.mjs'

// A test-owned calendar-like grid for the cell, current, disabled and tab-stop
// steps and the Page key values.

function calendarPage() {
  document.body.innerHTML = `<main>
    <table role="grid" aria-label="Days">
      <tbody>
        <tr>
          <td aria-selected="false"><button type="button" tabindex="-1" disabled>7</button></td>
          <td aria-selected="false"><button type="button" tabindex="-1" aria-disabled="true">8</button></td>
          <td aria-selected="true"><button type="button" tabindex="0">15</button></td>
          <td aria-selected="false"><button type="button" tabindex="-1" aria-current="date">22</button></td>
          <td aria-selected="false"><button type="button" tabindex="-1" aria-current="false">23</button></td>
        </tr>
      </tbody>
    </table>
    <output aria-label="Pressed"></output>
  </main>`
  document.addEventListener('keydown', (event) => {
    if (!event.key.startsWith('Page')) return
    event.preventDefault()
    document.querySelector('output').textContent =
      (event.shiftKey ? 'Shift+' : '') + event.key
  })
}

const calendar = defineTarget({
  name: 'reference',
  examples: {
    Calendar: async (page) => {
      await page.setContent(
        '<!doctype html><html lang="en"><title>Calendar</title></html>',
      )
      await page.evaluate(calendarPage)
    },
  },
})

const run = (page, steps, target = calendar) =>
  runScenarios(
    page,
    loadFeature(
      `@target:reference
Feature: Calendar

  Scenario: S
    Given the "Calendar" example
${steps.map((step) => `    Then ${step}`).join('\n')}
`,
      'calendar.feature',
      [target],
    ),
    createRunner(),
    { check: async () => {} },
  )

const SELECTED = 'the cell of the "15" button is selected'
const UNSELECTED = 'the cell of the "22" button is not selected'
const ONE_SELECTED = 'every grid has at most one selected cell'
const CURRENT = 'the "22" button is current'
const NOT_CURRENT = 'the "23" button is not current'
const DISABLED = 'the "7" button is disabled'
const ARIA_DISABLED = 'the "8" button is disabled'
const ENABLED = 'the "15" button is not disabled'
const ONE_STOP = 'every grid has one tab stop'
const says = (key) => `the "Pressed" live region says "${key}"`

test('the working grid passes every step and Page key', async ({ page }) => {
  expect(
    await run(page, [
      SELECTED,
      UNSELECTED,
      ONE_SELECTED,
      CURRENT,
      NOT_CURRENT,
      'the "15" button is not current',
      DISABLED,
      ARIA_DISABLED,
      ENABLED,
      ONE_STOP,
      'I press PageUp',
      says('PageUp'),
      'I press PageDown',
      says('PageDown'),
      'I press Shift+PageUp',
      says('Shift+PageUp'),
      'I press Shift+PageDown on the "15" button',
      says('Shift+PageDown'),
    ]),
  ).toEqual([])
})

function noGrid() {
  document.querySelector('table').hidden = true
}

test('the grid invariants hold with no shown grid', async ({ page }) => {
  expect(
    await run(page, [ONE_SELECTED, ONE_STOP], withFault(calendar, noGrid)),
  ).toEqual([])
})

function ignoresShift() {
  document.addEventListener('keydown', (event) => {
    if (event.key.startsWith('Page')) {
      document.querySelector('output').textContent = event.key
    }
  })
}

function ignoresPageKeys() {
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key.startsWith('Page')) event.stopImmediatePropagation()
    },
    true,
  )
}

for (const [how, fault, key] of [
  ['a PageUp that is ignored', ignoresPageKeys, 'PageUp'],
  ['a PageDown that is ignored', ignoresPageKeys, 'PageDown'],
  ['a Shift+PageUp read as PageUp', ignoresShift, 'Shift+PageUp'],
  ['a Shift+PageDown read as PageDown', ignoresShift, 'Shift+PageDown'],
]) {
  test(`${how} fails the step after the key`, async ({ page }) => {
    const failures = await run(
      page,
      [`I press ${key}`, says(key)],
      withFault(calendar, fault),
    )
    expect(failures).toHaveLength(1)
    expect(failures[0]).toContain(`at the step "${says(key)}"`)
  })
}

// Each planted fault, the step it breaks and what the failure says.

function unselected() {
  document.querySelector('[tabindex="0"]').parentElement.ariaSelected = 'false'
}

function selectedToo() {
  for (const cell of document.querySelectorAll('td')) {
    cell.setAttribute('aria-selected', 'true')
  }
}

function notCurrent() {
  document
    .querySelector('[aria-current="date"]')
    .removeAttribute('aria-current')
}

function allCurrent() {
  for (const button of document.querySelectorAll('button')) {
    button.setAttribute('aria-current', 'date')
  }
}

function allEnabled() {
  for (const button of document.querySelectorAll('button')) {
    button.disabled = false
    button.removeAttribute('aria-disabled')
  }
}

function ariaDisabled() {
  document.querySelector('[tabindex="0"]').setAttribute('aria-disabled', 'true')
}

function everyStop() {
  for (const button of document.querySelectorAll('button')) button.tabIndex = 0
}

function secondGridWithNoStop() {
  document
    .querySelector('main')
    .insertAdjacentHTML(
      'beforeend',
      '<table role="grid" aria-label="Months"><tr><td>June</td></tr></table>',
    )
}

for (const [how, fault, step, message] of [
  ['an unselected cell', unselected, SELECTED, 'aria-selected="true"'],
  ['a selected cell', selectedToo, UNSELECTED, 'aria-selected="false"'],
  ['several selected cells', selectedToo, ONE_SELECTED, '"Days" has 5'],
  ['a button not current', notCurrent, CURRENT, 'has no aria-current'],
  ['a button left current', allCurrent, NOT_CURRENT, 'aria-current="date"'],
  ['an enabled button', allEnabled, DISABLED, 'to be disabled'],
  ['an ARIA-enabled button', allEnabled, ARIA_DISABLED, 'to be disabled'],
  ['a disabled button', ariaDisabled, ENABLED, 'not to be disabled'],
  // The natively disabled button is not tabbable.
  ['every button a tab stop', everyStop, ONE_STOP, 'found 4'],
  [
    'a second grid with no tab stop',
    secondGridWithNoStop,
    ONE_STOP,
    '"Months", found 0',
  ],
]) {
  test(`${how} fails its step`, async ({ page }) => {
    const failures = await run(page, [step], withFault(calendar, fault))
    expect(failures).toHaveLength(1)
    expect(failures[0]).toContain(`at the step "${step}"`)
    expect(failures[0]).toContain(message)
  })
}
