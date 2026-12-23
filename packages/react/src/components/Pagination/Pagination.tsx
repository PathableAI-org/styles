import type { HTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/pagination.css'
import '@pathableai/styles/css/sr-only.css'
import { Icon } from '../Icon/index.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The language-dependent text, with English defaults from the page's examples. */
export type PaginationText = {
  /** The visible word of the previous link. Default "Previous". */
  previous: string
  /** The visible word of the next link. Default "Next". */
  next: string
  /** The hidden text after "Previous" and "Next". Default " page". */
  arrowSuffix: string
  /** The hidden text after the last page's number. Default ", last page". */
  lastPageSuffix: string
  /** The hidden text of an overflow mark. */
  overflow: string
}

const defaultText: PaginationText = {
  previous: 'Previous',
  next: 'Next',
  arrowSuffix: ' page',
  lastPageSuffix: ', last page',
  overflow: 'ellipsis indicating non-visible pages',
}

export type PaginationProps = Omit<
  HTMLAttributes<HTMLElement>,
  'children' | 'aria-label'
> & {
  /** The name of the landmark, such as "Participant list pages". */
  'aria-label': string
  /** The one-based number of the current page. */
  currentPage: number
  /** The number of pages. Leave it out when the last page is not known. */
  totalPages?: number
  /** Builds the destination of a page. */
  pageHref: (page: number) => string
  /** Overrides of the default English text. */
  text?: Partial<PaginationText>
  /** The URL the icon sprite is served from, passed to `Icon`. */
  sprite?: string
  ref?: Ref<HTMLElement>
}

type Entry = number | 'overflow'

function range(from: number, to: number): number[] {
  const pages: number[] = []
  for (let page = from; page <= to; page += 1) pages.push(page)
  return pages
}

function entries(current: number, total: number | undefined): Entry[] {
  if (total !== undefined) {
    if (total <= 7) return range(1, total)
    if (current <= 4) return [...range(1, 5), 'overflow', total]
    if (current >= total - 3) return [1, 'overflow', ...range(total - 4, total)]
    return [1, 'overflow', current - 1, current, current + 1, 'overflow', total]
  }
  const start = Math.max(1, current - 1)
  const result: Entry[] = []
  if (start > 1) {
    result.push(1)
    if (start - 1 >= 3) result.push('overflow')
    else if (start === 3) result.push(2)
  }
  result.push(...range(start, current + 2), 'overflow')
  return result
}

function isWhole(value: number): boolean {
  return Number.isInteger(value) && value >= 1
}

/**
 * A row of page links computed from `currentPage`, `totalPages` and
 * `pageHref`. Other `<nav>` attributes pass through.
 *
 * @throws {RangeError} When `currentPage` or `totalPages` is not a whole
 * number from 1, or `currentPage` is greater than `totalPages`.
 */
export function Pagination({
  currentPage,
  totalPages,
  pageHref,
  text,
  sprite,
  className,
  ...attributes
}: PaginationProps) {
  if (!isWhole(currentPage)) {
    throw new RangeError(
      `Pagination currentPage must be a whole number from 1, received ${String(currentPage)}.`,
    )
  }
  if (totalPages !== undefined && !isWhole(totalPages)) {
    throw new RangeError(
      `Pagination totalPages must be a whole number from 1, received ${String(totalPages)}.`,
    )
  }
  if (totalPages !== undefined && currentPage > totalPages) {
    throw new RangeError(
      `Pagination currentPage ${String(currentPage)} is greater than totalPages ${String(totalPages)}.`,
    )
  }

  const labels: PaginationText = {
    previous: text?.previous ?? defaultText.previous,
    next: text?.next ?? defaultText.next,
    arrowSuffix: text?.arrowSuffix ?? defaultText.arrowSuffix,
    lastPageSuffix: text?.lastPageSuffix ?? defaultText.lastPageSuffix,
    overflow: text?.overflow ?? defaultText.overflow,
  }
  const hasNext = totalPages === undefined || currentPage < totalPages

  const arrow = (kind: 'previous' | 'next', page: number): ReactNode => {
    const label = (
      <span className="pathable-pagination__link-text">
        {labels[kind]}
        <span className="pathable-sr-only">{labels.arrowSuffix}</span>
      </span>
    )
    const icon = (
      <Icon
        name={kind === 'previous' ? 'navigate_before' : 'navigate_next'}
        {...(sprite === undefined ? {} : { sprite })}
      />
    )
    return (
      <li className="pathable-pagination__item pathable-pagination__arrow">
        <a
          href={pageHref(page)}
          className={`pathable-pagination__link pathable-pagination__${kind}-page`}
        >
          {kind === 'previous' ? (
            <>
              {icon}
              {label}
            </>
          ) : (
            <>
              {label}
              {icon}
            </>
          )}
        </a>
      </li>
    )
  }

  return (
    <nav
      {...attributes}
      className={mergeClasses('pathable-pagination', className)}
    >
      <ul className="pathable-pagination__list">
        {currentPage > 1 ? arrow('previous', currentPage - 1) : null}
        {entries(currentPage, totalPages).map((entry, index) =>
          entry === 'overflow' ? (
            <li
              key={`overflow-${String(index)}`}
              className="pathable-pagination__item pathable-pagination__overflow"
            >
              <span aria-hidden="true">…</span>{' '}
              <span className="pathable-sr-only">{labels.overflow}</span>
            </li>
          ) : (
            <li
              key={entry}
              className="pathable-pagination__item pathable-pagination__page-no"
            >
              <a
                href={pageHref(entry)}
                className={mergeClasses(
                  'pathable-pagination__button',
                  entry === currentPage ? 'pathable-current' : undefined,
                )}
                aria-current={entry === currentPage ? 'page' : undefined}
              >
                {entry}
                {entry === totalPages ? (
                  <span className="pathable-sr-only">
                    {labels.lastPageSuffix}
                  </span>
                ) : null}
              </a>
            </li>
          ),
        )}
        {hasNext ? arrow('next', currentPage + 1) : null}
      </ul>
    </nav>
  )
}
