import { useId } from 'react'
import type {
  FieldsetHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  Ref,
  SelectHTMLAttributes,
} from 'react'
import '@pathableai/styles/css/shared-form-control.css'
import '@pathableai/styles/css/shared-form-control-box.css'
import '@pathableai/styles/css/shared-input.css'
import '@pathableai/styles/css/input.css'
import '@pathableai/styles/css/select.css'
import '@pathableai/styles/css/memorable-date.css'
import { FormFieldErrorMessage } from '../../internal/form-field/error-message.js'
import { fieldDescription } from '../../internal/form-field/field-description.js'
import { FormFieldFieldset } from '../../internal/form-field/fieldset.js'
import { FormFieldGroup } from '../../internal/form-field/form-group.js'
import { FormFieldHint } from '../../internal/form-field/hint.js'
import { FormFieldLabel } from '../../internal/form-field/label.js'
import { FormFieldLegend } from '../../internal/form-field/legend.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** Text a reader sees: an error message that must be present. */
export type MemorableDateMessage = Exclude<
  ReactNode,
  null | undefined | boolean
>

/** One of the three controls of a MemorableDate. */
export type MemorableDatePart = 'month' | 'day' | 'year'

/** The state of the MemorableDate field. */
export type MemorableDateState = 'default' | 'error'

/** The twelve month names, January first. */
export type MemorableDateMonthNames = readonly [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
]

/** The language-dependent text, with English defaults from the examples. */
export type MemorableDateText = {
  /** The month label. Default "Month". */
  month: string
  /** The day label. Default "Day". */
  day: string
  /** The year label. Default "Year". */
  year: string
  /** The first month option, which has no value. Default "- Select -". */
  selectPrompt: string
  /** The twelve month option names. Default January to December. */
  monthNames: MemorableDateMonthNames
}

const defaultText: MemorableDateText = {
  month: 'Month',
  day: 'Day',
  year: 'Year',
  selectPrompt: '- Select -',
  monthNames: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
}

/** Attributes MemorableDate owns on every control. */
type OwnedControlAttributes =
  | 'id'
  | 'className'
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'aria-describedby'
  | 'aria-invalid'

/** Attributes MemorableDate owns on a text input. */
type OwnedInputAttributes =
  | OwnedControlAttributes
  | 'type'
  | 'maxLength'
  | 'minLength'
  | 'pattern'
  | 'inputMode'

/** The refused-attribute declarations shared by every part's props. */
interface RefusedControlProps {
  /** Owned by MemorableDate. Passing it is refused. */
  id?: never
  /** Owned by MemorableDate: use the part's `className` prop. */
  className?: never
  /** Owned by MemorableDate. Passing it is refused. */
  children?: never
  /** Owned by MemorableDate. Passing it is refused. */
  dangerouslySetInnerHTML?: never
  /** Owned by MemorableDate: wired from the hint and error. */
  'aria-describedby'?: never
  /** Owned by MemorableDate: set from the error state. */
  'aria-invalid'?: never
}

/** Refused attributes of a text input part. */
interface RefusedInputProps extends RefusedControlProps {
  type?: never
  maxLength?: never
  minLength?: never
  pattern?: never
  inputMode?: never
}

/** Native attributes of a day or year input. */
export type MemorableDateInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  OwnedInputAttributes
> &
  RefusedInputProps

/** Native attributes of the month select. */
export type MemorableDateSelectProps = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  OwnedControlAttributes
> &
  RefusedControlProps

/** The month as a select (the default) or as a text input. */
interface MemorableDateSelectMonth {
  month?: 'select'
  /** Native attributes of the month select. */
  monthProps?: MemorableDateSelectProps
}

interface MemorableDateTextMonth {
  month: 'text'
  /** Native attributes of the month input. */
  monthProps?: MemorableDateInputProps
}

/** A field with no validation result to show. */
interface MemorableDateDefaultState {
  state?: 'default'
  error?: never
  errorParts?: never
}

/** A field whose value is wrong; the error message is required. */
interface MemorableDateErrorState {
  state: 'error'
  /** What is wrong, shown after the hint. */
  error: MemorableDateMessage
  /** The controls that are wrong. Default: all three. */
  errorParts?: readonly MemorableDatePart[]
}

interface MemorableDateFieldProps {
  /** The question the date answers, shown as the fieldset's legend. */
  legend: ReactNode
  /**
   * The base ID. Defaults to a generated ID. The controls take
   * `<id>-month`, `<id>-day` and `<id>-year`, and the hint and error take
   * `<id>-hint` and `<id>-error`. It is not set on the fieldset.
   */
  id?: string
  /** A format example, shown between the legend and the controls. */
  hint?: ReactNode
  /** Native attributes of the day input. */
  dayProps?: MemorableDateInputProps
  /** Native attributes of the year input. */
  yearProps?: MemorableDateInputProps
  /** Utility classes added after the month control's classes. */
  monthClassName?: string
  /** Utility classes added after the day input's classes. */
  dayClassName?: string
  /** Utility classes added after the year input's classes. */
  yearClassName?: string
  /** Overrides of the default English text. */
  text?: Partial<MemorableDateText>
  /** Refused: the controls are rendered by MemorableDate. */
  children?: never
  /** Refused: the controls are rendered by MemorableDate. */
  dangerouslySetInnerHTML?: never
  ref?: Ref<HTMLFieldSetElement>
}

