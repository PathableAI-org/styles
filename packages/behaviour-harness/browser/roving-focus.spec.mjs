import { expect, test } from '@playwright/test'
import { loadFeature } from '../feature.mjs'
import { createMarkupContract } from '../markup-contract.mjs'
import { createRunner } from '../runner.mjs'
import { runScenarios } from '../run.mjs'
import { defineTarget } from '../target.mjs'
import { renderReferenceAccordion } from '../reference/accordion.mjs'
import { withFault } from './plant-fault.mjs'

// A test-owned target: a three by three grid of buttons with a roving tab
// stop, before the reference accordion and outside its root.

/** Puts the grid before the accordion and runs the grid's behaviour. */
function gridBefore() {
  const size = 3
  const grid = document.createElement('div')
  grid.setAttribute('role', 'grid')
  grid.setAttribute('aria-label', 'Dates')
  const buttons = []
  for (let rowIndex = 0; rowIndex < size; rowIndex += 1) {
    const row = document.createElement('div')
    row.setAttribute('role', 'row')
    for (let column = 0; column < size; column += 1) {
      const cell = document.createElement('div')
      cell.setAttribute('role', 'gridcell')
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = String(buttons.length + 1)
      button.tabIndex = buttons.length === 0 ? 0 : -1
      buttons.push(button)
      cell.append(button)
      row.append(cell)
    }
    grid.append(row)
  }
  document.querySelector('main').prepend(grid)
  grid.addEventListener('keydown', (event) => {
    const from = buttons.indexOf(event.target)
    if (from < 0) return
    const column = from % size
    const moves = {
      ArrowUp: from >= size ? from - size : from,
      ArrowDown: from + size < buttons.length ? from + size : from,
      ArrowLeft: column > 0 ? from - 1 : from,
      ArrowRight: column < size - 1 ? from + 1 : from,
      Home: from - column,
      End: from - column + size - 1,
    }
    if (!(event.key in moves)) return
    event.preventDefault()
    const to = buttons[moves[event.key]]
    for (const button of buttons) button.tabIndex = button === to ? 0 : -1
    to.focus()
  })
}

const dates = defineTarget({
  name: 'reference',
  examples: {
    Dates: async (page) => {
      await renderReferenceAccordion(page, { panels: 2, multiple: false })
      await page.evaluate(gridBefore)
    },
  },
})

// Planted: a capturing listener stops every arrow key before the grid sees it.
function arrowsIgnored() {
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key.startsWith('Arrow')) event.stopImmediatePropagation()
    },
    true,
  )
}

// Planted: the tab stop is put back on "1", so it does not follow focus.
function tabStopStays() {
  const grid = document.querySelector('[role="grid"]')
  const buttons = [...grid.querySelectorAll('button')]
  new MutationObserver(() => {
    for (const [index, button] of buttons.entries()) {
      const tabIndex = index === 0 ? 0 : -1
      if (button.tabIndex !== tabIndex) button.tabIndex = tabIndex
    }
  }).observe(grid, { subtree: true, attributeFilter: ['tabindex'] })
}

// Planted: every button of the grid is, and stays, a tab stop.
function everyButtonTabbable() {
  const grid = document.querySelector('[role="grid"]')
  const restore = () => {
    for (const button of grid.querySelectorAll('button')) {
      if (button.tabIndex !== 0) button.tabIndex = 0
    }
  }
  restore()
  new MutationObserver(restore).observe(grid, {
    subtree: true,
    attributeFilter: ['tabindex'],
  })
}

const FEATURE = `@target:reference
Feature: Roving focus and arrow-key grids

  Scenario: ArrowRight moves to the next cell
    Given the "Dates" example
    When I press ArrowRight on the "1" button
    Then focus is on the "2" button
    And focus is inside the "Dates" grid
    And the "Dates" grid has one tab stop
    And the tab stop of the "Dates" grid is the "2" button

  Scenario: ArrowDown moves to the cell below
    Given the "Dates" example
    When I press ArrowDown on the "1" button
    Then focus is on the "4" button
    And the "Dates" grid has one tab stop
    And the tab stop of the "Dates" grid is the "4" button

  Scenario: ArrowLeft at the edge stays
    Given the "Dates" example
    When I press ArrowLeft on the "1" button
    Then focus is on the "1" button
    And the "Dates" grid has one tab stop
    And the tab stop of the "Dates" grid is the "1" button

  Scenario: ArrowUp moves to the cell above
    Given the "Dates" example
    When I press ArrowDown on the "1" button
    Then focus is on the "4" button
    When I press ArrowUp
    Then focus is on the "1" button
    And the "Dates" grid has one tab stop
    And the tab stop of the "Dates" grid is the "1" button

  Scenario: Home moves to the first cell of the row
    Given the "Dates" example
    When I press ArrowDown on the "1" button
    And I press ArrowRight
    Then focus is on the "5" button
    When I press Home
    Then focus is on the "4" button
    And the "Dates" grid has one tab stop
    And the tab stop of the "Dates" grid is the "4" button

  Scenario: End moves to the last cell of the row
    Given the "Dates" example
    When I press End on the "1" button
    Then focus is on the "3" button
    And the "Dates" grid has one tab stop
    And the tab stop of the "Dates" grid is the "3" button

  Scenario: Shift+Tab returns to the tab stop
    Given the "Dates" example
    When I press ArrowRight on the "1" button
    And I press Tab
    Then focus is on the "Section 1" button
    And the "Dates" grid has one tab stop
    And the tab stop of the "Dates" grid is the "2" button
    When I press Shift+Tab
    Then focus is on the "2" button
`

