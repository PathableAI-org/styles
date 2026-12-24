'use client'

import {
  createElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
// Validation's classes are internal to `@pathableai/styles`: they are in no
// CSS module or bundle, so the component imports their stylesheet itself.
import '@pathableai/styles/dist/internal/validation.css'
import { AlertBox } from '../../internal/alert/alert-box.js'
import { useControllableState } from '../../internal/controllable-state/controllable-state.js'
import { FormFieldHint } from '../../internal/form-field/hint.js'
import { FormFieldLabel } from '../../internal/form-field/label.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The heading levels the checklist heading can take. */
export type ValidationHeadingLevel = 2 | 3 | 4 | 5 | 6

/** One requirement of the value. */
export type ValidationRequirement = {
  /** Unique among the requirements. */
  id: string
  /** What the requirement asks for. */
  label: string
  /**
   * The source of a regular expression, matched with the `u` flag. A string,
   * so that the props can cross from a server component.
   */
  pattern: string
}

/** What the server-safe `Validation` passes to its client part. */
export type ValidationFieldProps = {
  /** The field's `id`, unique on the page; every other ID derives from it. */
  id: string
  /** The visible label of the field. */
  label: ReactNode
  /** Text under the label that describes the field. */
  hint?: ReactNode
  /** The field's name in a form. */
  name?: string | undefined
  /** The heading over the checklist, which names the list and status region. */
  heading: ReactNode
  /** The level of that heading, chosen for the page outline. */
  headingLevel: ValidationHeadingLevel
  /** The requirements the value is checked against. */
  requirements: readonly ValidationRequirement[]
  defaultValue?: string | undefined
  value?: string | undefined
  onValueChange?: ((value: string) => void) | undefined
}

/** How long typing pauses before the status region is written, in ms. */
const STATUS_DELAY = 500

const subscribe = () => () => {}

/**
 * The client part of `Validation`: the checklist, the field and the status
 * region. The server, and the render that hydrates it, give the plain list and
 * the field with its first value; after that it shows each requirement's state and the
 * value. Never exported from the package.
 */
export function ValidationField({
  id,
  label,
  hint,
  name,
  heading,
  headingLevel,
  requirements,
  defaultValue,
  value,
  onValueChange,
}: ValidationFieldProps) {
  const [current, setCurrent] = useControllableState<string>({
    component: 'Validation',
    prop: 'value',
    value,
    defaultValue: defaultValue ?? '',
    onChange: onValueChange,
  })
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
  const input = useRef<HTMLInputElement>(null)
  // Counts the changes of the field, so that the field is set back to `value`
  // when the application does not take a change.
  const [edits, setEdits] = useState(0)

  // Text typed before hydration is the value, not something to overwrite.
  const atMount = useRef(() => {
    const typed = input.current?.value
    if (typed !== undefined && typed !== current) setCurrent(typed)
  })
  useLayoutEffect(() => {
    atMount.current()
  }, [])

  // The field is left uncontrolled by React, so that the server renders a
  // `value` attribute only for a value that is not empty; after hydration it
  // is kept as a controlled input would be.
  useLayoutEffect(() => {
    const element = input.current
    if (!hydrated || element === null) return
    if (element.value !== current) element.value = current
    if (current !== '' || element.hasAttribute('value')) {
      element.setAttribute('value', current)
    }
  }, [hydrated, current, edits])

  const results = requirements.map((requirement) => {
    const met = new RegExp(requirement.pattern, 'u').test(current)
    const state = `status ${met ? 'complete' : 'incomplete'}`
    return { ...requirement, met, state }
  })
  const summary = results
    .map((result) => `${result.label} ${result.state}.`)
    .join(' ')

  // The status region stays empty until the value first changes.
  const [initial] = useState(current)
  const changed = useRef(false)
  const [status, setStatus] = useState('')
  useEffect(() => {
    if (!changed.current && current === initial) return
    changed.current = true
    const timer = setTimeout(() => {
      setStatus(summary)
    }, STATUS_DELAY)
    return () => {
      clearTimeout(timer)
    }
  }, [current, initial, summary])

  const headingId = `${id}-heading`
  const checklistId = `${id}-checklist`
  const hintId = hint ? `${id}-hint` : undefined

  return (
    <>
      <AlertBox as="div" modifiers={['pathable-alert--info']}>
        {createElement(
          `h${String(headingLevel)}`,
          { className: 'pathable-alert__heading', id: headingId },
          heading,
        )}
        <ul
          className="pathable-validation__checklist"
          id={checklistId}
          role="list"
          aria-labelledby={headingId}
        >
          {results.map((result) => (
            <li
              key={result.id}
              className={mergeClasses(
                'pathable-validation__item',
                hydrated && result.met
                  ? 'pathable-validation__item--checked'
                  : undefined,
              )}
            >
              {result.label}
              {hydrated ? (
                <span className="pathable-sr-only"> {result.state}</span>
              ) : null}
            </li>
          ))}
        </ul>
      </AlertBox>
      <FormFieldLabel htmlFor={id}>{label}</FormFieldLabel>{' '}
      {hintId === undefined ? null : (
        <>
          <FormFieldHint id={hintId}>{hint}</FormFieldHint>{' '}
        </>
      )}
      <input
        ref={input}
        className="pathable-input"
        id={id}
        name={name}
        type="text"
        defaultValue={initial === '' ? undefined : initial}
        aria-describedby={hintId}
        aria-controls={checklistId}
        onChange={(event) => {
          setCurrent(event.target.value)
          setEdits((count) => count + 1)
        }}
      />
      {hydrated ? (
        <span
          className="pathable-sr-only"
          role="status"
          aria-atomic="true"
          aria-labelledby={headingId}
        >
          {status}
        </span>
      ) : null}
    </>
  )
}
