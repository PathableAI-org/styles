'use client'

import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type Ref,
} from 'react'
import {
  isDevelopment,
  useControllableState,
} from '../../internal/controllable-state/controllable-state.js'
import { FormFieldErrorMessage } from '../../internal/form-field/error-message.js'
import { fieldDescription } from '../../internal/form-field/field-description.js'
import { FormFieldHint } from '../../internal/form-field/hint.js'
import { FormFieldLabel } from '../../internal/form-field/label.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'
import {
  addMonths,
  clampDate,
  makeDate,
  monthName,
  monthNumber,
  parseFieldDate,
  parseIsoDate,
  toFieldDate,
  today,
} from './dates.js'
import { DatePickerCalendar, type CalendarView } from './DatePickerCalendar.js'

/**
 * What `DatePicker` and `DateRangePicker` pass to this client part. The optional
 * props have the date picker's values as their defaults.
 */
export type DatePickerControlProps = {
  label: string
  /** The message shown while the field is flagged. */
  invalidMessage: string
  /** The input's other attributes, without the generated ones. */
  attributes: InputHTMLAttributes<HTMLInputElement>
  id: string
  value?: string | undefined
  defaultValue?: string | undefined
  onValueChange?: ((value: string) => void) | undefined
  minDate?: string | undefined
  maxDate?: string | undefined
  ref?: Ref<HTMLInputElement> | undefined
  /** The block of the element classes. */
  block?: string
  /** The class of the element around the field; defaults to `block`. */
  fieldClass?: string
  /** The hint below the label. */
  hint?: string
  toggleLabel?: string
  dialogLabel?: string
  statusLabel?: string
  /** The public component's name, for its development messages. */
  component?: string
  /** The controlled prop's name, for its development message. */
  valueProp?: string
  /** Whether this field reports invalid `minDate` and `maxDate`. */
  reportLimits?: boolean
  /** A date that no chosen date may be before, besides `minDate`. */
  after?: Date | null
  /** A date that no chosen date may be after, besides `maxDate`. */
  before?: Date | null
  /** The date at the other end of a range, marked in the calendar. */
  rangeDate?: Date | null
  /** Called with the field's text whenever it changes. */
  onTextChange?: (text: string) => void
  /** Called with whether the calendar is open, when that changes. */
  onOpenChange?: (open: boolean) => void
}

/** The first and last dates when the application sets none. */
const FIRST_DATE = makeDate(1, 0, 1)
const LAST_DATE = makeDate(9999, 11, 31)

/** The open calendar. */
type Calendar = {
  view: CalendarView
  cursor: Date
  pick: number
  today: Date
}

/** What is wrong with the date limits the application passed, or `null`. */
function limitsProblem(
  minDate: string | undefined,
  maxDate: string | undefined,
  component: string,
): string | null {
  const min = parseIsoDate(minDate)
  const max = parseIsoDate(maxDate)
  const problems = Object.entries({ minDate, maxDate })
    .filter(([, value]) => value !== undefined && parseIsoDate(value) === null)
    .map(
      ([prop, value]) =>
        `\`${prop}\` is not a valid YYYY-MM-DD date: "${String(value)}".`,
    )
  if (min !== null && max !== null && min > max) {
    problems.push(
      `\`minDate\` "${String(minDate)}" is later than \`maxDate\` "${String(maxDate)}".`,
    )
  }
  return problems.length === 0 ? null : `${component}: ${problems.join(' ')}`
}

/**
 * Where focus goes after the next render: the grid's tab stop, or nowhere
 * unless the focused button was disabled or removed.
 */
type FocusRequest = 'stop' | 'keep'

/**
 * Internal client part of `DatePicker` and of each field of `DateRangePicker`,
 * never exported from the package: the label, the hint, the error message, the
 * field, its button, the calendar and the status message. The label, the error
 * message and the rest below the hint change with what is typed, chosen and
 * open.
 */
