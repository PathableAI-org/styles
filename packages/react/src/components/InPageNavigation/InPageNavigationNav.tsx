'use client'

import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { useControllableState } from '../../internal/controllable-state/controllable-state.js'

/** One section of the page, and so one link of the in-page navigation. */
export type InPageNavigationSection = {
  /** The `id` of the section's heading in the content: the link's fragment. */
  id: string
  /** The link's text, which is also its accessible name. */
  label: ReactNode
  /** A subsection: its link sits one level in, under its section's link. */
  subsection?: boolean
}

/** What the server-safe `InPageNavigation` passes to its navigation part. */
export type InPageNavigationNavProps = {
  sections: readonly InPageNavigationSection[]
  /** The heading's text. */
  heading: string
  /** The heading's ID, which the navigation's `aria-labelledby` names. */
  headingId: string
  defaultCurrent?: string | undefined
  current?: string | undefined
  onCurrentChange?: ((current: string) => void) | undefined
}

/**
 * The scroll position, in pixels, below which a heading counts as at the top
 * of the viewport: scrolling to a heading can leave it a fraction of a pixel
 * below the top.
 */
const TOP_TOLERANCE = 1

/**
 * The `id` of the section whose link scrolling makes current: the last
 * section whose element is at or above the top of the viewport, or the first
 * section when none is. Sections with no element on the page are skipped.
 */
function sectionAtTop(
  sections: readonly InPageNavigationSection[],
): string | undefined {
  let found = sections[0]?.id
  for (const section of sections) {
    const element = document.getElementById(section.id)
    if (element === null) continue
    if (element.getBoundingClientRect().top <= TOP_TOLERANCE) {
      found = section.id
    }
  }
  return found
}

/**
 * The client part of `InPageNavigation`, never exported from the package: the
 * `nav`, named by its heading through `aria-labelledby`, and its list of
 * fragment links. The current link has `aria-current="location"`.
 *
 * - Following a link (by pointer, or Enter, which activates a link) makes it
 *   current, sets the page's fragment, scrolls its section to the top of the
 *   viewport at once and moves focus to the section's element. A click with
 *   a modifier key or another button is left to the browser.
 * - Scrolling makes the link of the section at the top current
 *   (`sectionAtTop`). After following a link, its link stays current until
 *   the page scrolls away from where following it left it, so a last section
 *   that cannot reach the top keeps its link current.
 *
 * It owns which link is current (uncontrolled, from `defaultCurrent`, else
 * the first section) or reports each change to the application that owns it
 * (controlled, with `current` and `onCurrentChange`). Before hydration it
 * renders the initial state, so the server markup is the matching fixture's.
 */
export function InPageNavigationNav({
  sections,
  heading,
  headingId,
  defaultCurrent,
  current,
  onCurrentChange,
}: InPageNavigationNavProps) {
  const [value, setValue] = useControllableState<string | undefined>({
    component: 'InPageNavigation',
    prop: 'current',
    value: current,
    defaultValue: defaultCurrent ?? sections[0]?.id,
    onChange: (next) => {
      if (next !== undefined) onCurrentChange?.(next)
    },
  })

  // The latest value and sections, read by the scroll listener, which is
  // added once. Updated after each render, never during one.
  const latest = useRef({ value, setValue, sections })
  useEffect(() => {
    latest.current = { value, setValue, sections }
  })

  // The scroll position that following a link left, while scrolling has not
  // yet moved away from it; `undefined` otherwise.
  const followedAt = useRef<number | undefined>(undefined)

  useEffect(() => {
    const onScroll = () => {
      if (followedAt.current !== undefined) {
        if (Math.abs(window.scrollY - followedAt.current) < TOP_TOLERANCE) {
          return
        }
        followedAt.current = undefined
      }
      const { value: now, setValue: set, sections: all } = latest.current
      const next = sectionAtTop(all)
      if (next !== undefined && next !== now) set(next)
    }
    // Capture, so scrolling in any scroll container of the page counts.
    window.addEventListener('scroll', onScroll, {
      capture: true,
      passive: true,
    })
    return () => {
      window.removeEventListener('scroll', onScroll, { capture: true })
    }
  }, [])

  const follow = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    const target = document.getElementById(id)
    if (target === null) return
    event.preventDefault()
    if (window.location.hash !== `#${id}`) {
      window.history.pushState(null, '', `#${id}`)
    }
    target.scrollIntoView({ block: 'start', behavior: 'instant' })
    if (!target.hasAttribute('tabindex')) {
      target.setAttribute('tabindex', '-1')
    }
    target.focus({ preventScroll: true })
    followedAt.current = window.scrollY
    setValue(id)
  }

  return (
    <nav
      className="pathable-in-page-navigation__nav"
      aria-labelledby={headingId}
    >
      <h2 className="pathable-in-page-navigation__heading" id={headingId}>
        {heading}
      </h2>
      <ul className="pathable-in-page-navigation__list">
        {sections.map((section) => (
          <li
            key={section.id}
            className={
              section.subsection === true
                ? 'pathable-in-page-navigation__item'
                : 'pathable-in-page-navigation__item pathable-in-page-navigation__item--primary'
            }
          >
            <a
              className="pathable-in-page-navigation__link"
              href={`#${section.id}`}
              aria-current={section.id === value ? 'location' : undefined}
              onClick={(event) => {
                follow(event, section.id)
              }}
            >
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
