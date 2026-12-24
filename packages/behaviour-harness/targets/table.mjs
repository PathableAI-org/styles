/**
 * The conformance targets of the sortable Table.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the sortable React Table: its sorting part. */
const reactTableClientModules = [
  'packages/react/src/components/Table/TableSortable.tsx',
]

/**
 * The behaviour modules of the sortable React Table: `Table`, which decides
 * whether it sorts, its `'use client'` part, and the shared internal helpers
 * it uses for its state and its generated attributes.
 */
const reactTableModules = [
  'packages/react/src/components/Table/Table.tsx',
  ...reactTableClientModules,
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/** The canonical sortable fixtures of `fixtures/table/`, by state name. */
const sortableStates = ['sortable', 'sortable-sorted']

/**
 * The example of a Table target: the conformance story of the fixture's
 * sortable table (`apps/storybook/conformance/table.stories.tsx`), loaded from
 * the built Storybook. `controlled` selects the story whose parent holds
 * `sort`. It takes no walk configuration.
 */
function tableStoryExample(state, controlled) {
  return async (page) => {
    const id = `conformance-table--${controlled ? 'controlled-' : ''}${state}`
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-table').waitFor()
  }
}

/** A Table target: the two sortable examples as stories of the built Storybook. */
function reactTableTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactTableModules,
    clientModules: reactTableClientModules,
    examples: Object.fromEntries(
      sortableStates.map((state) => [
        state,
        tableStoryExample(state, controlled),
      ]),
    ),
  })
}

/**
 * The `react-table` target: `@pathableai/react`'s sortable `Table` holding its
 * own state (`defaultSort`).
 */
export const reactTable = reactTableTarget('react-table', false)

/**
 * The `react-table-controlled` target: the same tables with their state held
 * in a parent (`sort` and `onSortChange`).
 */
export const reactTableControlled = reactTableTarget(
  'react-table-controlled',
  true,
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactTable, reactTableControlled]
