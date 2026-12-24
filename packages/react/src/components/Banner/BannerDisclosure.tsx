'use client'

import type { ReactNode } from 'react'
import { useControllableState } from '../../internal/controllable-state/controllable-state.js'

/** What the server-safe `Banner` passes to its disclosure part. */
export type BannerDisclosureProps = {
  /** The guidance panel's ID, which the button's `aria-controls` names. */
  guidanceId: string
  /** Whether the guidance is shown at first, when the banner holds its own state. */
  defaultExpanded?: boolean | undefined
  /** Whether the guidance is shown now, when the application holds the state. */
  expanded?: boolean | undefined
  /** Called with the new state each time the guidance is shown or hidden. */
  onExpandedChange?: ((expanded: boolean) => void) | undefined
  /** The header's text group, rendered on the server and passed through. */
  headerText: ReactNode
  /** The button's text, rendered on the server and passed through. */
  buttonText: ReactNode
  /** The guidance, rendered on the server and passed through. */
  children: ReactNode
}

/**
 * The client part of `Banner`, never exported from the package: the header,
 * with the native button that shows the expanded state as `aria-expanded`
 * and toggles it on activation, and the guidance panel, which has `hidden`
 * while collapsed. It owns the state (uncontrolled, from `defaultExpanded`)
 * or reports each change to the application that owns it (controlled, with
 * `expanded` and `onExpandedChange`). Enter and Space activate the native
 * button; it moves no focus. Before hydration it renders the initial state,
 * so the server markup is the matching fixture's.
 */
export function BannerDisclosure({
  guidanceId,
  defaultExpanded,
  expanded,
  onExpandedChange,
  headerText,
  buttonText,
  children,
}: BannerDisclosureProps) {
  const [current, setCurrent] = useControllableState<boolean>({
    component: 'Banner',
    prop: 'expanded',
    value: expanded,
    defaultValue: defaultExpanded ?? false,
    onChange: onExpandedChange,
  })

  return (
    <>
      <header className="pathable-banner__header">
        <div className="pathable-banner__inner">
          {headerText}
          <button
            type="button"
            className="pathable-banner__button"
            aria-expanded={current}
            aria-controls={guidanceId}
            onClick={() => {
              setCurrent(!current)
            }}
          >
            {buttonText}
          </button>
        </div>
      </header>
      <div
        className="pathable-banner__content"
        id={guidanceId}
        hidden={!current}
      >
        {children}
      </div>
    </>
  )
}
