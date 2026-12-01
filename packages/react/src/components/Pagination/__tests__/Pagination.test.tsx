import React, { createRef } from 'react'
import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { Pagination } from '../Pagination'

const pageHref = (page: number) => `/p?page=${page}`

function shown(currentPage: number, totalPages?: number, extra: object = {}) {
  const { container } = render(
    <Pagination
      aria-label="Pages"
      currentPage={currentPage}
      totalPages={totalPages}
      pageHref={pageHref}
      {...extra}
    />,
  )
  return Array.from(container.querySelectorAll('li')).map((li) => {
    if (li.classList.contains('pathable-pagination__overflow')) return '…'
    const link = li.querySelector('a')
    const text = link?.querySelector('.pathable-pagination__link-text')
    return text ? text.firstChild?.textContent : link?.firstChild?.textContent
  })
}

describe('Pagination', () => {
  it('shows the middle of a long range', () => {
    expect(shown(10, 24)).toEqual([
      'Previous',
      '1',
      '…',
      '9',
      '10',
      '11',
      '…',
      '24',
      'Next',
    ])
  })

  it('shows the first page without a previous link', () => {
    expect(shown(1, 8)).toEqual(['1', '2', '3', '4', '5', '…', '8', 'Next'])
  })

  it('shows the last page without a next link', () => {
    expect(shown(8, 8)).toEqual(['Previous', '1', '…', '4', '5', '6', '7', '8'])
  })

  it('shows every page when there are seven or fewer', () => {
    expect(shown(3, 7)).toEqual([
      'Previous',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      'Next',
    ])
  })

  it('shows an unbounded window with a trailing overflow mark', () => {
    expect(shown(10)).toEqual([
      'Previous',
      '1',
      '…',
      '9',
      '10',
      '11',
      '12',
      '…',
      'Next',
    ])
    expect(shown(1)).toEqual(['1', '2', '3', '…', 'Next'])
    expect(shown(4)).toEqual([
      'Previous',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '…',
      'Next',
    ])
  })

  it('marks the current page and the last page', () => {
    const { container } = render(
      <Pagination
        aria-label="P"
        currentPage={8}
        totalPages={8}
        pageHref={pageHref}
      />,
    )
    const current = container.querySelector('[aria-current="page"]')
    expect(current?.className).toContain('pathable-current')
    expect(current?.textContent).toBe('8, last page')
    expect(current?.getAttribute('href')).toBe('/p?page=8')
  })

  it.each([
    [0, 5],
    [1.5, 5],
    [6, 5],
    [1, 0],
    [1, 2.5],
  ])(
    'throws a RangeError for currentPage %s of %s',
    (currentPage, totalPages) => {
      expect(() =>
        render(
          <Pagination
            aria-label="P"
            currentPage={currentPage}
            totalPages={totalPages}
            pageHref={pageHref}
          />,
        ),
      ).toThrow(RangeError)
    },
  )

  it('applies text overrides over the defaults', () => {
    const { container } = render(
      <Pagination
        aria-label="P"
        currentPage={2}
        totalPages={3}
        pageHref={pageHref}
        text={{ previous: 'Anterior' }}
      />,
    )
    expect(container.textContent).toContain('Anterior page')
    expect(container.textContent).toContain('Next page')
  })

  it('falls back to the default for an explicitly undefined text key', () => {
    const { container } = render(
      <Pagination
        aria-label="P"
        currentPage={1}
        totalPages={3}
        pageHref={pageHref}
        text={{ next: undefined }}
      />,
    )
    expect(
      container.querySelector('.pathable-pagination__next-page')?.textContent,
    ).toBe('Next page')
  })

  it('merges className and forwards ref and attributes', () => {
    const ref = createRef<HTMLElement>()
    const { container } = render(
      <Pagination
        aria-label="P"
        currentPage={1}
        totalPages={2}
        pageHref={pageHref}
        className="extra"
        id="pager"
        ref={ref}
      />,
    )
    const nav = container.querySelector('nav')
    expect(nav?.className).toBe('pathable-pagination extra')
    expect(nav?.id).toBe('pager')
    expect(ref.current).toBe(nav)
  })
})
