import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/shared-form-control.css'
import '@pathableai/styles/css/shared-form-control-box.css'
import '@pathableai/styles/css/range.css'
import { fieldDescription } from '../../internal/form-field/field-description.js'
import { FormFieldGroup } from '../../internal/form-field/form-group.js'
import { FormFieldHint } from '../../internal/form-field/hint.js'
import { FormFieldLabel } from '../../internal/form-field/label.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** Attributes RangeSlider owns, so a consumer cannot pass them to the input. */
type OwnedAttributes =
  | 'id'
  | 'type'
  | 'children'
  | 'aria-describedby'
  | 'aria-invalid'
  | 'dangerouslySetInnerHTML'

interface RangeSliderFieldProps {
  /** The visible label and the slider's accessible name. */
  label: ReactNode
  /**
   * The input's ID. Defaults to a generated ID; pass one when something else
   * must link to the field. The hint ID is derived from it.
   */
  id?: string
  /** Helper text, shown between the label and the slider. */
  hint?: ReactNode
  /** Owned by RangeSlider: always a range input. Passing it is refused. */
  type?: never
  /** Refused: an input has no children. */
  children?: never
  /** Owned by RangeSlider: wired from the hint. Passing it is refused. */
  'aria-describedby'?: never
  /** Owned by RangeSlider: the page has no error state. Passing it is refused. */
  'aria-invalid'?: never
  /** Refused: an input has no content. */
  dangerouslySetInnerHTML?: never
  ref?: Ref<HTMLInputElement>
}

export type RangeSliderProps = RangeSliderFieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, OwnedAttributes>

/**
 * A range slider field: the label, an optional hint and the native
 * `<input type="range">`, wrapped in a form group when a hint is shown. React
 * generates the ID and wires `for` and `aria-describedby`.
 */
export function RangeSlider(props: RangeSliderProps) {
  const generatedId = useId()
  // An empty id would leave the label pointing at nothing.
  const id = props.id || generatedId
  const description = fieldDescription({
    id,
    hint: props.hint,
    error: undefined,
  })

  const {
    label: _label,
    id: _id,
    hint: _hint,
    type: _type,
    children: _children,
    'aria-describedby': _ariaDescribedBy,
    'aria-invalid': _ariaInvalid,
    dangerouslySetInnerHTML: _dangerouslySetInnerHTML,
    className,
    ...attributes
  } = props

  // The label and hint are inline elements, so a space between the parts keeps
  // their text apart, as in the HTML examples.
  const field = (
    <>
      <FormFieldLabel htmlFor={id}>{props.label}</FormFieldLabel>{' '}
      {description.hintId === undefined ? null : (
        <>
          <FormFieldHint id={description.hintId}>
            {props.hint}
          </FormFieldHint>{' '}
        </>
      )}
      <input
        {...attributes}
        type="range"
        className={mergeClasses('pathable-range', className)}
        id={id}
        aria-describedby={description['aria-describedby']}
      />
    </>
  )

  return description.hintId === undefined ? (
    field
  ) : (
    <FormFieldGroup>{field}</FormFieldGroup>
  )
}
