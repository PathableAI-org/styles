import { expect, test } from '@playwright/test'
import { loadFeature } from '../feature.mjs'
import { createMarkupContract } from '../markup-contract.mjs'
import { createRunner } from '../runner.mjs'
import { runScenarios } from '../run.mjs'
import { defineTarget } from '../target.mjs'
import { renderReferenceAccordion } from '../reference/accordion.mjs'
import { withFault } from './plant-fault.mjs'

// A test-owned target: popups and their owners before the reference accordion
// and outside its root. Its example takes no configuration.

/**
 * Puts the owners before the accordion and runs their behaviour. The "Actions
 * menu" is a portal appended to the body, "Settings" a modal dialog, "More
 * about help" a popover and "Countries" a listbox rendered in place.
 */
function popupsBefore() {
  const bar = document.createElement('div')
  bar.innerHTML = [
    '<button type="button" aria-controls="actions-menu">Actions</button>',
    '<button type="button" aria-controls="settings-dialog">Settings</button>',
    '<dialog id="settings-dialog" aria-label="Settings"><button type="button">Close</button></dialog>',
    '<button type="button" aria-describedby="help-hint help-tip">Help</button>',
    '<span id="help-hint">Opens a hint</span>',
    '<div id="help-tip" role="tooltip" popover="manual">More about help</div>',
    '<input role="combobox" aria-label="Country" aria-controls="country-list">',
    '<button type="button">Show countries</button>',
    '<ul id="country-list" role="listbox" aria-label="Countries" hidden><li role="option">Chile</li></ul>',
  ].join('')
  document.querySelector('main').prepend(bar)
  document.body.insertAdjacentHTML(
    'beforeend',
    '<div id="actions-menu" role="menu" aria-label="Actions menu" hidden><div role="menuitem">Copy</div></div>',
  )

  const press = (name, run) => {
    const found = [...bar.querySelectorAll('button')].find(
      (button) => button.textContent === name,
    )
    found.addEventListener('click', run)
  }
  const toggle = (id) => () => {
    const popup = document.getElementById(id)
    popup.hidden = !popup.hidden
  }
  const dialog = bar.querySelector('dialog')
  press('Actions', toggle('actions-menu'))
  press('Settings', () => dialog.showModal())
  press('Close', () => dialog.close())
  press('Help', () => document.getElementById('help-tip').togglePopover())
  press('Show countries', toggle('country-list'))
}

const popups = defineTarget({
  name: 'reference',
  examples: {
    Popups: async (page) => {
      await renderReferenceAccordion(page, { panels: 1, multiple: false })
      await page.evaluate(popupsBefore)
    },
  },
})

const FEATURE = `@target:reference
Feature: Popups

  Scenario: A menu in a portal
    Given the "Popups" example
    Then the "Actions" button controls the "Actions menu" menu
    And the "Actions menu" menu is closed
    When I press the "Actions" button
    Then the "Actions menu" menu is open
    When I press the "Actions" button
    Then the "Actions menu" menu is closed

  Scenario: A modal dialog
    Given the "Popups" example
    Then the "Settings" button controls the "Settings" dialog
    And the "Settings" dialog is closed
    When I press the "Settings" button
    Then the "Settings" dialog is open
    And the "Settings" dialog is in the top layer
    And the "Settings" button controls the "Settings" dialog
    When I press the "Close" button
    Then the "Settings" dialog is closed

  Scenario: A tooltip shown as a popover
    Given the "Popups" example
    Then the "Help" button is described by the "More about help" tooltip
    And the "More about help" tooltip is closed
    When I press the "Help" button
    Then the "More about help" tooltip is open
    And the "More about help" tooltip is in the top layer
    And the "Help" button is described by the "More about help" tooltip

  Scenario: A combobox and its listbox
    Given the "Popups" example
    Then the "Country" combobox controls the "Countries" listbox
    And the "Countries" listbox is closed
    When I press the "Show countries" button
    Then the "Countries" listbox is open

  Scenario: An absent popup is closed
    Given the "Popups" example
    Then the "Nowhere" dialog is closed
`

const contract = createMarkupContract('accordion')

const run = (page, target, feature = FEATURE) =>
  runScenarios(
    page,
    loadFeature(feature, 'popup.feature', [target]),
    createRunner(),
    contract,
  )

/** Only the scenario `scenario` fails, at `step`, with `message`. */
async function expectFailure(page, fault, scenario, step, message) {
  const failures = await run(page, withFault(popups, fault))
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain(scenario)
  expect(failures[0]).toContain(`at the step "${step}"`)
  expect(failures[0]).toContain(message)
}

