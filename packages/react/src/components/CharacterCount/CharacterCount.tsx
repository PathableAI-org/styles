import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode, Ref } from 'react'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import { CharacterCountField } from './CharacterCountField.js'

/** Attributes the component generates on the field, so no caller sets them. */
const GENERATED = [
  'aria-describedby',
  'aria-invalid',
  'aria-labelledby',
  'aria-live',
  'role',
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

export type CharacterCountProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  | Generated
  | 'id'
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'maxLength'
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
     * The field's ID. Defaults to a generated ID. The label, hint and limit
     * message IDs are derived from it.
     */
    id?: string
    /** The character limit. */
    maxLength: number
    children?: never
    /** The name the value is sent with in a form. */
    name?: string
    /** Utility classes added after the component classes on the input. */
    className?: string
    /** A ref to the input element. */
    ref?: Ref<HTMLInputElement>
  } & StateProps

/**
 * A text field with a character limit that says how many characters are left.
 * The server renders the field with the browser's own `maxlength` and a
 * visible message stating the limit. Once the page hydrates, the limit is
 * lifted so the reader may type past it, a count and a status region follow
 * what is typed, and the field is marked invalid while the value is too long.
 */
export function CharacterCount(props: CharacterCountProps) {
  const generatedId = useId()
  const {
    label,
    hint,
    id,
    maxLength,
    value,
    defaultValue,
    onValueChange,
    ref,
    ...rest
  } = props

  return (
    <div className="pathable-character-count">
      <CharacterCountField
        attributes={stripGenerated(rest, GENERATED)}
        // An empty id would leave the label pointing at nothing.
        id={id || generatedId}
        label={label}
        hint={hint}
        maxLength={maxLength}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        ref={ref}
      />
    </div>
  )
}
