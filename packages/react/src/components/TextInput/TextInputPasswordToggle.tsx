'use client'

import { useSyncExternalStore } from 'react'
import type { InputHTMLAttributes, Ref } from 'react'
import { useControllableState } from '../../internal/controllable-state/controllable-state.js'

/** What the server-safe `TextInput` passes to its password toggle part. */
export type TextInputPasswordToggleProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'children' | 'spellCheck' | 'autoCapitalize'
> & {
  /** The control's ID, which the toggle names in `aria-controls`. */
  id: string
  /** Whether the password is shown at first, when the field holds its own state. */
  defaultShown?: boolean | undefined
  /** Whether the password is shown now, when the application holds it. */
  shown?: boolean | undefined
  /** Called with the new state each time the toggle is pressed. */
  onShownChange?: ((shown: boolean) => void) | undefined
  ref?: Ref<HTMLInputElement>
}

/** Nothing to subscribe to: whether the page has hydrated never changes back. */
function subscribe(): () => void {
  return () => {}
}

/**
 * Whether this render runs after hydration: `false` on the server and while
 * React hydrates the server markup, `true` from the render that follows and in
 * a render with no server markup to hydrate.
 */
function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}

/**
 * The client part of a `TextInput` with the password toggle: the password
 * field and, once the page has hydrated, a "Show password" toggle button after
 * it, with `aria-pressed` and `aria-controls` naming the field. While the
 * toggle is pressed the field is `type="text"`, so the password shows, with
 * `autocapitalize="off"`; otherwise it is `type="password"`. The field keeps
 * `spellcheck="false"` in both states. The label stays "Show password" in
 * both states: `aria-pressed` says whether the password shows.
 *
 * Before hydration it renders a plain password field with no toggle, which is
 * the server markup and the password fixture: a toggle that did nothing until
 * the script ran would be a broken control. The shown state, controlled or
 * uncontrolled, applies only after hydration. Never exported from the package.
 */
export function TextInputPasswordToggle({
  id,
  defaultShown,
  shown,
  onShownChange,
  ...attributes
}: TextInputPasswordToggleProps) {
  const hydrated = useHydrated()
  const [current, setCurrent] = useControllableState<boolean>({
    component: 'TextInput',
    prop: 'passwordShown',
    value: shown,
    defaultValue: defaultShown ?? false,
    onChange: onShownChange,
  })
  const showing = hydrated && current

  return (
    <>
      <input
        {...attributes}
        id={id}
        type={showing ? 'text' : 'password'}
        spellCheck={false}
        // HTML does not allow `autocapitalize` on a password field.
        autoCapitalize={showing ? 'off' : undefined}
      />
      {hydrated ? (
        <>
          {' '}
          <button
            type="button"
            className="pathable-text-input__toggle"
            aria-controls={id}
            aria-pressed={current}
            onClick={() => {
              setCurrent(!current)
            }}
          >
            Show password
          </button>
        </>
      ) : null}
    </>
  )
}
