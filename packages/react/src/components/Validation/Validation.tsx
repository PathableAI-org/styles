import type { HTMLAttributes, Ref } from 'react'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import {
  ValidationField,
  type ValidationFieldProps,
} from './ValidationField.js'

/**
 * Attributes the component generates on its field and its parts, dropped when a
 * caller passes them anyway.
 */
const GENERATED = [
  'aria-describedby',
  'aria-controls',
  'aria-labelledby',
] as const

/** The state props: uncontrolled with `defaultValue`, or controlled with `value`. */
type StateProps = ControllableStateProps<
  {
    /** The value at first, when the component holds its own value. */
    defaultValue?: string
    /** The value now, when the application holds it. */
    value?: string
    /** Called with the new value each time the value changes. */
    onValueChange?: (value: string) => void
  },
  'defaultValue',
  'value',
  'onValueChange'
>

export type ValidationProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'defaultValue'
  | 'id'
  | (typeof GENERATED)[number]
> &
  RefuseGenerated<(typeof GENERATED)[number]> &
  Pick<
    ValidationFieldProps,
    | 'id'
    | 'label'
    | 'hint'
    | 'name'
    | 'heading'
    | 'headingLevel'
    | 'requirements'
  > &
  StateProps & {
    /** Added after the component class on the wrapper. */
    className?: string
    ref?: Ref<HTMLDivElement>
  }

/**
 * A text field with a checklist that shows which requirements its value meets.
 * On the server, and before hydration, it is the field and a plain list of the
 * requirements. It generates the field's ARIA relationships and the IDs derived
 * from `id`.
 */
export function Validation({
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
  className,
  ...rest
}: ValidationProps) {
  const attributes = stripGenerated(rest, [
    ...GENERATED,
    'children',
    'dangerouslySetInnerHTML',
  ]) as HTMLAttributes<HTMLDivElement> & { ref?: Ref<HTMLDivElement> }

  return (
    <div
      {...attributes}
      className={mergeClasses('pathable-validation', className)}
    >
      <ValidationField
        id={id}
        label={label}
        hint={hint}
        name={name}
        heading={heading}
        headingLevel={headingLevel}
        requirements={requirements}
        defaultValue={defaultValue}
        value={value}
        onValueChange={onValueChange}
      />
    </div>
  )
}
