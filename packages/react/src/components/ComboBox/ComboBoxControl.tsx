'use client'

import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type Ref,
} from 'react'
// The combo box's classes are internal to `@pathableai/styles`: they are in no
// CSS module or bundle, so the component imports their stylesheet itself.
import '@pathableai/styles/dist/internal/combo-box.css'
import { useControllableState } from '../../internal/controllable-state/controllable-state.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** What the server-safe `ComboBox` passes to its client part. */
export type ComboBoxControlProps = {
  /** The input's other attributes, without the generated ones. */
  attributes: InputHTMLAttributes<HTMLInputElement>
  id: string
  label: string
  options: readonly string[]
  value?: string | undefined
  defaultValue?: string | undefined
  onValueChange?: ((value: string) => void) | undefined
  ref?: Ref<HTMLInputElement> | undefined
}

/** The options whose text holds `query`, in any case; all of them for `null`. */
function matching(
  options: readonly string[],
  query: string | null,
): readonly string[] {
  if (query === null) return options
  const wanted = query.toLowerCase()
  return options.filter((option) => option.toLowerCase().includes(wanted))
}

/** What the status message says about an open list of `count` options. */
function resultsMessage(count: number): string {
  if (count === 0) return 'No results.'
  return `${String(count)} result${count === 1 ? '' : 's'} available.`
}

/** A press keeps focus where it is, so the field does not lose it. */
const keepFocus = (event: MouseEvent) => {
  event.preventDefault()
}

/**
 * Internal client part of `ComboBox`, never exported from the package: the
 * field, its buttons, the list and the status message, which all change with
 * what is typed, chosen and open.
 */
