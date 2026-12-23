import { useId } from 'react'
import type {
  InputHTMLAttributes,
  ReactNode,
  Ref,
  TextareaHTMLAttributes,
} from 'react'
import { FormFieldErrorMessage } from '../../internal/form-field/error-message.js'
import {
  fieldDescription,
  isPresent,
} from '../../internal/form-field/field-description.js'
import { FormFieldGroup } from '../../internal/form-field/form-group.js'
import { FormFieldHint } from '../../internal/form-field/hint.js'
import { FormFieldLabel } from '../../internal/form-field/label.js'
import { FormFieldRequiredMarker } from '../../internal/form-field/required-marker.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import { TextInputPasswordToggle } from './TextInputPasswordToggle.js'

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
  // The native `prefix` attribute (RDFa) is not offered: the prop of that name
  // is the decorative affix inside the input group.
  | 'prefix'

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

/** Content shown inside the input group, before or after the input. */
type TextInputAffix =
  | {
      /**
       * Decorative content before the input, such as an icon or a currency
       * symbol. It is hidden from assistive technology, so the label names
       * what it shows. Give a prefix or a suffix, not both.
       */
      prefix?: ReactNode
      suffix?: never
    }
  | {
      /**
       * Decorative content after the input, such as a unit. It is hidden from
       * assistive technology, so the label names what it shows. Give a prefix
       * or a suffix, not both.
       */
      suffix?: ReactNode
      prefix?: never
    }

/** A field without the password toggle takes none of its props. */
type TextInputNoPasswordToggle = {
  passwordToggle?: false
  defaultPasswordShown?: never
  passwordShown?: never
  onPasswordShownChange?: never
}

/**
 * The password show and hide toggle, on a password field with no affix. The
 * shown state is uncontrolled with `defaultPasswordShown`, or controlled with
 * `passwordShown`; the types refuse the two together.
 */
type TextInputPasswordToggleOn = {
  /**
   * Adds a "Show password" toggle button after the password field once the
   * page has hydrated. Before that the field is a plain password field.
   */
  passwordToggle: true
  /** The password toggle needs a password field. */
  type: 'password'
  prefix?: never
  suffix?: never
} & ControllableStateProps<
  {
    /** Whether the password shows at first, once the page has hydrated. Defaults to `false`. */
    defaultPasswordShown?: boolean
    /** Whether the password shows now, when the application holds the state. */
    passwordShown: boolean
    /** Called with the new state each time the toggle is pressed, in both modes. */
    onPasswordShownChange?: (shown: boolean) => void
  },
  'defaultPasswordShown',
  'passwordShown',
  'onPasswordShownChange'
> &
  RefuseGenerated<GeneratedPasswordAttribute>

/** The attributes the password toggle sets on the field. */
type GeneratedPasswordAttribute = 'spellCheck' | 'autoCapitalize'

/** The attributes the password toggle generates, dropped when a caller passes them anyway. */
const GENERATED_PASSWORD_ATTRIBUTES: readonly GeneratedPasswordAttribute[] = [
  'spellCheck',
  'autoCapitalize',
]

/**
 * A single-line `<input class="pathable-input">`, or, with a `prefix` or
 * `suffix`, the input inside a `pathable-input-group`.
 */
export type TextInputSingleLineProps = TextInputFieldProps &
  (TextInputDefaultState | TextInputErrorState | TextInputSuccessState) &
  TextInputAffix &
  Omit<InputHTMLAttributes<HTMLInputElement>, OwnedAttributes> & {
    multiline?: false
    /** The width modifier sized to the expected value. */
    width?: TextInputWidth
    ref?: Ref<HTMLInputElement>
  } & (TextInputNoPasswordToggle | TextInputPasswordToggleOn)

/** A multi-line `<textarea class="pathable-textarea">`. */
export type TextInputMultilineProps = TextInputFieldProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, OwnedAttributes> & {
    multiline: true
    state?: 'default'
    error?: never
    width?: never
    prefix?: never
    suffix?: never
    ref?: Ref<HTMLTextAreaElement>
  } & {
    passwordToggle?: never
    defaultPasswordShown?: never
    passwordShown?: never
    onPasswordShownChange?: never
  }

export type TextInputProps = TextInputSingleLineProps | TextInputMultilineProps

