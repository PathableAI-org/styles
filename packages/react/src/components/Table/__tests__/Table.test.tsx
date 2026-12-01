import React from 'react'
import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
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