export function ComboBoxControl({
  attributes,
  id,
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  ref,
}: ComboBoxControlProps) {
  const [controlled] = useState(() => value !== undefined)
  const [initial] = useState(() => value ?? defaultValue ?? '')
  const [chosen, setChosen] = useControllableState<string>({
    component: 'ComboBox',
    prop: 'value',
    value,
    defaultValue: initial,
    onChange: onValueChange,
  })
  // What was typed since the last choice; `null` while the field shows the
  // chosen option. The ref is read by a blur that follows a choice before the
  // next render.
  const [draft, setDraftState] = useState<string | null>(null)
  const draftRef = useRef<string | null>(null)
  const setDraft = (next: string | null) => {
    draftRef.current = next
    setDraftState(next)
  }
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<string | null>(null)

  const text = draft ?? chosen
  const shown = open ? matching(options, draft) : options
  const activeOption =
    open && active !== null && shown.includes(active) ? active : null
  const optionId = (option: string) =>
    `${id}-option-${String(options.indexOf(option))}`

  const input = useRef<HTMLInputElement>(null)
  // The consumer's ref receives the same input.
  useImperativeHandle(ref, () => input.current as HTMLInputElement, [])

  // The field keeps its value in the DOM, so the server's markup has a `value`
  // attribute only when something is chosen.
  const synced = useRef(false)
  useLayoutEffect(() => {
    const field = input.current
    if (field === null) return
    // What the reader typed before the page hydrated raised no change event.
    if (!synced.current) {
      synced.current = true
      if (field.value !== text) {
        setDraft(field.value)
        return
      }
    }
    if (field.value !== text) field.value = text
  })

  // Scrolls the list, not the page, until the active option is in view.
  useEffect(() => {
    if (activeOption === null) return
    const option = input.current?.ownerDocument.getElementById(
      `${id}-option-${String(options.indexOf(activeOption))}`,
    )
    const list = option?.parentElement
    if (!option || !list) return
    const top = option.offsetTop
    const bottom = top + option.offsetHeight
    if (top < list.scrollTop) {
      list.scrollTop = top
    } else if (bottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = bottom - list.clientHeight
    }
  }, [activeOption, id, options])

  const close = () => {
    setOpen(false)
    setActive(null)
  }

  const choose = (next: string) => {
    setDraft(null)
    close()
    if (next !== chosen) setChosen(next)
  }

  // Closes the list and settles what was typed: an option's text chooses that
  // option, and anything else puts back the chosen one.
  const settle = () => {
    const typed = draftRef.current
    const match =
      typed === null
        ? undefined
        : options.find((option) => option.toLowerCase() === typed.toLowerCase())
    if (match === undefined) {
      setDraft(null)
      close()
    } else {
      choose(match)
    }
  }

  const press = (option: string) => {
    input.current?.focus()
    choose(option)
  }

  // Opens the list with the chosen option active, or the first one.
  const openList = () => {
    const list = matching(options, draft)
    setOpen(true)
    setActive(list.includes(chosen) ? chosen : (list[0] ?? null))
  }

  // A form reset changes the field without a change event. The listener reads
  // the latest state through a ref, so that a render between the reset and the
  // reading does not cancel it.
  const reset = () => {
    setDraft(null)
    close()
    if (!controlled && chosen !== initial) setChosen(initial)
    else if (input.current !== null) input.current.value = chosen
  }
  const latestReset = useRef(reset)
  useEffect(() => {
    latestReset.current = reset
  })
  useEffect(() => {
    const field = input.current
    if (field === null) return
    const page = field.ownerDocument
    let timer: ReturnType<typeof setTimeout> | undefined
    const handleReset = (event: Event) => {
      if (event.target !== field.form) return
      // The event comes before the values are reset.
      timer = setTimeout(() => {
        latestReset.current()
      })
    }
    page.addEventListener('reset', handleReset, true)
    return () => {
      page.removeEventListener('reset', handleReset, true)
      clearTimeout(timer)
    }
  }, [])

  const { className, onBlur, onChange, onKeyDown, disabled, ...rest } =
    attributes

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing) return
    const index = activeOption === null ? -1 : shown.indexOf(activeOption)
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        if (!open) openList()
        else setActive(shown[Math.min(index + 1, shown.length - 1)] ?? null)
        break
      case 'ArrowUp':
        if (!open) return
        event.preventDefault()
        setActive(shown[index - 1] ?? null)
        break
      case 'Enter':
        // With nothing open or typed, Enter is the form's. Typed text is
        // settled first, so a form never submits what is not the choice.
        if (!open && draftRef.current === null) return
        event.preventDefault()
        if (activeOption === null) settle()
        else choose(activeOption)
        break
      case 'Escape':
        if (!open && draft === null) return
        event.preventDefault()
        setDraft(null)
        close()
        break
      case 'Tab':
        if (!event.shiftKey && activeOption !== null) choose(activeOption)
        break
    }
  }

  return (
    <div className="pathable-combo-box">
      <input
        {...rest}
        ref={input}
        className={mergeClasses('pathable-combo-box__input', className)}
        id={`${id}-input`}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        autoComplete="off"
        aria-activedescendant={
          activeOption === null ? undefined : optionId(activeOption)
        }
        defaultValue={initial === '' ? undefined : initial}
        disabled={disabled}
        onChange={(event) => {
          onChange?.(event)
          setDraft(event.target.value)
          setOpen(true)
          setActive(null)
        }}
        onKeyDown={handleKeyDown}
        onBlur={(event) => {
          onBlur?.(event)
          settle()
        }}
      />
      <button
        type="button"
        className="pathable-combo-box__clear-input"
        aria-label="Clear the select contents"
        hidden={chosen === ''}
        disabled={disabled === true && chosen !== ''}
        onMouseDown={keepFocus}
        onClick={() => {
          input.current?.focus()
          choose('')
        }}
      />
      <span className="pathable-combo-box__input-button-separator" />
      <button
        type="button"
        className="pathable-combo-box__toggle-list"
        aria-label="Toggle the dropdown list"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        disabled={disabled}
        onMouseDown={keepFocus}
        onClick={() => {
          input.current?.focus()
          if (open) close()
          else openList()
        }}
      />
      <ul
        className="pathable-combo-box__list"
        id={`${id}-list`}
        role="listbox"
        aria-labelledby={`${id}-label`}
        tabIndex={-1}
        hidden={!open}
        onMouseDown={keepFocus}
      >
        {shown.map((option) => (
          <li
            key={option}
            className="pathable-combo-box__list-option"
            id={optionId(option)}
            role="option"
            aria-selected={option === activeOption}
            onClick={() => {
              press(option)
            }}
            // Only assistive technology can put focus on an option: the keys
            // otherwise go to the field.
            onKeyDown={(event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return
              event.preventDefault()
              press(option)
            }}
          >
            {option}
          </li>
        ))}
        {shown.length === 0 ? (
          <li
            className="pathable-combo-box__list-option--no-results"
            role="option"
            aria-selected="false"
            aria-disabled="true"
          >
            No results found
          </li>
        ) : null}
      </ul>
      <div
        className="pathable-sr-only"
        role="status"
        aria-label={`${label} results`}
      >
        {open ? resultsMessage(shown.length) : ''}
      </div>
    </div>
  )
}
