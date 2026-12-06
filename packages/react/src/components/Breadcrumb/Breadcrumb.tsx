import type { HTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/breadcrumb.css'
// The current item carries `pathable-current`, which the `pagination` module
// defines; the CSS coverage check needs it.
import '@pathableai/styles/css/pagination.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The overflow axis of the Breadcrumb component page. */
export type BreadcrumbOverflow = 'default' | 'truncate'

/** One link of the trail: where it goes and the text it shows. */
export type BreadcrumbLink = { href: string; label: ReactNode }

export type BreadcrumbProps = Omit<
  HTMLAttributes<HTMLElement>,
  'children' | 'aria-label'
> & {
  /** Names the navigation landmark in the page's language. */
  'aria-label': string
  /** The ancestors of the current page, top of the site first. At least one. */
  links: readonly [BreadcrumbLink, ...BreadcrumbLink[]]
  /** The current page's name. It is the last item and is never a link. */
  current: ReactNode
  /** `truncate` keeps the trail on one line and scrolls it sideways when it is too wide. */
  overflow?: BreadcrumbOverflow
  ref?: Ref<HTMLElement>
}

/**
 * A secondary navigation trail from the top of the site to the current page.
 * Other nav attributes pass through.
 */
export function Breadcrumb({
  links,
  current,
  overflow,
  className,
  ...attributes
}: BreadcrumbProps) {
  return (
    <nav
      {...attributes}
      className={mergeClasses(
        'pathable-breadcrumb',
        overflow === 'truncate' ? 'pathable-breadcrumb--truncate' : undefined,
        className,
      )}
    >
      <ol className="pathable-breadcrumb__list">
        {links.map((link, index) => (
          <li key={index} className="pathable-breadcrumb__list-item">
            <a className="pathable-breadcrumb__link" href={link.href}>
              <span>{link.label}</span>
            </a>
          </li>
        ))}
        <li
          className="pathable-breadcrumb__list-item pathable-current"
          aria-current="page"
        >
          <span>{current}</span>
        </li>
      </ol>
    </nav>
  )
}
