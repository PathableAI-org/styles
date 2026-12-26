'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { useControllableState } from '../../internal/controllable-state/controllable-state.js'

/** What the server-safe `LanguageSelector` passes to its menu part. */
export type LanguageSelectorMenuProps = {
  /** The list's ID, which the button's `aria-controls` names. */
  listId: string
  /** The button's text. */
  label: string
  /** Whether the list is shown at first, when the selector holds its own state. */
  defaultExpanded?: boolean | undefined
  /** Whether the list is shown now, when the application holds the state. */
  expanded?: boolean | undefined
  /** Called with the new state each time the list is shown or hidden. */
  onExpandedChange?: ((expanded: boolean) => void) | undefined
  /** The list items, rendered on the server and passed through. */
  children: ReactNode
}

/** Whether `node` is inside one of `elements`. */
function isInside(
  node: EventTarget | null,
  elements: readonly (HTMLElement | null)[],
): boolean {
  return (
    node instanceof Node &&
    elements.some((element) => element !== null && element.contains(node))
  )
}

/**
 * The client part of `LanguageSelector`, never exported from the package: the
 * native button that shows the expanded state as `aria-expanded` and toggles
 * it on activation, and the list of language links, which has `hidden` while
 * collapsed. It owns the state (uncontrolled, from `defaultExpanded`) or
 * reports each change to the application that owns it (controlled, with
 * `expanded` and `onExpandedChange`).
 *
 * Enter and Space activate the native button, which keeps focus. While the
 * list is shown it closes when Escape is pressed on the button or in the list
 * (focus then goes to the button), when focus moves out of both, and when a
 * pointer presses outside both. Focus is not trapped and no arrow key moves
 * it. Before hydration it renders the initial state, so the server markup is
 * the matching fixture's.
 */
export function LanguageSelectorMenu({
  listId,
  label,
  defaultExpanded,
  expanded,
  onExpandedChange,
  children,
}: LanguageSelectorMenuProps) {
  const [current, setCurrent] = useControllableState<boolean>({
    component: 'LanguageSelector',
    prop: 'expanded',
    value: expanded,
    defaultValue: defaultExpanded ?? false,
    onChange: onExpandedChange,
  })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  // A pointer pressed inside the selector: a browser that does not focus a
  // pressed button reports focus moving to nothing, which is not leaving.
  const pointerInside = useRef(false)

  // The keyboard, focus and pointer listeners go on the button and the list
  // through their refs, so the list stays a plain list in the markup.
  useEffect(() => {
    const button = buttonRef.current
    const list = listRef.current
    if (!current || button === null || list === null) return undefined
    const parts: HTMLElement[] = [button, list]

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      button.focus()
      setCurrent(false)
    }
    const onFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget
      if (next === null && pointerInside.current) return
      if (!isInside(next, parts)) setCurrent(false)
    }
    const onPointerDownInside = () => {
      pointerInside.current = true
    }
    const onPointerEnd = () => {
      pointerInside.current = false
    }
    const onPointerDownAnywhere = (event: PointerEvent) => {
      if (!isInside(event.target, parts)) setCurrent(false)
    }

    for (const part of parts) {
      part.addEventListener('keydown', onKeyDown)
      part.addEventListener('focusout', onFocusOut)
      part.addEventListener('pointerdown', onPointerDownInside)
    }
    document.addEventListener('pointerup', onPointerEnd)
    document.addEventListener('pointercancel', onPointerEnd)
    document.addEventListener('pointerdown', onPointerDownAnywhere)
    return () => {
      for (const part of parts) {
        part.removeEventListener('keydown', onKeyDown)
        part.removeEventListener('focusout', onFocusOut)
        part.removeEventListener('pointerdown', onPointerDownInside)
      }
      document.removeEventListener('pointerup', onPointerEnd)
      document.removeEventListener('pointercancel', onPointerEnd)
      document.removeEventListener('pointerdown', onPointerDownAnywhere)
    }
  }, [current, setCurrent])

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="pathable-language-selector__button"
        aria-expanded={current}
        aria-controls={listId}
        onClick={() => {
          setCurrent(!current)
        }}
      >
        {label}
      </button>
      <ul
        ref={listRef}
        className="pathable-language-selector__submenu"
        id={listId}
        hidden={!current}
      >
        {children}
      </ul>
    </>
  )
}
