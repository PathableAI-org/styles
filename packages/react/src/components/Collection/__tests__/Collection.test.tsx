import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { Collection } from '../Collection'
import type { CollectionProps } from '../Collection'

const base = {
  'aria-label': 'Guides',
  headingLevel: 3,
  items: [{ heading: 'One' }],
} satisfies CollectionProps

describe('Collection', () => {
  it('renders the base classes and no condensed class by default', () => {
    const { container } = render(<Collection {...base} />)
    const ul = container.querySelector('ul')
    expect(ul?.className).toBe('pathable-collection')
    expect(ul?.getAttribute('role')).toBe('list')
  })

  it('adds the condensed class from density', () => {
    const { container } = render(<Collection {...base} density="condensed" />)
    expect(container.querySelector('ul')?.className).toBe(
      'pathable-collection pathable-collection--condensed',
    )
  })

  it('always renders role list and strips a passed role', () => {
    const props = { ...base, role: 'presentation' } as CollectionProps
    const { container } = render(<Collection {...props} />)
    expect(container.querySelector('ul')?.getAttribute('role')).toBe('list')
  })

  it('merges className last', () => {
    const { container } = render(<Collection {...base} className="mt-4" />)
    expect(container.querySelector('ul')?.className).toBe(
      'pathable-collection mt-4',
    )
  })

  it('renders every heading at the given level', () => {
    const { container } = render(
      <Collection
        {...base}
        headingLevel={4}
        items={[{ heading: 'A' }, { heading: 'B' }]}
      />,
    )
    const headings = Array.from(container.querySelectorAll('h1,h2,h3,h4,h5,h6'))
    expect(headings.map((h) => h.tagName)).toEqual(['H4', 'H4'])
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
    const { container } = render(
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
    const list = container.querySelector('[aria-label="Topics"]') as HTMLElement
    expect(list.className).toBe('pathable-collection__meta')
    const [tag, plain] = Array.from(list.querySelectorAll('li'))
    expect(tag.className).toBe('pathable-collection__meta-item pathable-tag')
    expect(plain.className).toBe('pathable-collection__meta-item')
  })

  it('renders the date markup', () => {
    const { container } = render(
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
    expect(
      block?.querySelector('.pathable-collection__calendar-date-month')
        ?.textContent,
    ).toBe('Dec')
    expect(
      block?.querySelector('.pathable-collection__calendar-date-day')
        ?.textContent,
    ).toBe('2')
    expect(block?.nextElementSibling?.className).toBe(
      'pathable-collection__body',
    )
  })

  it('renders the thumbnail first and strips height', () => {
    const thumbnail = { src: '/a.jpg', alt: '', height: 40 } as never
    const { container } = render(
      <Collection {...base} items={[{ heading: 'A', thumbnail }]} />,
    )
    const img = container.querySelector('li')?.firstElementChild
    expect(img?.tagName).toBe('IMG')
    expect(img?.className).toBe('pathable-collection__img')
    expect(img?.getAttribute('alt')).toBe('')
    expect(img?.hasAttribute('height')).toBe(false)
  })

  it('applies per-part classes after the component classes', () => {
    const { container } = render(
      <Collection
        {...base}
        items={[
          {
            heading: 'A',
            description: 'D',
            className: 'x',
            bodyClassName: 'y',
          },
        ]}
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
