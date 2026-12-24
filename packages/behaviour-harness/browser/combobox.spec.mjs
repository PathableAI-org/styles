import { expect, test } from '@playwright/test'
import { loadFeature } from '../feature.mjs'
import { createRunner } from '../runner.mjs'
import { runScenarios } from '../run.mjs'
import { defineTarget } from '../target.mjs'
import { withFault } from './plant-fault.mjs'

// A test-owned target for the combobox and option steps: a text field that
// controls a listbox, with focus kept in the field.

function comboboxPage() {
  document.body.innerHTML = `<main>
    <label for="field">Pathway</label>
    <input id="field" role="combobox" aria-expanded="false" aria-controls="list" autocomplete="off">
    <ul id="list" role="listbox" aria-label="Pathway" hidden>
      <li id="care" role="option" aria-selected="false">  Health
        care </li>
      <li id="it" role="option" aria-selected="false">IT support</li>
      <li id="gone" role="option" aria-selected="false" hidden>Retired</li>
    </ul>
  </main>`
  const field = document.querySelector('input')
  const list = document.querySelector('ul')
  const options = [...list.querySelectorAll('li:not([hidden])')]
  const activate = (option) => {
    for (const each of options) {
      each.setAttribute('aria-selected', String(each === option))
    }
    if (option) field.setAttribute('aria-activedescendant', option.id)
    else field.removeAttribute('aria-activedescendant')
  }
  const expand = (open) => {
    field.setAttribute('aria-expanded', String(open))
    list.hidden = !open
    if (!open) activate(null)
  }
  field.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      const at = options.findIndex(
        (option) => option.id === field.getAttribute('aria-activedescendant'),
      )
      expand(true)
      activate(options[Math.min(at + 1, options.length - 1)])
    }
    if (event.key === 'Escape') expand(false)
  })
  for (const option of options) {
    option.addEventListener('click', () => {
      field.value = option.textContent.trim()
      expand(false)
    })
  }
}

const combobox = defineTarget({
  name: 'reference',
  examples: {
    Combobox: async (page) => {
      await page.setContent(
        '<!doctype html><html lang="en"><title>Combobox</title></html>',
      )
      await page.evaluate(comboboxPage)
    },
  },
})

const run = (page, steps, target = combobox) =>
  runScenarios(
    page,
    loadFeature(
      `@target:reference
Feature: Combobox

  Scenario: S
    Given the "Combobox" example
${steps.map((step) => `    Then ${step}`).join('\n')}
`,
      'combobox.feature',
      [target],
    ),
    createRunner(),
    { check: async () => {} },
  )

const EXPANDED = 'the "Pathway" combobox is expanded'
const COLLAPSED = 'the "Pathway" combobox is collapsed'
const ACTIVE = 'the active option of the "Pathway" combobox is "IT support"'
const NONE = 'the "Pathway" combobox has no active option'
const READ =
  'the options of the "Pathway" listbox read "Health care, IT support"'
const PRESS = 'I press the "IT support" option'
const MATCHES =
  'the "Pathway" combobox is expanded exactly when the "Pathway" listbox is open'
const ONLY = 'only the active option of the "Pathway" combobox is selected'
const OPEN = 'I press ArrowDown on the "Pathway" field'

test('the working combobox passes every step', async ({ page }) => {
  expect(
    await run(page, [
      COLLAPSED,
      NONE,
      MATCHES,
      ONLY,
      OPEN,
      EXPANDED,
      READ,
      MATCHES,
      ONLY,
      'I press ArrowDown',
      ACTIVE,
      ONLY,
      PRESS,
      COLLAPSED,
      NONE,
      'the "Pathway" field has the value "IT support"',
    ]),
  ).toEqual([])
})

// The listbox may be absent from the page while the combobox is collapsed.
function noListbox() {
  document.querySelector('ul').remove()
}

test('a collapsed combobox may have no listbox', async ({ page }) => {
  expect(
    await run(page, [MATCHES, ONLY], withFault(combobox, noListbox)),
  ).toEqual([])
})

