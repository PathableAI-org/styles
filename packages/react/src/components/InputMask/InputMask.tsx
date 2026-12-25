import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode, Ref } from 'react'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import { isPresent } from '../../internal/form-field/field-description.js'
import { FormFieldHint } from '../../internal/form-field/hint.js'
import { FormFieldLabel } from '../../internal/form-field/label.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import { InputMaskField } from './InputMaskField.js'

/** Attributes the component generates on the field, so no caller sets them. */
const GENERATED = [
  'aria-describedby',
  'aria-hidden',
  'aria-invalid',
  'aria-labelledby',
  'hidden',
  'inputMode',
  'maxLength',
  'pattern',
  'placeholder',
] as const

type Generated = (typeof GENERATED)[number]

/** The state props: uncontrolled with `defaultValue`, or controlled with `value`. */
type StateProps = ControllableStateProps<
  {
    /** The value at first, when the field holds its own state. */
    defaultValue?: string
    /** The value now, when the application holds the state. */
    value?: string
    /** Called with the new value each time it changes. */
    onValueChange?: (value: string) => void
  },
  'defaultValue',
  'value',
  'onValueChange'
>

export type InputMaskProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  | Generated
  | 'id'
  | 'type'
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'value'
  | 'defaultValue'
  | 'prefix'
> &
  RefuseGenerated<Generated> & {
    /** The visible label and the field's accessible name. */
    label: ReactNode
    /** Helper text, shown between the label and the field. */
    hint?: ReactNode
    /**
     * The field's ID. Defaults to a generated ID. The hint and drawn format
     * IDs are derived from it.
     */
    id?: string
    /**
     * The format as it is shown, such as `___-___-____`. Its length is the
     * value's limit.
     */
    mask: string
    /**
     * What each position of the mask takes, of the same length: `A` a letter,
     * `_`, `#`, `d`, `m`, `y` or `9` (in either case for `d`, `m` and `y`) a
     * digit, and anything else a separator. Defaults to `mask`.
     */
    charset?: string
    /** The input type. */
    type?: 'text' | 'tel'
    children?: never
    /** The name the value is sent with in a form. */
    name?: string
    /** Utility classes added after the component classes on the input. */
    className?: string
    /** A ref to the input element. */
    ref?: Ref<HTMLInputElement>
  } & StateProps

/**
 * A text field for a value of a fixed format. The server renders the field
 * with the format as its placeholder. Once the page hydrates, the format is
 * drawn over the field, separators are inserted as the user types and
 * characters the format does not allow are dropped.
 */
export function InputMask(props: InputMaskProps) {
  const generatedId = useId()
  const {
    label,
    hint,
    id,
    mask,
    charset,
    value,
    defaultValue,
    onValueChange,
    ref,
    ...rest
  } = props

  // An empty id would leave the label pointing at nothing.
  const fieldId = id || generatedId
  const hintId = isPresent(hint) ? `${fieldId}-hint` : undefined

  return (
    <>
      <FormFieldLabel htmlFor={fieldId}>{label}</FormFieldLabel>{' '}
      {hintId === undefined ? null : (
        <>
          <FormFieldHint id={hintId}>{hint}</FormFieldHint>{' '}
        </>
      )}
      <InputMaskField
        attributes={stripGenerated(rest, GENERATED)}
        id={fieldId}
        hintId={hintId}
        mask={mask}
        charset={charset}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        ref={ref}
      />
    </>
  )
}