/** An affix shows unless it is empty: undefined, null, a boolean or ''. */
function hasAffix(affix: ReactNode): boolean {
  return isPresent(affix) && affix !== true
}

function modifierClass(
  block: string,
  modifier: TextInputWidth | TextInputState | undefined,
): string | undefined {
  return modifier === undefined || modifier === 'default'
    ? undefined
    : `${block}--${modifier}`
}

function inputClassName(
  width: TextInputWidth | undefined,
  state: TextInputState | undefined,
  className: string | undefined,
): string | undefined {
  return mergeClasses(
    'pathable-input',
    modifierClass('pathable-input', width),
    modifierClass('pathable-input', state),
    className,
  )
}

/**
 * A text field: the label, an optional hint, an optional error message and
 * the control, wrapped in the error form group when the field has an error.
 * React generates the IDs and wires `for`, `aria-describedby` and
 * `aria-invalid`.
 *
 * A `prefix` or `suffix` puts the input in a `pathable-input-group` with the
 * affix inside its border. The group takes the width and state modifiers, and
 * the error field is not wrapped in the error form group.
 *
 * `passwordToggle` on a password field wraps the field in a
 * `pathable-text-input` and renders its client part, which adds the "Show
 * password" toggle once the page has hydrated. Without it, TextInput renders
 * on the server with no client code.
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

  const grouped =
    !props.multiline && (hasAffix(props.prefix) || hasAffix(props.suffix))
  // The toggle needs a password field; an affix, which the types refuse with
  // it, keeps the plain input group.
  const toggled =
    !props.multiline &&
    props.type === 'password' &&
    props.passwordToggle === true &&
    !grouped

  let control: ReactNode
  if (props.multiline) {
    const {
      label: _label,
      id: _id,
      hint: _hint,
      state: _state,
      error: _error,
      width: _width,
      prefix: _prefix,
      suffix: _suffix,
      multiline: _multiline,
      'aria-describedby': _ariaDescribedBy,
      'aria-invalid': _ariaInvalid,
      passwordToggle: _passwordToggle,
      defaultPasswordShown: _defaultPasswordShown,
      passwordShown: _passwordShown,
      onPasswordShownChange: _onPasswordShownChange,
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
      prefix,
      suffix,
      multiline: _multiline,
      'aria-describedby': _ariaDescribedBy,
      'aria-invalid': _ariaInvalid,
      className,
      type = 'text',
      passwordToggle: _passwordToggle,
      defaultPasswordShown,
      passwordShown,
      onPasswordShownChange,
      ...attributes
    } = props
    const input = toggled ? (
      <TextInputPasswordToggle
        {...stripGenerated(attributes, GENERATED_PASSWORD_ATTRIBUTES)}
        className={inputClassName(width, shownState, className)}
        id={id}
        aria-invalid={description['aria-invalid']}
        aria-describedby={description['aria-describedby']}
        defaultShown={defaultPasswordShown}
        shown={passwordShown}
        onShownChange={onPasswordShownChange}
      />
    ) : (
      <input
        {...attributes}
        className={
          grouped
            ? mergeClasses('pathable-input', className)
            : inputClassName(width, shownState, className)
        }
        id={id}
        type={type}
        aria-invalid={description['aria-invalid']}
        aria-describedby={description['aria-describedby']}
      />
    )
    control = grouped ? (
      <div
        className={mergeClasses(
          'pathable-input-group',
          modifierClass('pathable-input-group', width),
          modifierClass('pathable-input-group', shownState),
        )}
      >
        {hasAffix(prefix) ? (
          <div className="pathable-input-prefix" aria-hidden="true">
            {prefix}
          </div>
        ) : null}
        {input}
        {hasAffix(suffix) ? (
          <div className="pathable-input-suffix" aria-hidden="true">
            {suffix}
          </div>
        ) : null}
      </div>
    ) : (
      input
    )
  }

  // The label, hint and error message are inline elements, so a space between
  // the parts keeps their text apart, as in the HTML examples.
  const field = (
    <>
      <FormFieldLabel htmlFor={id} error={hasError && !grouped}>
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

  const result =
    hasError && !grouped ? (
      <FormFieldGroup error>{field}</FormFieldGroup>
    ) : (
      field
    )
  return toggled ? <div className="pathable-text-input">{result}</div> : result
}
