import { useId } from 'react'
import type { InputHTMLAttributes, Ref } from 'react'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import { FormFieldHint } from '../../internal/form-field/hint.js'
import { FormFieldLabel } from '../../internal/form-field/label.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import { DatePickerControl } from './DatePickerControl.js'

/**
 * Attributes the component generates on the field, and `readOnly`, `min` and
 * `max`, which it does not support, so no caller sets them.
 */
const GENERATED = [
  'aria-controls',
  'aria-expanded',
  'aria-haspopup',
  'aria-hidden',
  'aria-label',
  'aria-labelledby',
  'autoComplete',
  'hidden',
  'list',
  'max',
  'min',
  'readOnly',
  'role',
  'type',
] as const

type Generated = (typeof GENERATED)[number]

/** The state props: uncontrolled with `defaultValue`, or controlled with `value`. */
type StateProps = ControllableStateProps<
  {
    /** The field's text at first, when the field holds its own state. */
    defaultValue?: string
    /** The field's text now, when the application holds the state. */
    value?: string
    /** Called with the field's text when the reader types or chooses a date. */
    onValueChange?: (value: string) => void
  },
  'defaultValue',
  'value',
  'onValueChange'
>

export type DatePickerProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  | Generated
  | 'id'
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'value'
  | 'defaultValue'
> &
  RefuseGenerated<Generated> & {
    /** The visible label and the field's accessible name. */
    label: string
    /**
     * The field's ID is `<id>-input`, and the hint's and the calendar's IDs
     * are derived from `id` too. Defaults to a generated ID.
     */
    id?: string
    children?: never
    /** The name the field's text is sent with in a form. */
    name?: string
    /** Disables the field and its button. */
    disabled?: boolean
    /** The first date that can be chosen, as `YYYY-MM-DD`. */
    minDate?: string
    /** The last date that can be chosen, as `YYYY-MM-DD`. */
    maxDate?: string
    /** Utility classes added after the component classes on the input. */
    className?: string
    /** A ref to the input element. */
    ref?: Ref<HTMLInputElement>
  } & StateProps

/**
 * A text field for a date, as `mm/dd/yyyy`, with a calendar to choose it from.
 * The server renders the field with its calendar closed. Once the page
 * hydrates, the button opens the calendar.
 */
export function DatePicker(props: DatePickerProps) {
  const generatedId = useId()
  const {
    label,
    id,
    value,
    defaultValue,
    onValueChange,
    minDate,
    maxDate,
    ref,
    'aria-describedby': describedBy,
    ...rest
  } = props

  // An empty id would leave the references pointing at nothing.
  const baseId = id || generatedId
  const hintId = `${baseId}-hint`

  return (
    <>
      <FormFieldLabel htmlFor={`${baseId}-input`}>{label}</FormFieldLabel>{' '}
      <FormFieldHint id={hintId}>mm/dd/yyyy</FormFieldHint>{' '}
      <DatePickerControl
        attributes={{
          ...stripGenerated(rest, GENERATED),
          'aria-describedby': describedBy ? `${hintId} ${describedBy}` : hintId,
        }}
        id={baseId}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        minDate={minDate}
        maxDate={maxDate}
        ref={ref}
      />
    </>
  )
}
