import type { HTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/sidenav.css'
// A parent section of the current page carries `pathable-current`, which the
// `pagination` module defines; the CSS coverage check needs it.
import '@pathableai/styles/css/pagination.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

type ItemBase = {
  /** Where the link goes. */
  href: string
  /** The link text. */
  label: ReactNode
  /** Marks the page the person is on. Its parent sections are marked too. */
  current?: boolean
}

/** A link on the third and last level. It has no nested list. */
export type SideNavigationThirdLevelItem = ItemBase & { items?: never }

/** A link on the second level, with an optional third level below it. */
export type SideNavigationSecondLevelItem = ItemBase & {
  items?: readonly [
    SideNavigationThirdLevelItem,
    ...SideNavigationThirdLevelItem[],
  ]
}

/** A top-level link, with an optional second level below it. */
export type SideNavigationItem = ItemBase & {
  items?: readonly [
    SideNavigationSecondLevelItem,
    ...SideNavigationSecondLevelItem[],
  ]
}

export type SideNavigationProps = Omit<
  HTMLAttributes<HTMLElement>,
  'children' | 'aria-label'
> & {
  /** Names the navigation landmark in the page's language. */
  'aria-label': string
  /** The top-level links. At least one. Nesting stops at three levels. */
  items: readonly [SideNavigationItem, ...SideNavigationItem[]]
  ref?: Ref<HTMLElement>
}

type AnyItem = ItemBase & { items?: readonly AnyItem[] }

function hasCurrent(item: AnyItem): boolean {
  return item.current === true || (item.items?.some(hasCurrent) ?? false)
}

function renderItems(items: readonly AnyItem[], sublist: boolean): ReactNode {
  return (
    <ul className={sublist ? 'pathable-sidenav__sublist' : 'pathable-sidenav'}>
      {items.map((item, index) => {
        const isCurrent = item.current === true
        return (
          <li key={index} className="pathable-sidenav__item">
            <a
              href={item.href}
              className={hasCurrent(item) ? 'pathable-current' : undefined}
              aria-current={isCurrent ? 'page' : undefined}
            >
              {item.label}
            </a>
            {item.items ? renderItems(item.items, true) : null}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * A vertical list of links to the pages of a section, up to three levels deep.
 * Other nav attributes pass through.
 */
export function SideNavigation({
  items,
  className,
  ...attributes
}: SideNavigationProps) {
  return (
    <nav {...attributes} className={mergeClasses(className)}>
      {renderItems(items, false)}
    </nav>
  )
}
