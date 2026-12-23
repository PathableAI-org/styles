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

// A test-owned target: a table with two sortable columns before the reference
// accordion and outside its root. No column starts sorted. Its example takes
// no configuration.

/** Puts the table before the accordion and runs its sorting behaviour. */
function tableBefore() {
  const table = document.createElement('table')
  table.innerHTML = `
    <thead>
      <tr>
        <th scope="col"><button type="button">Name</button></th>
        <th scope="col"><button type="button">Age</button></th>
      </tr>
    </thead>
    <tbody>
      <tr><td>Cara</td><td>30</td></tr>
      <tr><td>Ana</td><td>41</td></tr>
      <tr><td>Ben</td><td>25</td></tr>
    </tbody>`
  const headers = [...table.tHead.rows[0].cells]
  for (const header of headers) {
    header.querySelector('button').addEventListener('click', () => {
      const next =
        header.getAttribute('aria-sort') === 'ascending'
          ? 'descending'
          : 'ascending'
      for (const other of headers) other.removeAttribute('aria-sort')
      header.setAttribute('aria-sort', next)
      const text = (row) => row.cells[header.cellIndex].textContent
      const direction = next === 'ascending' ? 1 : -1
      table.tBodies[0].append(
        ...[...table.tBodies[0].rows].sort(
          (a, b) => direction * text(a).localeCompare(text(b)),
        ),
      )
    })
  }
  document.querySelector('main').prepend(table)
}

async function renderTable(page) {
  await renderReferenceAccordion(page, { panels: 1, multiple: false })
  await page.evaluate(tableBefore)
}

const sortable = defineTarget({
  name: 'reference',
  examples: { Table: renderTable },
})

// Planted: after each press, the rows go back to the order they started in.
function rowsStay() {
  const body = document.querySelector('tbody')
  const rows = [...body.rows]
  document.addEventListener('click', () => body.append(...rows))
}

// Planted: after each press, no column header says it is sorted.
function sortStateMissing() {
  document.addEventListener('click', () => {
    for (const header of document.querySelectorAll('thead th')) {
      header.removeAttribute('aria-sort')
    }
  })
}

// Planted: a column that was sorted keeps its sort state when another is.
function sortStateKept() {
  let before = []
  document.addEventListener(
    'click',
    () => {
      before = [...document.querySelectorAll('thead th[aria-sort]')].map(
        (header) => [header, header.getAttribute('aria-sort')],
      )
    },
    true,
  )
  document.addEventListener('click', (event) => {
    for (const [header, value] of before) {
      if (!header.contains(event.target)) {
        header.setAttribute('aria-sort', value)
      }
    }
  })
}

// Planted: after a press, the sorted header takes a value that is valid ARIA
// but none of the three a column may have.
function otherSortState() {
  document.addEventListener('click', (event) => {
    event.target.closest('thead th')?.setAttribute('aria-sort', 'other')
  })
}

// Planted: a body cell that spans both columns.
function spanningCell() {
  document
    .querySelector('tbody')
    .insertAdjacentHTML('beforeend', '<tr><td colspan="2">Total</td></tr>')
}

const FEATURE = `@target:reference
Feature: Sortable table columns

  Scenario: No column starts sorted
    Given the "Table" example
    Then the "Name" column is not sorted
    And the "Age" column is not sorted
    And the cells of the "Name" column read "Cara, Ana, Ben"

  Scenario: A press sorts a column ascending
    Given the "Table" example
    When I press the "Name" button
    Then the "Name" column is sorted ascending
    And the "Age" column is not sorted
    And the cells of the "Name" column read "Ana, Ben, Cara"
    And the cells of the "Age" column read "41, 25, 30"

  Scenario: A second press sorts it descending
    Given the "Table" example
    When I press the "Name" button
    And I press the "Name" button
    Then the "Name" column is sorted descending
    And the cells of the "Name" column read "Cara, Ben, Ana"

  Scenario: Sorting another column clears the first
    Given the "Table" example
    When I press the "Name" button
    And I press the "Age" button
    Then the "Age" column is sorted ascending
    And the "Name" column is not sorted
    And the cells of the "Age" column read "25, 30, 41"

  @invariant
  Scenario: One column is sorted at a time
    Then at most one column of each table is sorted

  @invariant
  Scenario: A column header's sort state is one a column may have
    Then every column header's sort state is ascending, descending or none
`