// Each planted fault, the steps it breaks and what the failure says.

function saysExpanded() {
  document.querySelector('input').setAttribute('aria-expanded', 'true')
}

function saysCollapsed() {
  const field = document.querySelector('input')
  field.addEventListener('keydown', () =>
    field.setAttribute('aria-expanded', 'false'),
  )
}

function wrongActive() {
  const field = document.querySelector('input')
  field.addEventListener('keydown', () =>
    field.setAttribute('aria-activedescendant', 'care'),
  )
}

function missingActive() {
  const field = document.querySelector('input')
  field.addEventListener('keydown', () =>
    field.setAttribute('aria-activedescendant', 'nowhere'),
  )
}

function hiddenActive() {
  const field = document.querySelector('input')
  field.addEventListener('keydown', () => {
    document.querySelector('#it').hidden = true
    field.setAttribute('aria-activedescendant', 'it')
  })
}

function keepsActive() {
  document.querySelector('input').setAttribute('aria-activedescendant', 'it')
}

function showsRetired() {
  document.querySelector('#gone').hidden = false
}

function twoOptions() {
  document
    .querySelector('main')
    .insertAdjacentHTML(
      'beforeend',
      '<div role="listbox" aria-label="Other"><div role="option">IT support</div></div>',
    )
}

function ignoresPress() {
  document
    .querySelector('#it')
    .addEventListener(
      'click',
      (event) => event.stopImmediatePropagation(),
      true,
    )
}

function shownWhileCollapsed() {
  document.querySelector('ul').hidden = false
}

// ArrowDown makes "care" the active option, so the fault selects "it" as well.
function twoSelected() {
  const field = document.querySelector('input')
  field.addEventListener('keydown', () =>
    document.querySelector('#it').setAttribute('aria-selected', 'true'),
  )
}

function selectedWhileClosed() {
  document.querySelector('#it').setAttribute('aria-selected', 'true')
}

function twoComboboxes() {
  document
    .querySelector('main')
    .insertAdjacentHTML(
      'beforeend',
      '<input role="combobox" aria-label="Pathway" aria-expanded="false">',
    )
}

for (const [how, fault, steps, message] of [
  ['collapsed state', saysExpanded, [COLLAPSED], 'aria-expanded="false"'],
  ['expanded state', saysCollapsed, [OPEN, EXPANDED], 'aria-expanded="true"'],
  [
    'the wrong active option',
    wrongActive,
    [OPEN, ACTIVE],
    'to be a shown option named "IT support"',
  ],
  [
    'an active id that no element has',
    missingActive,
    [OPEN, ACTIVE],
    'found 0',
  ],
  ['a hidden active option', hiddenActive, [OPEN, ACTIVE], 'not shown'],
  ['an active option left set', keepsActive, [NONE], 'is "it"'],
  ['an option too many', showsRetired, [OPEN, READ], 'Retired'],
  ['two options of one name', twoOptions, [OPEN, PRESS], 'found 2'],
  [
    'an option that ignores a press',
    ignoresPress,
    [OPEN, PRESS, COLLAPSED],
    'aria-expanded="false"',
  ],
  [
    'a listbox open while collapsed',
    shownWhileCollapsed,
    [MATCHES],
    'is open while',
  ],
  [
    'a listbox shut while expanded',
    saysExpanded,
    [MATCHES],
    'is not open while',
  ],
  ['two selected options', twoSelected, [OPEN, ONLY], '["care","it"]'],
  ['a selected option with none active', selectedWhileClosed, [ONLY], '["it"]'],
  ['two comboboxes of one name', twoComboboxes, [COLLAPSED], 'found 2'],
]) {
  test(`${how} fails its step`, async ({ page }) => {
    const failures = await run(page, steps, withFault(combobox, fault))
    expect(failures).toHaveLength(1)
    expect(failures[0]).toContain(`at the step "${steps.at(-1)}"`)
    expect(failures[0]).toContain(message)
  })
}
