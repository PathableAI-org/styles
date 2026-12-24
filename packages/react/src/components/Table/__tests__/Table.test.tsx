import React from 'react'
import { afterEach, describe, it, expect, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { Table } from '../Table'

function setup(props: React.ComponentProps<typeof Table> = {}) {
  const { container } = render(
    <Table {...props}>
      <caption>Meetings</caption>
      <tbody>
        <tr>
          <td>Cell</td>
        </tr>
      </tbody>
    </Table>,
  )
  return container
}

describe('Table', () => {
  it('renders a bare table with children and no container', () => {
    const container = setup()
    const table = container.firstElementChild
    expect(table?.tagName).toBe('TABLE')
    expect(table?.className).toBe('pathable-table')
    expect(table?.querySelector('caption')?.textContent).toBe('Meetings')
    expect(container.querySelector('div')).toBeNull()
  })

  it.each([
    [{ border: 'borderless' }, 'pathable-table--borderless'],
    [{ density: 'compact' }, 'pathable-table--compact'],
    [{ rows: 'striped' }, 'pathable-table--striped'],
    [{ layout: 'stacked' }, 'pathable-table--stacked'],
    [{ layout: 'stacked-header' }, 'pathable-table--stacked-header'],
    [{ header: 'sticky-header' }, 'pathable-table--sticky-header'],
  ] as const)('renders %j as %s', (props, modifier) => {
    const table = setup(props).querySelector('table')
    expect(table?.className).toBe(`pathable-table ${modifier}`)
  })

  it('adds no modifier for the default values', () => {
    const table = setup({
      border: 'default',
      density: 'default',
      rows: 'default',
      layout: 'default',
      header: 'default',
    }).querySelector('table')
    expect(table?.className).toBe('pathable-table')
  })

  it('combines modifiers in axis order with className last', () => {
    const table = setup({
      header: 'sticky-header',
      rows: 'striped',
      density: 'compact',
      className: 'mine',
    }).querySelector('table')
    expect(table?.className).toBe(
      'pathable-table pathable-table--compact pathable-table--striped pathable-table--sticky-header mine',
    )
  })

  it('wraps the table in a focusable container when scrollable', () => {
    const container = setup({ scrollable: true, className: 'mine', id: 't' })
    const wrapper = container.firstElementChild
    expect(wrapper?.tagName).toBe('DIV')
    expect(wrapper?.className).toBe('pathable-table-container--scrollable')
    expect(wrapper?.getAttribute('tabindex')).toBe('0')
    expect(wrapper?.children).toHaveLength(1)
    const table = wrapper?.firstElementChild
    expect(table?.tagName).toBe('TABLE')
    expect(table?.id).toBe('t')
    expect(table?.className).toBe('pathable-table mine')
  })

  it('forwards the ref and native attributes to the table', () => {
    const ref = React.createRef<HTMLTableElement>()
    render(<Table ref={ref} aria-label="Data" data-x="1" />)
    expect(ref.current?.tagName).toBe('TABLE')
    expect(ref.current?.getAttribute('aria-label')).toBe('Data')
    expect(ref.current?.getAttribute('data-x')).toBe('1')
  })
})

const head = (
  <thead>
    <tr>
      <th scope="col">Name</th>
      <th scope="col">Visits</th>
      <th scope="col">Status</th>
    </tr>
  </thead>
)

const body = (
  <tbody>
    <tr>
      <th scope="row">Cy</th>
      <td>10</td>
      <td>one</td>
    </tr>
    <tr>
      <th scope="row">Al</th>
      <td>9</td>
      <td>two</td>
    </tr>
    <tr>
      <th scope="row">Bo</th>
      <td>10</td>
      <td>three</td>
    </tr>
  </tbody>
)

const names = (container: HTMLElement) =>
  [...container.querySelectorAll('tbody th')].map((cell) => cell.textContent)

const sortStates = (container: HTMLElement) =>
  [...container.querySelectorAll('thead th')].map((cell) =>
    cell.getAttribute('aria-sort'),
  )

const press = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }))

