import { useId } from 'react'
import type { InputHTMLAttributes, Ref } from 'react'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import { FormFieldLabel } from '../../internal/form-field/label.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import { ComboBoxControl } from './ComboBoxControl.js'

/**
 * Attributes the component generates on the field, and `readOnly`, which it
 * does not support, so no caller sets them.
 */
const GENERATED = [
  'aria-activedescendant',
  'aria-autocomplete',
  'aria-controls',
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
    /** The option chosen at first, when the field holds its own state. */
    defaultValue?: string
    /** The option chosen now, when the application holds the state. */
    value?: string
    /** Called with the chosen option, or `''` when the choice is cleared. */
    onValueChange?: (value: string) => void
  },
  'defaultValue',
  'value',
  'onValueChange'
>

export type ComboBoxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  | Generated
  | 'id'
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'value'
  | 'defaultValue'
> &
  RefuseGenerated<Generated> & {
    /**
     * The visible label and the field's accessible name. It also names the
     * status message, as "<label> results".
     */
    label: string
    /** The text of each option, in the order shown. Each must be unique. */
    options: readonly string[]
    /**
     * The field's ID is `<id>-input`, and the label's, the list's and the
     * options' IDs are derived from `id` too. Defaults to a generated ID.
     */
    id?: string
    children?: never
    /** The name the chosen option is sent with in a form. */
    name?: string
    /** Disables the field and its buttons. */
    disabled?: boolean
    /** Utility classes added after the component classes on the input. */
    className?: string
    /** A ref to the input element. */
    ref?: Ref<HTMLInputElement>
  } & StateProps

/**
 * A text field that filters a list of options and takes one of them. The
 * server renders the field with its list closed. Once the page hydrates,
 * typing filters the list, the arrow keys make an option active while focus
 * stays in the field, and Enter or a press chooses it.
 */
export function ComboBox(props: ComboBoxProps) {
  const generatedId = useId()
  const {
    label,
    options,
    id,
    value,
    defaultValue,
    onValueChange,
    ref,
    ...rest
  } = props

  // An empty id would leave the references pointing at nothing.
  const baseId = id || generatedId

  return (
    <>
      <FormFieldLabel htmlFor={`${baseId}-input`} id={`${baseId}-label`}>
        {label}
      </FormFieldLabel>{' '}
      <ComboBoxControl
        attributes={stripGenerated(rest, GENERATED)}
        id={baseId}
        label={label}
        options={options}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        ref={ref}
      />
    </>
  )
}
