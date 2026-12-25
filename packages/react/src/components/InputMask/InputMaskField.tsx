'use client'

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type InputHTMLAttributes,
  type Ref,
} from 'react'
// The input mask's classes are internal to `@pathableai/styles`: they are in no
// CSS module or bundle, so the component imports their stylesheet itself.
import '@pathableai/styles/dist/internal/input-mask.css'
import { useControllableState } from '../../internal/controllable-state/controllable-state.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** What the server-safe `InputMask` passes to its client part. */
export type InputMaskFieldProps = {
  /** The input's other attributes, without the generated ones. */
  attributes: InputHTMLAttributes<HTMLInputElement>
  id: string
  hintId?: string | undefined
  mask: string
  charset?: string | undefined
  value?: string | undefined
  defaultValue?: string | undefined
  onValueChange?: ((value: string) => void) | undefined
  ref?: Ref<HTMLInputElement> | undefined
}

const subscribe = () => () => {}

/**
 * Whether the client has taken over from the server's markup: false on the
 * server and while hydrating, true afterwards.
 */
function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}

/** The kinds of position, as USWDS names them in its input mask. */
const DIGIT_POSITIONS = '_#dDmMyY9'
const LETTER_POSITION = 'A'

type Kind = 'digit' | 'letter' | 'separator'

function kindOf(position: string): Kind {
  if (DIGIT_POSITIONS.includes(position)) return 'digit'
  return position === LETTER_POSITION ? 'letter' : 'separator'
}

/**
 * The value in the format: separators are inserted, a format of digits alone
 * drops everything else, and nothing is kept from the first character that does
 * not fit its position.
 */
function formatValue(value: string, charset: string): string {
  const others = charset.includes(LETTER_POSITION) ? /[^A-Za-z0-9]/g : /\D/g
  const characters = value.replace(others, '')
  let result = ''
  let next = 0
  for (const position of charset) {
    const character = characters[next]
    if (character === undefined) break
    const kind = kindOf(position)
    if (kind === 'separator') {
      result += position
      // A separator that is a letter or a digit is not typed twice.
      if (character === position) next += 1
      continue
    }
    const fits = kind === 'digit' ? /\d/ : /[A-Za-z]/
    if (!fits.test(character)) break
    result += character
    next += 1
  }
  return result
}

/** The native `pattern` of the format. */
function patternOf(charset: string): string {
  const runs: { token: string; kind: Kind; length: number }[] = []
  for (const position of charset) {
    const kind = kindOf(position)
    const last = runs.at(-1)
    if (kind !== 'separator' && last?.kind === kind) {
      last.length += 1
      continue
    }
    const token = {
      digit: String.raw`\d`,
      letter: '[A-Za-z]',
      separator: position.replace(/[$()*+./?[\\\]^{|}]/, String.raw`\$&`),
    }[kind]
    runs.push({ token, kind, length: 1 })
  }
  return runs
    .map(({ token, length }) =>
      length === 1 ? token : `${token}{${String(length)}}`,
    )
    .join('')
}

/**
 * Writes the formatted value to the field. A caret in the middle of the value
 * stays after the characters it followed.
 */
function writeValue(field: HTMLInputElement, charset: string): string {
  const raw = field.value
  const formatted = formatValue(raw, charset)
  if (formatted !== raw) {
    const caret = field.selectionStart
    field.value = formatted
    if (caret !== null && caret < raw.length) {
      const position = formatValue(raw.slice(0, caret), charset).length
      field.setSelectionRange(position, position)
    }
  }
  return formatted
}

/**
 * Internal client part of `InputMask`, never exported from the package: the
 * shell, the field and, once hydrated, the drawn format. All of them change
 * with the value.
 */
export function InputMaskField({
  attributes,
  id,
  hintId,
  mask,
  charset = mask,
  value,
  defaultValue,
  onValueChange,
  ref,
}: InputMaskFieldProps) {
  const hydrated = useHydrated()
  const [controlled] = useState(() => value !== undefined)
  const [initial] = useState(() =>
    defaultValue === undefined ? undefined : formatValue(defaultValue, charset),
  )
  const [state, setState] = useControllableState<string>({
    component: 'InputMask',
    prop: 'value',
    value,
    defaultValue: initial ?? '',
    onChange: onValueChange,
  })
  const current = formatValue(state, charset)

  const input = useRef<HTMLInputElement>(null)
  // The consumer's ref receives the same input.
  useImperativeHandle(ref, () => input.current as HTMLInputElement, [])

  // What the reader typed before the page hydrated raised no change event.
  const synced = useRef(false)
  useEffect(() => {
    if (synced.current) return
    synced.current = true
    const field = input.current
    if (field === null) return
    const formatted = writeValue(field, charset)
    if (formatted !== current) setState(formatted)
  }, [charset, current, setState])

  // A form reset changes an uncontrolled field without a change event. The
  // listener reads the latest state through a ref, so that a render between
  // the reset and the reading does not cancel it.
  const latest = useRef({ current, setState })
  useEffect(() => {
    latest.current = { current, setState }
  })
  useEffect(() => {
    const field = input.current
    if (controlled || field === null) return
    const page = field.ownerDocument
    let timer: ReturnType<typeof setTimeout> | undefined
    const handleReset = (event: Event) => {
      if (event.target !== field.form) return
      // The event comes before the values are reset.
      timer = setTimeout(() => {
        if (field.value !== latest.current.current) {
          latest.current.setState(field.value)
        }
      })
    }
    page.addEventListener('reset', handleReset, true)
    return () => {
      page.removeEventListener('reset', handleReset, true)
      clearTimeout(timer)
    }
  }, [controlled])

  const { className, onChange, type = 'text', ...rest } = attributes

  return (
    <span className="pathable-input-mask">
      {hydrated ? (
        <span
          className="pathable-input-mask__content"
          id={`${id}-mask`}
          aria-hidden="true"
        >
          {current === '' ? null : (
            <span className="pathable-input-mask__typed">{current}</span>
          )}
          {mask.slice(current.length)}
        </span>
      ) : null}
      <input
        {...rest}
        {...(controlled ? { value: current } : { defaultValue: initial })}
        ref={input}
        className={mergeClasses(
          'pathable-input',
          'pathable-input-mask__field',
          className,
        )}
        id={id}
        type={type}
        inputMode={charset.includes(LETTER_POSITION) ? 'text' : 'numeric'}
        placeholder={hydrated ? undefined : mask}
        maxLength={hydrated ? mask.length : undefined}
        pattern={patternOf(charset)}
        aria-describedby={hintId}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          const formatted = writeValue(event.target, charset)
          onChange?.(event)
          // A dropped character leaves the value as it was: nothing changed.
          if (formatted !== current) setState(formatted)
        }}
      />
    </span>
  )
}