describe('Table sortable columns', () => {
  afterEach(cleanup)

  it('sorts ascending on a press and reverses on the next', () => {
    const { container } = render(
      <Table sortableColumns={[0, 1]}>
        {head}
        {body}
      </Table>,
    )
    expect(names(container)).toEqual(['Cy', 'Al', 'Bo'])
    expect(screen.getAllByRole('button')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Name' }).className).toBe(
      'pathable-table__header-button',
    )

    press('Name')
    expect(names(container)).toEqual(['Al', 'Bo', 'Cy'])
    expect(sortStates(container)).toEqual(['ascending', null, null])

    press('Name')
    expect(names(container)).toEqual(['Cy', 'Bo', 'Al'])
    expect(sortStates(container)).toEqual(['descending', null, null])
  })

  it('sorts ascending again on a press on a descending column', () => {
    const { container } = render(
      <Table
        sortableColumns={[0]}
        defaultSort={{ column: 0, direction: 'descending' }}
      >
        {head}
        {body}
      </Table>,
    )
    press('Name')
    expect(sortStates(container)).toEqual(['ascending', null, null])
    expect(names(container)).toEqual(['Al', 'Bo', 'Cy'])
  })

  it('ignores a defaultSort on a column that does not sort', () => {
    const { container } = render(
      <Table
        sortableColumns={[0]}
        defaultSort={{ column: 1, direction: 'ascending' }}
      >
        {head}
        {body}
      </Table>,
    )
    expect(names(container)).toEqual(['Cy', 'Al', 'Bo'])
    expect(sortStates(container)).toEqual([null, null, null])
  })

  it('moves the sort to another column, keeping equal values in order', () => {
    const { container } = render(
      <Table sortableColumns={[0, 1]} defaultSort={null}>
        {head}
        {body}
      </Table>,
    )
    press('Name')
    press('Visits')
    expect(sortStates(container)).toEqual([null, 'ascending', null])
    // 9 before 10, and the two tens in the order the application gave.
    expect(names(container)).toEqual(['Al', 'Cy', 'Bo'])

    press('Visits')
    expect(names(container)).toEqual(['Cy', 'Bo', 'Al'])
  })

  it('sorts by data-sort-value rather than the text', () => {
    const { container } = render(
      <Table sortableColumns={[1]}>
        {head}
        <tbody>
          <tr>
            <th scope="row">Cy</th>
            <td data-sort-value="2026-03-21">Mar 21</td>
          </tr>
          <tr>
            <th scope="row">Al</th>
            <td data-sort-value="2026-04-02">Apr 2</td>
          </tr>
        </tbody>
      </Table>,
    )
    press('Visits')
    expect(names(container)).toEqual(['Cy', 'Al'])
  })

  it('leaves a body with other than tr children as it is', () => {
    const Row = () => (
      <tr>
        <th scope="row">Aa</th>
      </tr>
    )
    const { container } = render(
      <Table sortableColumns={[0]}>
        {head}
        <tbody>
          <tr>
            <th scope="row">Zed</th>
          </tr>
          <Row />
        </tbody>
      </Table>,
    )
    press('Name')
    expect(names(container)).toEqual(['Zed', 'Aa'])
  })

  it('logs a development error for a body it leaves unsorted', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const Row = () => (
        <tr>
          <th scope="row">Aa</th>
        </tr>
      )
      render(
        <Table sortableColumns={[0]}>
          {head}
          <tbody>
            <Row />
          </tbody>
        </Table>,
      )
      expect(consoleError).not.toHaveBeenCalled()
      press('Name')
      expect(consoleError).toHaveBeenCalledWith(
        expect.stringMatching(/^Table: a <tbody> was left unsorted/),
      )
    } finally {
      consoleError.mockRestore()
    }
  })

  it('logs the unsorted-body error once across re-renders', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const Row = () => (
        <tr>
          <th scope="row">Aa</th>
        </tr>
      )
      const table = (sorted: boolean) => (
        <Table
          sortableColumns={[0]}
          sort={sorted ? { column: 0, direction: 'ascending' } : null}
        >
          {head}
          <tbody>
            <Row />
          </tbody>
        </Table>
      )
      const { rerender } = render(table(true))
      rerender(table(true))
      rerender(table(false))
      rerender(table(true))
      expect(consoleError).toHaveBeenCalledTimes(1)
    } finally {
      consoleError.mockRestore()
    }
  })

  it('follows sort, reports each press and does not change by itself', () => {
    const onSortChange = vi.fn()
    const table = (column: number | null) => (
      <Table
        sortableColumns={[0, 1]}
        sort={column === null ? null : { column, direction: 'ascending' }}
        onSortChange={onSortChange}
      >
        {head}
        {body}
      </Table>
    )
    const { container, rerender } = render(table(null))
    press('Name')
    expect(onSortChange).toHaveBeenLastCalledWith({
      column: 0,
      direction: 'ascending',
    })
    expect(names(container)).toEqual(['Cy', 'Al', 'Bo'])
    expect(sortStates(container)).toEqual([null, null, null])

    rerender(table(0))
    expect(names(container)).toEqual(['Al', 'Bo', 'Cy'])
    press('Name')
    expect(onSortChange).toHaveBeenLastCalledWith({
      column: 0,
      direction: 'descending',
    })

    rerender(table(null))
    expect(names(container)).toEqual(['Cy', 'Al', 'Bo'])
  })

  it('renders on the server as the plain table with aria-sort on the sorted header', () => {
    const plain = renderToString(
      <Table>
        {head}
        {body}
      </Table>,
    )
    const sortable = renderToString(
      <Table
        sortableColumns={[0, 1]}
        defaultSort={{ column: 0, direction: 'ascending' }}
      >
        {head}
        {body}
      </Table>,
    )
    expect(sortable).not.toContain('<button')
    expect(sortable.match(/aria-sort/g)).toHaveLength(1)
    expect(sortable).toContain('aria-sort="ascending"')
    expect(sortable.replace(' aria-sort="ascending"', '')).toBe(plain)
  })

  it('drops aria-sort from the attributes of a sortable table', () => {
    const untyped = { 'aria-sort': 'ascending' } as object
    const { container } = render(<Table {...untyped} sortableColumns={[0]} />)
    expect(container.querySelector('table')?.hasAttribute('aria-sort')).toBe(
      false,
    )
  })

  it('renders a static table with no sort buttons', () => {
    render(
      <Table>
        {head}
        {body}
      </Table>,
    )
    expect(screen.queryByRole('button')).toBeNull()
  })
})