const contract = createMarkupContract('accordion')

const run = (page, target) =>
  runScenarios(
    page,
    loadFeature(FEATURE, 'roving-focus.feature', [target]),
    createRunner(),
    contract,
  )

/** Each scenario that fails, with the text its failure must hold. */
function expectFailures(failures, expected) {
  expect(failures).toHaveLength(expected.length)
  for (const [index, [scenario, ...texts]] of expected.entries()) {
    for (const text of [scenario, ...texts]) {
      expect(failures[index]).toContain(text)
    }
  }
}

test('the working grid target passes the roving focus scenarios', async ({
  page,
}) => {
  expect(await run(page, dates)).toEqual([])
})

test('a grid that ignores the arrow keys fails each scenario that moves with one', async ({
  page,
}) => {
  // "ArrowLeft at the edge stays" and "End" press no arrow key that moves.
  expectFailures(await run(page, withFault(dates, arrowsIgnored)), [
    [
      'ArrowRight moves to the next cell',
      'expected focus on the button named "2"',
    ],
    [
      'ArrowDown moves to the cell below',
      'expected focus on the button named "4"',
    ],
    [
      'ArrowUp moves to the cell above',
      'expected focus on the button named "4"',
    ],
    [
      'Home moves to the first cell of the row',
      'expected focus on the button named "5"',
    ],
    [
      'Shift+Tab returns to the tab stop',
      'the tab stop of the "Dates" grid is the "2" button',
      'to be the button named "2", but it is <button>1',
    ],
  ])
})

test('a grid whose tab stop does not follow focus fails after each move', async ({
  page,
}) => {
  const stays = (name) =>
    `expected the tab stop of the grid named "Dates" to be the button named "${name}", but it is <button>1`
  // "ArrowLeft at the edge stays" moves nowhere, and "ArrowUp" ends on "1"
  // and asserts no tab stop before it.
  expectFailures(await run(page, withFault(dates, tabStopStays)), [
    ['ArrowRight moves to the next cell', stays('2')],
    ['ArrowDown moves to the cell below', stays('4')],
    ['Home moves to the first cell of the row', stays('4')],
    ['End moves to the last cell of the row', stays('3')],
    ['Shift+Tab returns to the tab stop', stays('2')],
  ])
})

test('a grid whose buttons are all tab stops fails has one tab stop', async ({
  page,
}) => {
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button>${n}`).join(', ')
  const nine = `expected one tab stop in the grid named "Dates", found 9: ${all}`
  expectFailures(await run(page, withFault(dates, everyButtonTabbable)), [
    ['ArrowRight moves to the next cell', nine],
    ['ArrowDown moves to the cell below', nine],
    ['ArrowLeft at the edge stays', nine],
    ['ArrowUp moves to the cell above', nine],
    ['Home moves to the first cell of the row', nine],
    ['End moves to the last cell of the row', nine],
    // Tab goes to the next button of the grid, not out of it.
    [
      'Shift+Tab returns to the tab stop',
      'expected focus on the button named "Section 1"',
    ],
  ])
})

test('a grid that does not exist fails both tab stop steps and is named', async ({
  page,
}) => {
  await page.setContent('<button>Alone</button>')
  for (const step of [
    'the "Dates" grid has one tab stop',
    'the tab stop of the "Dates" grid is the "Alone" button',
  ]) {
    await expect(createRunner().run({ page }, step)).rejects.toThrow(
      /expected exactly one grid named "Dates", found 0/u,
    )
  }
})

test('a group counts only its rendered, enabled and focusable descendants', async ({
  page,
}) => {
  await page.setContent(`
    <button>Outside</button>
    <div role="group" aria-label="Tools" tabindex="0">
      <button>Bold</button>
      <button tabindex="-1">Italic</button>
      <button disabled>Underline</button>
      <button hidden>Strike</button>
      <button style="visibility: hidden">Code</button>
      <div inert><button>Link</button></div>
      <a>Plain</a>
    </div>`)
  const world = { page }
  const runner = createRunner()
  await runner.run(world, 'the "Tools" group has one tab stop')
  await runner.run(
    world,
    'the tab stop of the "Tools" group is the "Bold" button',
  )
  await expect(
    runner.run(
      world,
      'the tab stop of the "Tools" group is the "Italic" button',
    ),
  ).rejects.toThrow(/to be the button named "Italic", but it is <button>Bold/u)
  await page.getByRole('button', { name: 'Italic' }).focus()
  await runner.run(world, 'focus is inside the "Tools" group')
})

test('a group with no tab stop or two group names fails', async ({ page }) => {
  await page.setContent(`
    <div role="group" aria-label="Empty"><button tabindex="-1">A</button></div>
    <div role="group" aria-label="Twice"><button>B</button></div>
    <div role="group" aria-label="Twice"><button>C</button></div>`)
  const runner = createRunner()
  await expect(
    runner.run({ page }, 'the "Empty" group has one tab stop'),
  ).rejects.toThrow(
    /expected one tab stop in the group named "Empty", found 0/u,
  )
  await expect(
    runner.run({ page }, 'the "Twice" group has one tab stop'),
  ).rejects.toThrow(/expected exactly one group named "Twice", found 2/u)
})