export function DatePickerControl({
  label,
  invalidMessage,
  attributes,
  id,
  value,
  defaultValue,
  onValueChange,
  minDate,
  maxDate,
  ref,
  block = 'pathable-date-picker',
  fieldClass = block,
  hint = 'mm/dd/yyyy',
  toggleLabel = 'Toggle calendar',
  dialogLabel = 'Choose date',
  statusLabel = 'Calendar status',
  component = 'DatePicker',
  valueProp = 'value',
  reportLimits = true,
  after = null,
  before = null,
  rangeDate = null,
  onTextChange,
  onOpenChange,
}: DatePickerControlProps) {
  const [controlled] = useState(() => value !== undefined)
  const [initial] = useState(() => value ?? defaultValue ?? '')
  const [text, setText] = useControllableState<string>({
    component,
    prop: valueProp,
    value,
    defaultValue: initial,
    onChange: onValueChange,
  })
  useLayoutEffect(() => {
    onTextChange?.(text)
  }, [text, onTextChange])
  // A parent may keep `value` as it was: the render puts the field back.
  const [, setEdits] = useState(0)
  const [calendar, setCalendar] = useState<Calendar | null>(null)
  const [status, setStatus] = useState('')
  const [invalid, setInvalid] = useState(false)

  const {
    className,
    onBlur,
    onChange,
    disabled,
    'aria-describedby': describedBy,
    ...rest
  } = attributes
  const open = calendar !== null && disabled !== true
  // Disabling closes the calendar for good: enabling does not bring it back.
  if (disabled === true && calendar !== null) {
    setCalendar(null)
    setStatus('')
  }

  useLayoutEffect(() => {
    onOpenChange?.(open)
  }, [open, onOpenChange])

  const problem = reportLimits
    ? limitsProblem(minDate, maxDate, component)
    : null
  // Each problem is reported once, StrictMode's second effect run included;
  // a different problem is reported again.
  const reported = useRef<string | null>(null)
  useEffect(() => {
    if (problem === null || problem === reported.current || !isDevelopment()) {
      return
    }
    reported.current = problem
    console.error(problem)
  }, [problem])

  const first = parseIsoDate(minDate) ?? FIRST_DATE
  const last = parseIsoDate(maxDate) ?? LAST_DATE
  const min = after !== null && after > first ? after : first
  const max = before !== null && before < last ? before : last

  /** Whether `field` holds text that names no date the reader may choose. */
  const isNotADate = (field: string) => {
    if (field.trim() === '') return false
    const date = parseFieldDate(field)
    return date === null || date < min || date > max
  }

  const input = useRef<HTMLInputElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDivElement>(null)
  const focusRequest = useRef<FocusRequest | null>(null)
  // The consumer's ref receives the same input.
  useImperativeHandle(ref, () => input.current as HTMLInputElement, [])

  // The field keeps its value in the DOM, so the server's markup has a `value`
  // attribute only when it holds text.
  const synced = useRef(false)
  useLayoutEffect(() => {
    const field = input.current
    if (field === null) return
    // What the reader typed before the page hydrated raised no change event.
    if (!synced.current) {
      synced.current = true
      if (field.value !== text) {
        setText(field.value)
        return
      }
    }
    if (field.value !== text) field.value = text
  })

  useLayoutEffect(() => {
    const request = focusRequest.current
    const box = dialog.current
    focusRequest.current = null
    if (request === null || box === null) return
    const focused = box.ownerDocument.activeElement
    if (
      request === 'keep' &&
      box.contains(focused) &&
      !focused?.matches(':disabled')
    ) {
      return
    }
    box.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus()
  })

  const close = () => {
    setCalendar(null)
    setStatus('')
  }

  const closeToToggle = () => {
    close()
    toggle.current?.focus()
  }

  const openCalendar = () => {
    const now = today()
    const cursor = clampDate(
      parseFieldDate(input.current?.value ?? '') ?? rangeDate ?? now,
      min,
      max,
    )
    focusRequest.current = 'stop'
    setStatus('')
    setCalendar({ view: 'dates', cursor, pick: 0, today: now })
  }

  // A press outside the calendar and its button closes it. It is heard before
  // the press changes the page, while what was pressed is still in it.
  useEffect(() => {
    if (!open) return
    const page = dialog.current?.ownerDocument
    if (!page) return
    const handlePress = (event: Event) => {
      const path = event.composedPath()
      const inside = [dialog.current, toggle.current].some(
        (element) => element !== null && path.includes(element),
      )
      if (inside) return
      const focused = page.activeElement
      setCalendar(null)
      setStatus('')
      // Nothing else took focus, so it goes back to the button.
      if (focused === page.body || dialog.current?.contains(focused)) {
        toggle.current?.focus()
      }
    }
    page.addEventListener('click', handlePress, true)
    return () => {
      page.removeEventListener('click', handlePress, true)
    }
  }, [open])

  // A form reset changes the field without a change event. The listener reads
  // the latest state through a ref, so that a render between the reset and the
  // reading does not cancel it.
  const reset = () => {
    close()
    setInvalid(false)
    if (!controlled && text !== initial) setText(initial)
    else if (input.current !== null) input.current.value = text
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

  // Shows `cursor`, and announces its month when that changes.
  const moveTo = (cursor: Date, view: CalendarView, focus: FocusRequest) => {
    if (calendar === null) return
    if (monthNumber(cursor) !== monthNumber(calendar.cursor)) {
      setStatus(
        `${monthName(cursor.getUTCMonth())} ${String(cursor.getUTCFullYear())}`,
      )
    }
    focusRequest.current = focus
    setCalendar({ ...calendar, view, cursor })
  }

  const show = (view: 'months' | 'years') => {
    if (calendar === null) return
    focusRequest.current = 'stop'
    setCalendar({
      ...calendar,
      view,
      pick:
        view === 'months'
          ? calendar.cursor.getUTCMonth()
          : calendar.cursor.getUTCFullYear(),
    })
  }

  // Shows the dates of the month `months` away, chosen from a list.
  const pickMonths = (months: number) => {
    if (calendar === null) return
    moveTo(
      clampDate(addMonths(calendar.cursor, months), min, max),
      'dates',
      'stop',
    )
  }

  // Escape closes the calendar, Tab goes round inside it, and a press between
  // its buttons leaves focus where it is. A dialog takes no handlers of its
  // own in JSX, so they are added to the element.
  const handleKey = useRef((event: globalThis.KeyboardEvent) => {
    const box = dialog.current
    if (box === null) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setCalendar(null)
      setStatus('')
      toggle.current?.focus()
      return
    }
    if (event.key !== 'Tab') return
    const stops = [...box.querySelectorAll('button')].filter(
      (button) => !button.disabled && button.tabIndex !== -1,
    )
    const from = event.shiftKey ? stops[0] : stops.at(-1)
    if (event.target !== from) return
    event.preventDefault()
    ;(event.shiftKey ? stops.at(-1) : stops[0])?.focus()
  })
  useEffect(() => {
    const box = dialog.current
    if (box === null) return
    const onKey = handleKey.current
    const keepFocus = (event: Event) => {
      if (!(event.target as Element).closest('button')) event.preventDefault()
    }
    box.addEventListener('keydown', onKey)
    box.addEventListener('mousedown', keepFocus)
    return () => {
      box.removeEventListener('keydown', onKey)
      box.removeEventListener('mousedown', keepFocus)
    }
  }, [])

  const flagged = invalid && isNotADate(text)
  const description = fieldDescription({
    id,
    hint,
    error: flagged ? invalidMessage : undefined,
  })

  // The label, hint and error message are inline elements, so a space between
  // the parts keeps their text apart, as in the HTML examples.
  return (
    <>
      <FormFieldLabel htmlFor={`${id}-input`} error={flagged}>
        {label}
      </FormFieldLabel>{' '}
      <FormFieldHint id={`${id}-hint`}>{hint}</FormFieldHint>{' '}
      {description.errorId === undefined ? null : (
        <>
          <FormFieldErrorMessage id={description.errorId}>
            {invalidMessage}
          </FormFieldErrorMessage>{' '}
        </>
      )}
      <div className={fieldClass}>
        <div className={`${block}__wrapper`}>
          <input
            {...rest}
            ref={input}
            className={mergeClasses(
              `pathable-input ${block}__external-input`,
              flagged ? 'pathable-input--error' : undefined,
              className,
            )}
            id={`${id}-input`}
            type="text"
            autoComplete="off"
            aria-invalid={flagged ? true : rest['aria-invalid']}
            aria-describedby={[description['aria-describedby'], describedBy]
              .filter(Boolean)
              .join(' ')}
            defaultValue={initial === '' ? undefined : initial}
            disabled={disabled}
            onChange={(event) => {
              onChange?.(event)
              setEdits((edits) => edits + 1)
              setText(event.target.value)
            }}
            onBlur={(event) => {
              onBlur?.(event)
              const typed = event.target.value
              setInvalid(isNotADate(typed))
            }}
          />
          <button
            ref={toggle}
            type="button"
            className={`${block}__button`}
            aria-label={toggleLabel}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls={`${id}-calendar`}
            disabled={disabled}
            onClick={() => {
              if (open) close()
              else openCalendar()
            }}
          />
          <div
            ref={dialog}
            className={`${block}__calendar`}
            id={`${id}-calendar`}
            role="dialog"
            aria-modal="true"
            aria-label={dialogLabel}
            hidden={!open}
          >
            {open ? (
              <DatePickerCalendar
                {...calendar}
                block={block}
                rangeDate={rangeDate}
                selected={parseFieldDate(text)}
                min={min}
                max={max}
                onChoose={(date) => {
                  const next = toFieldDate(date)
                  setInvalid(false)
                  if (next !== text) setText(next)
                  closeToToggle()
                }}
                onMoveDate={(date) => {
                  moveTo(date, 'dates', 'stop')
                }}
                onStep={(date) => {
                  moveTo(date, 'dates', 'keep')
                }}
                onShow={show}
                onPickMonth={(month) => {
                  pickMonths(month - calendar.cursor.getUTCMonth())
                }}
                onPickYear={(year) => {
                  pickMonths((year - calendar.cursor.getUTCFullYear()) * 12)
                }}
                onMovePick={(pick, keep) => {
                  focusRequest.current = keep ? 'keep' : 'stop'
                  setCalendar({ ...calendar, pick })
                }}
              />
            ) : null}
          </div>
          <div
            className="pathable-sr-only"
            role="status"
            aria-label={statusLabel}
          >
            {status}
          </div>
        </div>
      </div>
    </>
  )
}
