'use client'

import { useId, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { List } from '../List/index.js'
import { useControllableState } from '../../internal/controllable-state/controllable-state.js'

/**
 * The widths at which the big footer's groups collapse: below USWDS's
 * `mobile-lg` breakpoint (480 px), the same media query the styles package's
 * `at-media-max('mobile-lg')` compiles to.
 */
export const NARROW_QUERY = '(max-width: 29.99em)'

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(NARROW_QUERY)
  query.addEventListener('change', onChange)
  return () => {
    query.removeEventListener('change', onChange)
  }
}

const isNarrow = () => window.matchMedia(NARROW_QUERY).matches

// The server, and hydration, render the wide footer: the static markup of the
// big footer fixture.
const isNarrowOnServer = () => false

/** What the server-safe `Footer` passes to the client part of one group. */
export type FooterGroupProps = {
  /** The heading's ID, which names the group's list. */
  headingId: string
  /** The heading content, rendered on the server and passed through. */
  heading: ReactNode
  /** The group's `<li>` items, rendered on the server and passed through. */
  children: ReactNode
  /** Whether the group is expanded at first, when it holds its own state. */
  defaultExpanded?: boolean | undefined
  /** Whether the group is expanded now, when the application holds it. */
  expanded?: boolean | undefined
  /** Called with the new state each time the group's button is pressed. */
  onExpandedChange?: ((expanded: boolean) => void) | undefined
}

/**
 * The client part of one big footer group, never exported from the package.
 * Before hydration, and from 480 px up, it renders the group as the big footer
 * fixture does: a heading and its list, always shown. Below 480 px, after
 * hydration, the heading holds a native button that shows the expanded state
 * in `aria-expanded`, names the list in `aria-controls` and turns it on and
 * off on activation, and the list is `hidden` while the group is collapsed.
 * Enter and Space activate it as for any button; it moves no focus. The state
 * is kept when the width changes.
 */
export function FooterGroup({
  headingId,
  heading,
  children,
  defaultExpanded,
  expanded,
  onExpandedChange,
}: FooterGroupProps) {
  const narrow = useSyncExternalStore(subscribe, isNarrow, isNarrowOnServer)
  const listId = useId()
  const [current, setCurrent] = useControllableState<boolean>({
    component: 'Footer',
    prop: 'expanded',
    value: expanded,
    defaultValue: defaultExpanded ?? false,
    onChange: onExpandedChange,
  })

  return (
    <section className="pathable-footer__primary-content pathable-footer__primary-content--collapsible">
      <h4 className="pathable-footer__primary-link" id={headingId}>
        {narrow ? (
          <button
            type="button"
            className="pathable-footer__primary-link-button"
            aria-expanded={current}
            aria-controls={listId}
            onClick={() => {
              setCurrent(!current)
            }}
          >
            {heading}
          </button>
        ) : (
          heading
        )}
      </h4>
      <List
        marker="unstyled"
        aria-labelledby={headingId}
        id={narrow ? listId : undefined}
        hidden={narrow && !current ? true : undefined}
      >
        {children}
      </List>
    </section>
  )
}
