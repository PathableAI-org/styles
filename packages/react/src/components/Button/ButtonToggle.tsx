'use client'

import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from 'react'
import { useControllableState } from '../../internal/controllable-state/controllable-state.js'

/** What the server-safe `Button` passes to its toggle part. */
export type ButtonToggleProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'aria-pressed'
> & {
  /** The pressed state at first, when the button holds its own state. */
  defaultPressed?: boolean | undefined
  /** The pressed state now, when the application holds it. */
  pressed?: boolean | undefined
  /** Called with the new state each time the toggle is pressed. */
  onPressedChange?: ((pressed: boolean) => void) | undefined
  /** The classes `Button` resolved from its variant props. */
  className?: string | undefined
  children?: ReactNode
  ref?: Ref<HTMLButtonElement>
}

/**
 * The client part of a toggle `Button`: a native `<button>` that owns its
 * pressed state (uncontrolled, from `defaultPressed`) or reports each change
 * to the application that owns it (controlled, with `pressed` and
 * `onPressedChange`), and renders it as `aria-pressed`. Before hydration it
 * renders the initial state, so the server markup is the toggle fixture's.
 * A click turns it on or off unless the consumer's own `onClick` prevented
 * the default. Never exported from the package.
 */
export function ButtonToggle({
  defaultPressed,
  pressed,
  onPressedChange,
  onClick,
  children,
  ...attributes
}: ButtonToggleProps) {
  const [current, setCurrent] = useControllableState<boolean>({
    component: 'Button',
    prop: 'pressed',
    value: pressed,
    defaultValue: defaultPressed ?? false,
    onChange: onPressedChange,
  })

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event)
    if (!event.defaultPrevented) setCurrent(!current)
  }

  return (
    <button {...attributes} aria-pressed={current} onClick={handleClick}>
      {children}
    </button>
  )
}