const MENU = 'A menu in a portal'
const DIALOG = 'A modal dialog'
const TOOLTIP = 'A tooltip shown as a popover'
const COMBOBOX = 'A combobox and its listbox'

const CONTROLS_MENU = 'the "Actions" button controls the "Actions menu" menu'
const DESCRIBED =
  'the "Help" button is described by the "More about help" tooltip'

test('the working popup target passes the scenarios', async ({ page }) => {
  expect(await run(page, popups)).toEqual([])
})

test('a popup rendered in place is not in the top layer', async ({ page }) => {
  const inPlace = `@target:reference
Feature: In place

  Scenario: A listbox in place
    Given the "Popups" example
    When I press the "Show countries" button
    Then the "Countries" listbox is in the top layer
`
  const failures = await run(page, popups, inPlace)
  expect(failures).toHaveLength(1)
  expect(failures[0]).toContain(
    'expected the listbox named "Countries" to be in the top layer',
  )
})

// Planted: each broken relationship of the menu with its owner.
function missingControls() {
  document
    .querySelector('[aria-controls="actions-menu"]')
    .removeAttribute('aria-controls')
}

function wrongControls() {
  document
    .querySelector('[aria-controls="actions-menu"]')
    .setAttribute('aria-controls', 'no-such-menu')
}

function otherControls() {
  document
    .querySelector('[aria-controls="actions-menu"]')
    .setAttribute('aria-controls', 'country-list')
}

function duplicateId() {
  document.body.insertAdjacentHTML('beforeend', '<div id="actions-menu"></div>')
}

function wrongRole() {
  document.getElementById('actions-menu').setAttribute('role', 'listbox')
}

function wrongName() {
  document.getElementById('actions-menu').setAttribute('aria-label', 'Other')
}

function noOwner() {
  document.querySelector('[aria-controls="actions-menu"]').textContent = 'More'
}

function secondOwner() {
  document.body.insertAdjacentHTML(
    'beforeend',
    '<button type="button">Actions</button>',
  )
}

for (const [how, fault, message] of [
  ['with no aria-controls', missingControls, 'in aria-controls'],
  [
    'naming a missing id',
    wrongControls,
    'expected exactly one element with id "no-such-menu"',
  ],
  [
    'naming another element',
    otherControls,
    'to be the menu named "Actions menu"',
  ],
  ['with a duplicate id', duplicateId, 'found 2'],
  ['with another popup role', wrongRole, 'to be the menu named'],
  ['with another popup name', wrongName, 'to be the menu named'],
  [
    'with no owner of that name',
    noOwner,
    'expected exactly one button named "Actions", found 0',
  ],
  [
    'with two owners of that name',
    secondOwner,
    'expected exactly one button named "Actions", found 2',
  ],
]) {
  test(`a menu owner ${how} fails the controls step`, async ({ page }) => {
    await expectFailure(page, fault, MENU, CONTROLS_MENU, message)
  })
}

// Planted: a capturing listener stops every click on the "Actions" button.
function neverOpens() {
  document.addEventListener(
    'click',
    (event) => {
      if (event.target.getAttribute('aria-controls') === 'actions-menu') {
        event.stopImmediatePropagation()
      }
    },
    true,
  )
}

test('a menu that never opens fails the open step', async ({ page }) => {
  await expectFailure(
    page,
    neverOpens,
    MENU,
    'the "Actions menu" menu is open',
    'the menu named "Actions menu" is closed',
  )
})

// Planted: the menu takes another name as it opens.
function renamedOnOpen() {
  document.addEventListener('click', () => {
    document.getElementById('actions-menu').setAttribute('aria-label', 'Other')
  })
}

// Planted: the menu opens in the accessibility tree with no size.
function zeroSize() {
  const menu = document.getElementById('actions-menu')
  menu.replaceChildren()
  Object.assign(menu.style, { width: '0', height: '0', overflow: 'hidden' })
}

// Planted: opening the menu shows a second one with the same name.
function secondMenu() {
  document.addEventListener('click', () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div role="menu" aria-label="Actions menu"><div role="menuitem">Paste</div></div>',
    )
  })
}

