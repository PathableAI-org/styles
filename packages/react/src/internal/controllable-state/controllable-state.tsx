import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * The props for one state prop, from a `Shape` the component declares in its
 * own module so each prop keeps its own documentation: the uncontrolled prop
 * `Default`, the controlled prop `Value` and its `Change` callback. The types
 * refuse a controlled and an uncontrolled prop together.
 */
export type ControllableStateProps<
  Shape,
  Default extends keyof Shape,
  Value extends keyof Shape,
  Change extends keyof Shape,
> =
  | (Pick<Shape, Default | Change> & { [K in Value]?: never })
  | (Required<Pick<Shape, Value>> &
      Pick<Shape, Change> & { [K in Default]?: never })

export type ControllableStateOptions<State> = {
  /** The component's name, for the development message. */
  component: string
  /** The controlled prop's name, for the development message. */
  prop: string
  /** The controlled value; `undefined` means the component holds its own. */
  value: State | undefined
  /** The value the component holds at first when uncontrolled. */
  defaultValue: State
  /** Called with each new value, in either mode. */
  onChange?: ((value: State) => void) | undefined
}

/**
 * Whether this is a development build. Bundlers replace
 * `process.env.NODE_ENV`; where nothing defines `process`, it is not one.
 */
export function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== 'production'
  } catch {
    return false
  }
}

/**
 * Holds a value that is uncontrolled or controlled. The mode is fixed at
 * mount: controlled when `value` was defined. Switching after mount logs one
 * development error and keeps the first mode.
 */
export function useControllableState<State>({
  component,
  prop,
  value,
  defaultValue,
  onChange,
}: ControllableStateOptions<State>): [State, (next: State) => void] {
  const [controlled] = useState(() => value !== undefined)
  const isControlledNow = value !== undefined
  const warned = useRef(false)
  useEffect(() => {
    if (isControlledNow === controlled || warned.current || !isDevelopment()) {
      return
    }
    warned.current = true
    console.error(
      `${component}: switched from ${controlled ? 'controlled' : 'uncontrolled'} to ${controlled ? 'uncontrolled' : 'controlled'} after mount. It keeps its first mode; pass \`${prop}\` on every render or on none.`,
    )
  }, [component, prop, controlled, isControlledNow])

  const [own, setOwn] = useState<State>(defaultValue)
  const current = controlled ? (value as State) : own

  const set = useCallback(
    (next: State) => {
      if (!controlled) setOwn(next)
      if (onChange) onChange(next)
    },
    [controlled, onChange],
  )
  return [current, set]
}