const contract = createMarkupContract('accordion')

const load = (target) =>
  loadFeature(FEATURE, 'sortable-table.feature', [target])

const run = (page, target) =>
  runScenarios(page, load(target), createRunner(), contract)

const walk = (page, target) =>
  walkFeature(
    page,
    load(target),
    { ...walkBounds(), length: 2, runs: 0 },
    { runner: createRunner(), axe: createAxeChecker(), contract },
  )

/** Each failure holds its scenario's name and the failing assertion's text. */
function expectFailures(failures, expected) {
  expect(failures).toHaveLength(expected.length)
  for (const [index, texts] of expected.entries()) {
    for (const text of texts) expect(failures[index]).toContain(text)
  }
}

test('the working sortable table passes the scenarios and the walk', async ({
  page,
}) => {
  expect(await run(page, sortable)).toEqual([])
  expect(await walk(page, sortable)).toEqual([])
})

test('rows that do not reorder fail each scenario that sorts', async ({
  page,
}) => {
  const failures = await run(page, withFault(sortable, rowsStay))
  const cells = (column, expected) =>
    `expected the cells of the "${column}" column to read "${expected}", but they read`
  expectFailures(failures, [
    ['A press sorts a column ascending', cells('Name', 'Ana, Ben, Cara')],
    ['A second press sorts it descending', cells('Name', 'Cara, Ben, Ana')],
    ['Sorting another column clears the first', cells('Age', '25, 30, 41')],
  ])
})

test('a sort state that is not set fails each scenario that sorts', async ({
  page,
}) => {
  const failures = await run(page, withFault(sortable, sortStateMissing))
  const state = (column, value) =>
    `expected the header of the "${column}" column to have aria-sort="${value}"`
  expectFailures(failures, [
    ['A press sorts a column ascending', state('Name', 'ascending')],
    ['A second press sorts it descending', state('Name', 'descending')],
    ['Sorting another column clears the first', state('Age', 'ascending')],
  ])
})

test('a spanning cell fails each scenario that reads a column', async ({
  page,
}) => {
  const failures = await run(page, withFault(sortable, spanningCell))
  const spans = (column) =>
    `cannot read the cells of the "${column}" column: its table has a cell with colspan or rowspan greater than 1`
  expectFailures(failures, [
    ['No column starts sorted', spans('Name')],
    ['A press sorts a column ascending', spans('Name')],
    ['A second press sorts it descending', spans('Name')],
    ['Sorting another column clears the first', spans('Age')],
  ])
})

test('two columns sorted at once fail the scenario and the walk', async ({
  page,
}) => {
  const faulty = withFault(sortable, sortStateKept)
  expectFailures(await run(page, faulty), [
    [
      'Sorting another column clears the first',
      'expected the header of the "Name" column to have no aria-sort or aria-sort="none"',
    ],
  ])
  expectFailures(await walk(page, faulty), [
    [
      'shortest failing sequence (2 step(s)):\n  1. I press the "Name" button\n  2. I press the "Age" button',
      'at the step "at most one column of each table is sorted"',
      'but "Name", "Age" are sorted',
    ],
  ])
})

test('a sort state outside the three fails the walk at its first press', async ({
  page,
}) => {
  expectFailures(await walk(page, withFault(sortable, otherSortState)), [
    [
      'shortest failing sequence (1 step(s)):\n  1. I press the "Name" button',
      'the header of the "Name" column has aria-sort="other"',
    ],
  ])
})
