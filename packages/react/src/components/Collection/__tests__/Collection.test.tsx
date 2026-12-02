import { afterEach, describe, it, expect } from 'vitest'
import { cleanup, render, within } from '@testing-library/react'
import { Collection } from '../Collection'
import type { CollectionProps } from '../Collection'

const base = {
  'aria-label': 'Guides',
  headingLevel: 3,
  items: [{ heading: 'One' }],
} satisfies CollectionProps

describe('Collection', () => {
  afterEach(cleanup)

  it('renders a named list with no condensed class by default', () => {
    const { getByRole } = render(<Collection {...base} />)
    const list = getByRole('list', { name: 'Guides' })
    expect(list.className).toBe('pathable-collection')
  })

  it('adds the condensed class from density', () => {
    const { getByRole } = render(<Collection {...base} density="condensed" />)
    expect(getByRole('list', { name: 'Guides' }).className).toBe(
      'pathable-collection pathable-collection--condensed',
    )
  })

  it('always renders role list, even when a role is passed', () => {
    const props = { ...base, role: 'presentation' } as CollectionProps
    const { getByRole } = render(<Collection {...props} />)
    expect(getByRole('list', { name: 'Guides' }).getAttribute('role')).toBe(
      'list',
    )
  })

  it('never passes dangerouslySetInnerHTML to the markup', () => {
    const props = {
      ...base,
      dangerouslySetInnerHTML: { __html: '<b>x</b>' },
    } as unknown as CollectionProps
    const { getByRole, container } = render(<Collection {...props} />)
    expect(getByRole('heading', { level: 3 }).textContent).toBe('One')
    expect(container.querySelector('b')).toBeNull()
  })

  it('merges className last', () => {
    const { getByRole } = render(<Collection {...base} className="mt-4" />)
    expect(getByRole('list', { name: 'Guides' }).className).toBe(
      'pathable-collection mt-4',
    )
  })

  it('renders every heading at the given level', () => {
    const { getAllByRole } = render(
      <Collection
        {...base}
        headingLevel={4}
        items={[{ heading: 'A' }, { heading: 'B' }]}
      />,
    )
    const headings = getAllByRole('heading', { level: 4 })
    expect(headings).toHaveLength(2)
    expect(headings[0].className).toBe('pathable-collection__heading')
  })

  it('omits the description when absent or empty', () => {
    const { container } = render(
      <Collection
        {...base}
        items={[
          { heading: 'A' },
          { heading: 'B', description: null },
          { heading: 'C', description: '' },
          { heading: 'D', description: 'Text' },
        ]}
      />,
    )
    const found = container.querySelectorAll(
      '.pathable-collection__description',
    )
    expect(found).toHaveLength(1)
    expect(found[0].tagName).toBe('P')
  })

  it('renders a labelled meta list and adds pathable-tag for a tag', () => {
    const { getByRole } = render(
      <Collection
        {...base}
        items={[
          {
            heading: 'A',
            meta: [
              {
                label: 'Topics',
                items: [{ content: 'New', tag: true }, { content: 'Plain' }],
              },
            ],
          },
        ]}
      />,
    )
    const list = getByRole('list', { name: 'Topics' })
    const tag = within(list).getByText('New')
    const plain = within(list).getByText('Plain')
    expect(tag.className).toBe('pathable-collection__meta-item pathable-tag')
    expect(plain.className).toBe('pathable-collection__meta-item')
  })

  it('renders the date markup', () => {
    const { container, getByText } = render(
      <Collection
        {...base}
        items={[
          {
            heading: 'A',
            date: { dateTime: '2026-12-02', month: 'Dec', day: '2' },
          },
        ]}
      />,
    )
    const block = container.querySelector('.pathable-collection__calendar-date')
    expect(block?.tagName).toBe('DIV')
    expect(block?.querySelector('time')?.getAttribute('datetime')).toBe(
      '2026-12-02',
    )
    expect(getByText('Dec').className).toBe(
      'pathable-collection__calendar-date-month',
    )
    expect(getByText('2').className).toBe(
      'pathable-collection__calendar-date-day',
    )
  })

  it('renders the thumbnail first and strips height', () => {
    const thumbnail = { src: '/a.jpg', alt: 'A trainer', height: 40 } as never
    const { getByRole, container } = render(
      <Collection {...base} items={[{ heading: 'A', thumbnail }]} />,
    )
    const img = getByRole('img', { name: 'A trainer' })
    expect(container.querySelector('li')?.firstElementChild).toBe(img)
    expect(img.className).toBe('pathable-collection__img')
    expect(img.hasAttribute('height')).toBe(false)
  })

  it('applies per-part classes after the component classes', () => {
    const { container } = render(
      <Collection
        {...base}
        items={[{ heading: 'A', className: 'x', bodyClassName: 'y' }]}
      />,
    )
    expect(container.querySelector('li')?.className).toBe(
      'pathable-collection__item x',
    )
    expect(container.querySelector('li > div')?.className).toBe(
      'pathable-collection__body y',
    )
  })
})