export type MemorableDateProps = MemorableDateFieldProps &
  (MemorableDateDefaultState | MemorableDateErrorState) &
  (MemorableDateSelectMonth | MemorableDateTextMonth) &
  Omit<
    FieldsetHTMLAttributes<HTMLFieldSetElement>,
    'id' | 'children' | 'dangerouslySetInnerHTML'
  >

type ControlAttributes = Record<string, unknown>

// Drops what MemorableDate owns, so plain JavaScript and spread props cannot
// set it.
function stripOwned(
  attributes: object | undefined,
  owned: readonly string[],
): ControlAttributes {
  const kept: ControlAttributes = {}
  for (const [name, value] of Object.entries(attributes ?? {})) {
    if (!owned.includes(name)) kept[name] = value
  }
  return kept
}

const allParts: readonly MemorableDatePart[] = ['month', 'day', 'year']

const ownedControl = [
  'id',
  'className',
  'children',
  'dangerouslySetInnerHTML',
  'aria-describedby',
  'aria-invalid',
]
const ownedInput = [
  ...ownedControl,
  'type',
  'maxLength',
  'minLength',
  'pattern',
  'inputMode',
]

/**
 * A memorable date: a fieldset with a legend, an optional hint, an optional
 * error message and separate month, day and year controls. React generates the
 * IDs and wires `for`, `aria-describedby` and `aria-invalid`.
 */
export function MemorableDate(props: MemorableDateProps) {
  const generatedId = useId()
  // An empty id would leave every label pointing at nothing.
  const id = props.id || generatedId
  const error = props.state === 'error' ? props.error : undefined
  const description = fieldDescription({ id, hint: props.hint, error })
  const hasError = description.errorId !== undefined
  const text: MemorableDateText = { ...defaultText, ...props.text }
  const monthAsText = props.month === 'text'

  const {
    legend,
    id: _id,
    hint: _hint,
    state: _state,
    error: _error,
    errorParts: _errorParts,
    month: _month,
    monthProps,
    dayProps,
    yearProps,
    monthClassName,
    dayClassName,
    yearClassName,
    text: _text,
    children: _children,
    dangerouslySetInnerHTML: _dangerouslySetInnerHTML,
    ...fieldset
  } = props

  const wrong = (part: MemorableDatePart) =>
    hasError && (props.errorParts ?? allParts).includes(part)
  const wiring = (part: MemorableDatePart) => ({
    'aria-describedby': description['aria-describedby'],
    'aria-invalid': wrong(part) ? (true as const) : undefined,
  })

  // An input with no value of its own renders `value=""`, as the examples do.
  const emptyValue = (attributes: ControlAttributes) =>
    'value' in attributes || 'defaultValue' in attributes
      ? {}
      : { defaultValue: '' }

  const textInput = (
    part: 'month' | 'day' | 'year',
    attributes: object | undefined,
    className: string | undefined,
    length: { minLength?: number; maxLength: number },
  ) => {
    const kept = stripOwned(attributes, ownedInput)
    return (
      <input
        {...kept}
        {...emptyValue(kept)}
        className={mergeClasses(
          'pathable-input',
          wrong(part) ? 'pathable-input--error' : undefined,
          className,
        )}
        type="text"
        id={`${id}-${part}`}
        {...length}
        pattern="[0-9]*"
        inputMode="numeric"
        {...wiring(part)}
      />
    )
  }

  const monthSelect = (
    <select
      {...stripOwned(monthProps, ownedControl)}
      className={mergeClasses(
        'pathable-select',
        wrong('month') ? 'pathable-input--error' : undefined,
        monthClassName,
      )}
      id={`${id}-month`}
      {...wiring('month')}
    >
      <option value="">{text.selectPrompt}</option>
      {text.monthNames.map((name, index) => (
        <option key={index + 1} value={String(index + 1)}>
          {name}
        </option>
      ))}
    </select>
  )

  // The labels, hint and error message are inline elements, so a space between
  // the parts keeps their text apart, as in the HTML examples.
  const field = (
    <FormFieldFieldset {...fieldset}>
      <FormFieldLegend>{legend}</FormFieldLegend>{' '}
      {description.hintId === undefined ? null : (
        <>
          <FormFieldHint id={description.hintId}>
            {props.hint}
          </FormFieldHint>{' '}
        </>
      )}
      {description.errorId === undefined ? null : (
        <>
          <FormFieldErrorMessage id={description.errorId}>
            {error}
          </FormFieldErrorMessage>{' '}
        </>
      )}
      <div className="pathable-memorable-date">
        <div
          className={
            monthAsText
              ? 'pathable-form-group pathable-form-group--month'
              : 'pathable-form-group pathable-form-group--month pathable-form-group--select'
          }
        >
          <FormFieldLabel htmlFor={`${id}-month`}>{text.month}</FormFieldLabel>{' '}
          {monthAsText
            ? textInput('month', monthProps, monthClassName, { maxLength: 2 })
            : monthSelect}
        </div>
        <div className="pathable-form-group pathable-form-group--day">
          <FormFieldLabel htmlFor={`${id}-day`}>{text.day}</FormFieldLabel>{' '}
          {textInput('day', dayProps, dayClassName, { maxLength: 2 })}
        </div>
        <div className="pathable-form-group pathable-form-group--year">
          <FormFieldLabel htmlFor={`${id}-year`}>{text.year}</FormFieldLabel>{' '}
          {textInput('year', yearProps, yearClassName, {
            minLength: 4,
            maxLength: 4,
          })}
        </div>
      </div>
    </FormFieldFieldset>
  )

  return hasError ? <FormFieldGroup error>{field}</FormFieldGroup> : field
}
