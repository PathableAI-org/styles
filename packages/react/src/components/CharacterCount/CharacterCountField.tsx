'use client'

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react'
// The character count's classes are internal to `@pathableai/styles`: they are
// in no CSS module or bundle, so the component imports their stylesheet itself.
import '@pathableai/styles/dist/internal/character-count.css'
import { useControllableState } from '../../internal/controllable-state/controllable-state.js'
import { isPresent } from '../../internal/form-field/field-description.js'
import { FormFieldGroup } from '../../internal/form-field/form-group.js'
import { FormFieldHint } from '../../internal/form-field/hint.js'
import { FormFieldLabel } from '../../internal/form-field/label.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** What the server-safe `CharacterCount` passes to its client part. */
export type CharacterCountFieldProps = {
  /** The input's other attributes, without the generated ones. */
  attributes: InputHTMLAttributes<HTMLInputElement>
  id: string
  label: ReactNode
  hint?: ReactNode
  maxLength: number
  value?: string | undefined
  defaultValue?: string | undefined
  onValueChange?: ((value: string) => void) | undefined
  ref?: Ref<HTMLInputElement> | undefined
}

const subscribe = () => () => {}

/** How long after the last change the status region follows, as in USWDS. */
const STATUS_DELAY_MS = 1200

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

function characters(count: number): string {
  return `${String(count)} character${count === 1 ? '' : 's'}`
}

function countMessage(length: number, maxLength: number): string {
  if (length === 0) return `${characters(maxLength)} allowed`
  if (length > maxLength) {
    return `${characters(length - maxLength)} over limit`
  }
  return `${characters(maxLength - length)} left`
}

/**
 * The status region. It mounts with the message of the moment, then follows
 * its text and politeness only once they stop changing, so that a screen reader
 * is not interrupted on every keystroke.
 */
function StatusRegion({
  message,
  over,
  labelId,
}: {
  message: string
  over: boolean
  labelId: string
}) {
  const [settled, setSettled] = useState({ message, over })
  useEffect(() => {
    const timer = setTimeout(() => {
      setSettled({ message, over })
    }, STATUS_DELAY_MS)
    return () => {
      clearTimeout(timer)
    }
  }, [message, over])

  return (
    <div
      className="pathable-character-count__sr-status pathable-sr-only"
      role="status"
      aria-live={settled.over ? 'assertive' : undefined}
      aria-labelledby={labelId}
    >
      {settled.over
        ? `Character limit exceeded. ${settled.message}`
        : settled.message}
    </div>
  )
}

/**
 * Internal client part of `CharacterCount`, never exported from the package:
 * the form group, the limit message and, once hydrated, the count and the
 * status region. All of them change with the value.
 */
export function CharacterCountField({
  attributes,
  id,
  label,
  hint,
  maxLength,
  value,
  defaultValue,
  onValueChange,
  ref,
}: CharacterCountFieldProps) {
  const hydrated = useHydrated()
  const [controlled] = useState(() => value !== undefined)
  const [current, setCurrent] = useControllableState<string>({
    component: 'CharacterCount',
    prop: 'value',
    value,
    defaultValue: defaultValue ?? '',
    onChange: onValueChange,
  })

  const input = useRef<HTMLInputElement>(null)
  // The consumer's ref receives the same input.
  useImperativeHandle(ref, () => input.current as HTMLInputElement, [])

  // What the reader typed before the page hydrated raised no change event.
  const synced = useRef(false)
  useEffect(() => {
    if (synced.current) return
    synced.current = true
    const field = input.current
    if (field !== null && field.value !== current) setCurrent(field.value)
  }, [current, setCurrent])

  // A form reset changes an uncontrolled field without a change event. The
  // listener reads the latest state through a ref, so that a render between
  // the reset and the reading does not cancel it.
  const latest = useRef({ current, setCurrent })
  useEffect(() => {
    latest.current = { current, setCurrent }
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
          latest.current.setCurrent(field.value)
        }
      })
    }
    page.addEventListener('reset', handleReset, true)
    return () => {
      page.removeEventListener('reset', handleReset, true)
      clearTimeout(timer)
    }
  }, [controlled])

  const labelId = `${id}-label`
  const hintId = isPresent(hint) ? `${id}-hint` : undefined
  const infoId = `${id}-info`
  const over = hydrated && current.length > maxLength
  const message = countMessage(current.length, maxLength)

  const { className, onChange, type = 'text', ...rest } = attributes

  return (
    <>
      <FormFieldGroup error={over}>
        <FormFieldLabel id={labelId} htmlFor={id} error={over}>
          {label}
        </FormFieldLabel>{' '}
        {hintId === undefined ? null : (
          <>
            <FormFieldHint id={hintId}>{hint}</FormFieldHint>{' '}
          </>
        )}
        <input
          {...rest}
          {...(controlled ? { value: current } : { defaultValue })}
          ref={input}
          className={mergeClasses(
            'pathable-input',
            over ? 'pathable-input--error' : undefined,
            'pathable-character-count__field',
            className,
          )}
          id={id}
          type={type}
          maxLength={hydrated ? undefined : maxLength}
          aria-invalid={over ? true : undefined}
          aria-describedby={
            hintId === undefined ? infoId : `${infoId} ${hintId}`
          }
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            onChange?.(event)
            setCurrent(event.target.value)
          }}
        />
      </FormFieldGroup>
      <span
        className={mergeClasses(
          'pathable-character-count__message',
          hydrated ? 'pathable-sr-only' : undefined,
        )}
        id={infoId}
      >
        You can enter up to {characters(maxLength)}
      </span>
      {hydrated ? (
        <>
          <div
            className={mergeClasses(
              'pathable-character-count__status',
              over ? 'pathable-character-count__status--invalid' : undefined,
              'pathable-hint',
            )}
            aria-hidden="true"
          >
            {message}
          </div>
          <StatusRegion message={message} over={over} labelId={labelId} />
        </>
      ) : null}
    </>
  )
}
