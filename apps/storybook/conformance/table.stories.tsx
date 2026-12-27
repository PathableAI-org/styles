// The sortable Table's conformance stories: what the behaviour harness's
// `react-table` and `react-table-controlled` targets load
// (packages/behaviour-harness/README.md). They are hidden from the docs and
// the sidebar.
//
// Table's generated stories render the HTML fixtures, so these mount real
// `@pathableai/react` Tables, and `packages/react/src` holds no test-only
// branch. Each element repeats the JSX of the fixture it is named after
// (`fixtures/table/sortable.jsx` and `sortable-sorted.jsx`).
//
// A controlled table that falls back to its own state looks the same under a
// parent that stores what it reports, so no behaviour walk sees it;
// `packages/react/src/components/Table/__tests__/Table.test.tsx` ('follows
// sort, reports each press and does not change by itself') covers it.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { Table, type TableSort } from '@pathableai/react'

// One React root per story: mounting a story again unmounts its previous root.
const roots = new Map<string, Root>()

// Mounts the element with React and returns the element Storybook shows.
const mount = (key: string, element: React.ReactElement) => {
  roots.get(key)?.unmount()
  const container = document.createElement('div')
  const root = createRoot(container)
  roots.set(key, root)
  flushSync(() => root.render(element))
  return container
}

// The caption and header row every example shares.
const caption = <caption>Upcoming meetings by participant</caption>
const head = (
  <thead>
    <tr>
      <th scope="col">Participant</th>
      <th scope="col">Next meeting</th>
      <th scope="col">Status</th>
    </tr>
  </thead>
)

// The rows in the order each example gives them.
const unsortedBody = (
  <tbody>
    <tr>
      <th scope="row">Maria Alvarez</th>
      <td data-sort-value="2026-03-21T09:15">Mar 21, 9:15 am</td>
      <td>Intake complete</td>
    </tr>
    <tr>
      <th scope="row">James Okafor</th>
      <td data-sort-value="2026-03-18T10:00">Mar 18, 10:00 am</td>
      <td>Plan in review</td>
    </tr>
    <tr>
      <th scope="row">Linh Tran</th>
      <td data-sort-value="2026-04-02T11:00">Apr 2, 11:00 am</td>
      <td>Benefits pending</td>
    </tr>
    <tr>
      <th scope="row">Samuel Reyes</th>
      <td data-sort-value="2026-03-19T13:30">Mar 19, 1:30 pm</td>
      <td>Job placed</td>
    </tr>
  </tbody>
)

const sortedBody = (
  <tbody>
    <tr>
      <th scope="row">James Okafor</th>
      <td data-sort-value="2026-03-18T10:00">Mar 18, 10:00 am</td>
      <td>Plan in review</td>
    </tr>
    <tr>
      <th scope="row">Linh Tran</th>
      <td data-sort-value="2026-04-02T11:00">Apr 2, 11:00 am</td>
      <td>Benefits pending</td>
    </tr>
    <tr>
      <th scope="row">Maria Alvarez</th>
      <td data-sort-value="2026-03-21T09:15">Mar 21, 9:15 am</td>
      <td>Intake complete</td>
    </tr>
    <tr>
      <th scope="row">Samuel Reyes</th>
      <td data-sort-value="2026-03-19T13:30">Mar 19, 1:30 pm</td>
      <td>Job placed</td>
    </tr>
  </tbody>
)

const ascending: TableSort = { column: 0, direction: 'ascending' }

// A table whose sort a parent holds, through `sort` and `onSortChange`.
function Controlled({
  initial,
  children,
}: {
  initial: TableSort | null
  children: React.ReactNode
}) {
  const [sort, setSort] = useState(initial)
  return (
    <Table
      scrollable
      sortableColumns={[0, 1]}
      sort={sort}
      onSortChange={setSort}
    >
      {children}
    </Table>
  )
}

export default {
  title: 'Conformance/table',
  tags: ['!autodocs', '!dev'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (story: () => Node) => {
      // A `<main>`, so a story page holding one table has a landmark.
      const gutter = document.createElement('main')
      gutter.style.padding = '1.25rem'
      gutter.append(story())
      return gutter
    },
  ],
}

export const Sortable = {
  name: 'sortable',
  render: () =>
    mount(
      'sortable',
      <Table scrollable sortableColumns={[0, 1]}>
        {caption}
        {head}
        {unsortedBody}
      </Table>,
    ),
}
export const SortableSorted = {
  name: 'sortable-sorted',
  render: () =>
    mount(
      'sortable-sorted',
      <Table scrollable sortableColumns={[0, 1]} defaultSort={ascending}>
        {caption}
        {head}
        {sortedBody}
      </Table>,
    ),
}

export const ControlledSortable = {
  name: 'controlled sortable',
  render: () =>
    mount(
      'controlled-sortable',
      <Controlled initial={null}>
        {caption}
        {head}
        {unsortedBody}
      </Controlled>,
    ),
}
export const ControlledSortableSorted = {
  name: 'controlled sortable-sorted',
  render: () =>
    mount(
      'controlled-sortable-sorted',
      <Controlled initial={ascending}>
        {caption}
        {head}
        {sortedBody}
      </Controlled>,
    ),
}