for (const [how, fault, message] of [
  ['renamed as it opens', renamedOnOpen, 'found no menu named "Actions menu"'],
  [
    'with no size',
    zeroSize,
    'expected the menu named "Actions menu" to be open, but it is not visible',
  ],
  [
    'shown twice',
    secondMenu,
    'expected exactly one menu named "Actions menu", found 2',
  ],
]) {
  test(`a menu ${how} fails the open step`, async ({ page }) => {
    await expectFailure(
      page,
      fault,
      MENU,
      'the "Actions menu" menu is open',
      message,
    )
  })
}

// Planted: the menu opens hidden from the accessibility tree.
function ariaHidden() {
  document.getElementById('actions-menu').setAttribute('aria-hidden', 'true')
}

test('a menu hidden with aria-hidden fails the open step', async ({ page }) => {
  await expectFailure(
    page,
    ariaHidden,
    MENU,
    'the "Actions menu" menu is open',
    'it is hidden from the accessibility tree',
  )
})

// Planted: the style shows the menu although it has the hidden attribute.
function leftVisible() {
  document.getElementById('actions-menu').style.display = 'block'
}

test('a closed menu left visible fails the closed step', async ({ page }) => {
  await expectFailure(
    page,
    leftVisible,
    MENU,
    'the "Actions menu" menu is closed',
    'but it is visible',
  )
})

// Planted: the dialog opens without the top layer.
function notModal() {
  const dialog = document.querySelector('dialog')
  dialog.showModal = () => dialog.show()
}

test('a dialog opened outside the top layer fails', async ({ page }) => {
  await expectFailure(
    page,
    notModal,
    DIALOG,
    'the "Settings" dialog is in the top layer',
    'to be in the top layer',
  )
})

// Planted: the tooltip shows in place instead of as a popover.
function notPopover() {
  const tip = document.getElementById('help-tip')
  tip.togglePopover = () => tip.removeAttribute('popover')
}

test('a tooltip shown outside the top layer fails', async ({ page }) => {
  await expectFailure(
    page,
    notPopover,
    TOOLTIP,
    'the "More about help" tooltip is in the top layer',
    'to be in the top layer',
  )
})

// Planted: the owner's description leaves out the tooltip.
function notDescribed() {
  document
    .querySelector('[aria-describedby]')
    .setAttribute('aria-describedby', 'help-hint')
}

test('a tooltip missing from aria-describedby fails', async ({ page }) => {
  await expectFailure(
    page,
    notDescribed,
    TOOLTIP,
    DESCRIBED,
    'but it lists "help-hint"',
  )
})

// Planted: an earlier element shares the tooltip's id, so the description
// resolves to it instead of the tooltip.
function duplicateTooltipId() {
  document
    .querySelector('main')
    .insertAdjacentHTML('afterbegin', '<span id="help-tip">Stale</span>')
}

test('a tooltip whose id is duplicated fails', async ({ page }) => {
  await expectFailure(
    page,
    duplicateTooltipId,
    TOOLTIP,
    DESCRIBED,
    'expected exactly one element with id "help-tip"',
  )
})

// Planted: each way the description step can lose its one tooltip or its id.
function tooltipNoRole() {
  document.getElementById('help-tip').removeAttribute('role')
}

function tooltipRenamed() {
  document.getElementById('help-tip').textContent = 'Other'
}

function secondTooltip() {
  document
    .querySelector('main')
    .insertAdjacentHTML(
      'beforeend',
      '<div role="tooltip" hidden>More about help</div>',
    )
}

function tooltipNoId() {
  document.getElementById('help-tip').removeAttribute('id')
}

const ONE_TOOLTIP =
  'expected exactly one tooltip named "More about help" to describe the button named "Help"'

for (const [how, fault, message] of [
  ['that lost its role', tooltipNoRole, `${ONE_TOOLTIP}, found 0`],
  ['that was renamed', tooltipRenamed, `${ONE_TOOLTIP}, found 0`],
  ['whose name a second one shares', secondTooltip, `${ONE_TOOLTIP}, found 2`],
  [
    'with no id',
    tooltipNoId,
    'to list the id of the tooltip named "More about help" ("")',
  ],
]) {
  test(`a tooltip ${how} fails the description step`, async ({ page }) => {
    await expectFailure(page, fault, TOOLTIP, DESCRIBED, message)
  })
}

// Planted: the combobox names no popup.
function comboboxControlsNothing() {
  document.querySelector('input').removeAttribute('aria-controls')
}

test('a combobox with no aria-controls fails', async ({ page }) => {
  await expectFailure(
    page,
    comboboxControlsNothing,
    COMBOBOX,
    'the "Country" combobox controls the "Countries" listbox',
    'found 0',
  )
})
