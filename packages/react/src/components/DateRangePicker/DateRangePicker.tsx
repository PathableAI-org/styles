import { useId } from 'react'
import type { HTMLAttributes } from 'react'
// The date range picker's classes are internal to `@pathableai/styles`: they
// are in no CSS module or bundle, so the component imports their stylesheet
// itself.
import '@pathableai/styles/dist/internal/date-range-picker.css'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'
import { DateRangePickerControl } from './DateRangePickerControl.js'

/** Attributes the component does not take, so no caller sets them. */
const GENERATED = [
  'aria-controls',
  'aria-expanded',
  'aria-haspopup',
  'aria-hidden',
  'aria-label',
  'aria-labelledby',
  'hidden',
  'role',
] as const

type Generated = (typeof GENERATED)[number]

/** The start field's state: `defaultStartValue`, or `startValue`. */
type StartStateProps = ControllableStateProps<
  {
    /** The start field's text at first, when it holds its own state. */
    defaultStartValue?: string
    /** The start field's text now, when the application holds the state. */
    startValue?: string
    /** Called with the start field's text when the reader types or chooses. */
    onStartValueChange?: (value: string) => void
  },
  'defaultStartValue',
  'startValue',
  'onStartValueChange'
>

/** The end field's state: `defaultEndValue`, or `endValue`. */
type EndStateProps = ControllableStateProps<
  {
    /** The end field's text at first, when it holds its own state. */
    defaultEndValue?: string
    /** The end field's text now, when the application holds the state. */
    endValue?: string
    /** Called with the end field's text when the reader types or chooses. */
    onEndValueChange?: (value: string) => void
  },
  'defaultEndValue',
  'endValue',
  'onEndValueChange'
>

export type DateRangePickerProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  Generated | 'id' | 'children' | 'dangerouslySetInnerHTML' | 'defaultValue'
> &
  RefuseGenerated<Generated> & {
    /** The start field's visible label and accessible name. */
    startLabel: string
    /** The end field's visible label and accessible name. */
    endLabel: string
    /**
     * The fields' IDs are `<id>-start-input` and `<id>-end-input`, and the IDs
     * of their hints, error messages and calendars are derived from `id` too.
     * Defaults to a generated ID.
     */
    id?: string
    children?: never
    /** The name the start field's text is sent with in a form. */
    startName?: string
    /** The name the end field's text is sent with in a form. */
    endName?: string
    /** Disables both fields and their buttons. */
    disabled?: boolean
    /** The first date that can be chosen, as `YYYY-MM-DD`. */
    minDate?: string
    /** The last date that can be chosen, as `YYYY-MM-DD`. */
    maxDate?: string
    /**
     * The error message shown under a field while it is flagged: it has lost
     * focus with text that is not a date it allows. Defaults to
     * "Enter a valid date."
     */
    invalidMessage?: string
    /** Utility classes added after the component class on the root element. */
    className?: string
  } & StartStateProps &
  EndStateProps

/**
 * A start date and an end date, each a text field for `mm/dd/yyyy` with a
 * calendar to choose it from, that limit each other: the end date is not before
 * the start date. The server renders both calendars closed. Once the page
 * hydrates, each button opens its calendar.
 */
export function DateRangePicker(props: DateRangePickerProps) {
  const generatedId = useId()
  const {
    startLabel,
    endLabel,
    id,
    startName,
    endName,
    disabled,
    minDate,
    maxDate,
    invalidMessage,
    className,
    startValue,
    defaultStartValue,
    onStartValueChange,
    endValue,
    defaultEndValue,
    onEndValueChange,
    ...rest
  } = props

  return (
    <div
      {...stripGenerated(rest, GENERATED)}
      className={mergeClasses('pathable-date-range-picker', className)}
    >
      <DateRangePickerControl
        // An empty id would leave the references pointing at nothing.
        id={id || generatedId}
        startLabel={startLabel}
        endLabel={endLabel}
        startName={startName}
        endName={endName}
        disabled={disabled}
        minDate={minDate}
        maxDate={maxDate}
        // An empty message would leave the error without text.
        invalidMessage={invalidMessage || 'Enter a valid date.'}
        startValue={startValue}
        defaultStartValue={defaultStartValue}
        onStartValueChange={onStartValueChange}
        endValue={endValue}
        defaultEndValue={defaultEndValue}
        onEndValueChange={onEndValueChange}
      />
    </div>
  )
}
