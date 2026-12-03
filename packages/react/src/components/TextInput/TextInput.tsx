import { useId } from 'react'
import type {
  InputHTMLAttributes,
  ReactNode,
  Ref,
  TextareaHTMLAttributes,
} from 'react'
import '@pathableai/styles/css/shared-form-control.css'
import '@pathableai/styles/css/shared-form-control-box.css'
import '@pathableai/styles/css/shared-input.css'
import '@pathableai/styles/css/input.css'
import '@pathableai/styles/css/textarea.css'
import { FormFieldErrorMessage } from '../../internal/form-field/error-message.js'
import { fieldDescription } from '../../internal/form-field/field-description.js'
import { FormFieldGroup } from '../../internal/form-field/form-group.js'
import { FormFieldHint } from '../../internal/form-field/hint.js'
import { FormFieldLabel } from '../../internal/form-field/label.js'
import { FormFieldRequiredMarker } from '../../internal/form-field/required-marker.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** Text a reader sees: a hint or an error message that must be present. */
export type TextInputMessage = Exclude<ReactNode, null | undefined | boolean>

/** The width axis of the Text input component page. */
export type TextInputWidth =
  | 'default'
  | '2xs'
  | 'xs'
  | 'sm'
  | 'small'
  | 'md'
  | 'medium'
  | 'lg'
  | 'xl'
  | '2xl'

/** The state axis of the Text input component page. */
export type TextInputState = 'default' | 'error' | 'success'

/** Attributes TextInput owns, so a consumer cannot pass them to the control. */
type OwnedAttributes =
  | 'id'
  | 'children'
  | 'aria-describedby'
  | 'aria-invalid'
  | 'dangerouslySetInnerHTML'

interface TextInputFieldProps {
  /** The visible label and the control's accessible name. */
  label: ReactNode
  /**
   * The control's ID. Defaults to a generated ID; pass one when something
   * else must link to the field. The hint and error IDs are derived from it.
   */
  id?: string
  /** Helper text, shown between the label and the control. */
  hint?: ReactNode
  /**
   * The native `required` attribute. It also adds the visible required marker
   * to the end of the label.
   */
  required?: boolean
  children?: never
  /** Owned by TextInput: wired from the hint and error. Passing it is refused. */
  'aria-describedby'?: never
  /** Owned by TextInput: set from the error state. Passing it is refused. */
  'aria-invalid'?: never
}

/** A field with no validation result to show. */
interface TextInputDefaultState {
  state?: 'default'
  error?: never
}

/** A field whose value is wrong; the error message is required. */
interface TextInputErrorState {
  state: 'error'
  /** What is wrong, shown between the label (and hint) and the control. */
  error: TextInputMessage
}

/** A field whose value passed validation; the hint is the visible confirmation. */
interface TextInputSuccessState {
  state: 'success'
  hint: TextInputMessage
  error?: never
}

/** A single-line `<input class="pathable-input">`. */
export type TextInputSingleLineProps = TextInputFieldProps &
  (TextInputDefaultState | TextInputErrorState | TextInputSuccessState) &
  Omit<InputHTMLAttributes<HTMLInputElement>, OwnedAttributes> & {
    multiline?: false
    /** The width modifier sized to the expected value. */
    width?: TextInputWidth
    ref?: Ref<HTMLInputElement>
  }

/** A multi-line `<textarea class="pathable-textarea">`. */
export type TextInputMultilineProps = TextInputFieldProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, OwnedAttributes> & {
    multiline: true
    state?: 'default'
    error?: never
    width?: never
    ref?: Ref<HTMLTextAreaElement>
  }

export type TextInputProps = TextInputSingleLineProps | TextInputMultilineProps

function inputClassName(
  width: TextInputWidth | undefined,
  state: TextInputState | undefined,
  className: string | undefined,
): string | undefined {
  return mergeClasses(
    'pathable-input',
    width === undefined || width === 'default'
      ? undefined
      : `pathable-input--${width}`,
    state === undefined || state === 'default'
      ? undefined
      : `pathable-input--${state}`,
    className,
  )
}

/**
 * A text field: the label, an optional hint, an optional error message and
 * the control, wrapped in the error form group when the field has an error.
 * React generates the IDs and wires `for`, `aria-describedby` and
 * `aria-invalid`.
 */
export function TextInput(props: TextInputProps) {
  const generatedId = useId()
  // An empty id would leave the label pointing at nothing.
  const id = props.id || generatedId
  const error = props.state === 'error' ? props.error : undefined
  const description = fieldDescription({ id, hint: props.hint, error })
  const hasError = description.errorId !== undefined
  // A state modifier shows only with its text, so colour is never the only cue:
  // the error border with the error message, the success border with the hint.
  const shownState: TextInputState | undefined = hasError
    ? 'error'
    : props.state === 'success' && description.hintId !== undefined
      ? 'success'
      : undefined

  let control: ReactNode
  if (props.multiline) {
    const {
      label: _label,
      id: _id,
      hint: _hint,
      state: _state,
      error: _error,
      width: _width,
      multiline: _multiline,
      'aria-describedby': _ariaDescribedBy,
      'aria-invalid': _ariaInvalid,
      className,
      ...attributes
    } = props
    control = (
      <textarea
        {...attributes}
        className={mergeClasses('pathable-textarea', className)}
        id={id}
        aria-describedby={description['aria-describedby']}
      />
    )
  } else {
    const {
      label: _label,
      id: _id,
      hint: _hint,
      state: _state,
      error: _error,
      width,
      multiline: _multiline,
      'aria-describedby': _ariaDescribedBy,
      'aria-invalid': _ariaInvalid,
      className,
      type = 'text',
      ...attributes
    } = props
    control = (
      <input
        {...attributes}
        className={inputClassName(width, shownState, className)}
        id={id}
        type={type}
        aria-invalid={description['aria-invalid']}
        aria-describedby={description['aria-describedby']}
      />
    )
  }

  // The label, hint and error message are inline elements, so a space between
  // the parts keeps their text apart, as in the HTML examples.
  const field = (
    <>
      <FormFieldLabel htmlFor={id} error={hasError}>
        {props.label}
        {props.required ? (
          <>
            {' '}
            <FormFieldRequiredMarker />
          </>
        ) : null}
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
      {control}
    </>
  )

  return hasError ? <FormFieldGroup error>{field}</FormFieldGroup> : field
}
