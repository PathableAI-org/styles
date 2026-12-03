import { useId } from 'react'
import type { ReactNode, Ref, SelectHTMLAttributes } from 'react'
import '@pathableai/styles/css/shared-form-control.css'
import '@pathableai/styles/css/shared-form-control-box.css'
import '@pathableai/styles/css/shared-input.css'
import '@pathableai/styles/css/select.css'
import { FormFieldErrorMessage } from '../../internal/form-field/error-message.js'
import { fieldDescription } from '../../internal/form-field/field-description.js'
import { FormFieldGroup } from '../../internal/form-field/form-group.js'
import { FormFieldHint } from '../../internal/form-field/hint.js'
import { FormFieldLabel } from '../../internal/form-field/label.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** Text a reader sees: an error message that must be present. */
export type SelectMessage = Exclude<ReactNode, null | undefined | boolean>

/** The state of the Select field. */
export type SelectState = 'default' | 'error'

/** Attributes Select owns, so a consumer cannot pass them to the control. */
type OwnedAttributes =
  | 'id'
  | 'children'
  | 'aria-describedby'
  | 'aria-invalid'
  | 'dangerouslySetInnerHTML'

interface SelectFieldProps {
  /** The visible label and the control's accessible name. */
  label: ReactNode
  /**
   * The control's ID. Defaults to a generated ID; pass one when something
   * else must link to the field. The hint and error IDs are derived from it.
   */
  id?: string
  /** Helper text, shown between the label and the control. */
  hint?: ReactNode
  /** The `<option>` and `<optgroup>` elements, passed to the select. */
  children: ReactNode
  /** Owned by Select: wired from the hint and error. Passing it is refused. */
  'aria-describedby'?: never
  /** Owned by Select: set from the error state. Passing it is refused. */
  'aria-invalid'?: never
  /** Refused: the options are `children`. */
  dangerouslySetInnerHTML?: never
  ref?: Ref<HTMLSelectElement>
}

/** A field with no validation result to show. */
interface SelectDefaultState {
  state?: 'default'
  error?: never
}

/** A field whose value is wrong; the error message is required. */
interface SelectErrorState {
  state: 'error'
  /** What is wrong, shown between the label (and hint) and the control. */
  error: SelectMessage
}

export type SelectProps = SelectFieldProps &
  (SelectDefaultState | SelectErrorState) &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, OwnedAttributes>

/**
 * A select field: the label, an optional hint, an optional error message and
 * the native `<select>`, wrapped in a form group when a hint or an error is
 * shown. React generates the IDs and wires `for`, `aria-describedby` and
 * `aria-invalid`.
 */
export function Select(props: SelectProps) {
  const generatedId = useId()
  // An empty id would leave the label pointing at nothing.
  const id = props.id || generatedId
  const error = props.state === 'error' ? props.error : undefined
  const description = fieldDescription({ id, hint: props.hint, error })
  const hasError = description.errorId !== undefined

  const {
    label: _label,
    id: _id,
    hint: _hint,
    state: _state,
    error: _error,
    'aria-describedby': _ariaDescribedBy,
    'aria-invalid': _ariaInvalid,
    dangerouslySetInnerHTML: _dangerouslySetInnerHTML,
    className,
    children,
    ...attributes
  } = props

  // The label, hint and error message are inline elements, so a space between
  // the parts keeps their text apart, as in the HTML examples.
  const field = (
    <>
      <FormFieldLabel htmlFor={id} error={hasError}>
        {props.label}
      </FormFieldLabel>{' '}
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
      <select
        {...attributes}
        className={mergeClasses(
          'pathable-select',
          hasError ? 'pathable-input--error' : undefined,
          className,
        )}
        id={id}
        aria-invalid={description['aria-invalid']}
        aria-describedby={description['aria-describedby']}
      >
        {children}
      </select>
    </>
  )

  const grouped = description.hintId !== undefined || hasError
  return grouped ? (
    <FormFieldGroup error={hasError}>{field}</FormFieldGroup>
  ) : (
    field
  )
}
