import { useId } from 'react'
import type { InputHTMLAttributes, Ref } from 'react'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import { isPresent } from '../../internal/form-field/field-description.js'
import { FormFieldHint } from '../../internal/form-field/hint.js'
import { FormFieldLabel } from '../../internal/form-field/label.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import { TimePickerControl } from './TimePickerControl.js'

/**
 * Attributes the component generates on the field, and `readOnly`, which it
 * does not support, so no caller sets them.
 */
const GENERATED = [
  'aria-activedescendant',
  'aria-autocomplete',
  'aria-controls',
  'aria-describedby',
  'aria-expanded',
  'aria-hidden',
  'aria-label',
  'aria-labelledby',
  'autoComplete',
  'hidden',
  'list',
  'readOnly',
  'role',
  'type',
] as const

type Generated = (typeof GENERATED)[number]

/** The state props: uncontrolled with `defaultValue`, or controlled with `value`. */
type StateProps = ControllableStateProps<
  {
    /** The time chosen at first, such as "1:00pm", when the field holds it. */
    defaultValue?: string
    /** The time chosen now, when the application holds the state. */
    value?: string
    /** Called with the chosen time, or `''` when the choice is cleared. */
    onValueChange?: (value: string) => void
  },
  'defaultValue',
  'value',
  'onValueChange'
>

export type TimePickerProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  | Generated
  | 'id'
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'value'
  | 'defaultValue'
  | 'step'
> &
  RefuseGenerated<Generated> & {
    /**
     * The visible label and the field's accessible name. It also names the
     * status message, as "<label> results".
     */
    label: string
    /** Helper text between the label and the field. */
    hint?: string
    /** The first time listed, "HH:MM" in 24 hours. Defaults to "00:00". */
    minTime?: string
    /** No time after this one is listed. Defaults to "23:59". */
    maxTime?: string
    /** The minutes between two times listed. Defaults to 30. */
    step?: number
    /**
     * The field's ID is `<id>-input`, and the label's, the hint's, the list's
     * and the options' IDs are derived from `id` too. Defaults to a generated
     * ID.
     */
    id?: string
    children?: never
    /** The name the chosen time is sent with in a form. */
    name?: string
    /** Disables the field and its buttons. */
    disabled?: boolean
    /** Utility classes added after the component classes on the input. */
    className?: string
    /** A ref to the input element. */
    ref?: Ref<HTMLInputElement>
  } & StateProps

/**
 * A text field that filters a list of times and takes one of them. The server
 * renders the field with its list closed. Once the page hydrates, typing
 * filters the list to the times that start with the text, the arrow keys make a
 * time active while focus stays in the field, and Enter or a press chooses it.
 */
export function TimePicker(props: TimePickerProps) {
  const generatedId = useId()
  const {
    label,
    hint = 'hh:mm am or pm',
    minTime,
    maxTime,
    step,
    id,
    value,
    defaultValue,
    onValueChange,
    ref,
    ...rest
  } = props

  // An empty id would leave the references pointing at nothing.
  const baseId = id || generatedId
  const hintId = isPresent(hint) ? `${baseId}-hint` : undefined

  return (
    <>
      <FormFieldLabel htmlFor={`${baseId}-input`} id={`${baseId}-label`}>
        {label}
      </FormFieldLabel>{' '}
      {hintId === undefined ? null : (
        <>
          <FormFieldHint id={hintId}>{hint}</FormFieldHint>{' '}
        </>
      )}
      <TimePickerControl
        attributes={{
          ...stripGenerated(rest, GENERATED),
          'aria-describedby': hintId,
        }}
        id={baseId}
        label={label}
        minTime={minTime}
        maxTime={maxTime}
        step={step}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        ref={ref}
      />
    </>
  )
}
