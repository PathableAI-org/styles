import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/shared-form-control.css'
import '@pathableai/styles/css/radio.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The look of a Radio choice. */
export type RadioVariant = 'default' | 'tile'

/** Attributes Radio owns, so a consumer cannot pass them to the input. */
type OwnedAttributes = 'type' | 'children' | 'dangerouslySetInnerHTML'

interface RadioFieldProps {
  /** The visible label and the input's accessible name. */
  label: ReactNode
  /** An optional line of extra text inside the label, below the label text. */
  description?: ReactNode
  /**
   * The input's ID, which the label's `for` points at. Defaults to a
   * generated ID; a passed ID must be unique on the page.
   */
  id?: string
  /** `tile` draws the choice in a bordered box. Use it on every choice in a group. */
  variant?: RadioVariant
  /** Refused: the input is always a radio button. */
  type?: never
  /** Refused: the label is `label`. */
  children?: never
  /** Refused: the label is `label`. */
  dangerouslySetInnerHTML?: never
  ref?: Ref<HTMLInputElement>
}

export type RadioProps = RadioFieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, OwnedAttributes>

/**
 * One radio button with its label: the wrapper, the native
 * `<input type="radio">` and the `<label>` that follows it. React generates
 * the `id` unless one is passed and wires the label's `for`. Native input
 * attributes and `ref` go to the input; `className` is added after the
 * component classes. Put every choice of a question in a `RadioGroup` and
 * give them one `name`.
 */
export function Radio(props: RadioProps) {
  const generatedId = useId()
  // An empty id would leave the label pointing at nothing.
  const id = props.id || generatedId

  const {
    label,
    description,
    id: _id,
    variant,
    type: _type,
    children: _children,
    dangerouslySetInnerHTML: _dangerouslySetInnerHTML,
    className,
    ...attributes
  } = props

  return (
    <div className="pathable-radio">
      <input
        {...attributes}
        className={mergeClasses(
          'pathable-radio__input',
          variant === 'tile' ? 'pathable-radio__input--tile' : undefined,
          className,
        )}
        id={id}
        type="radio"
      />
      <label className="pathable-radio__label" htmlFor={id}>
        {label}
        {description === undefined || description === null ? null : (
          <>
            {' '}
            <span className="pathable-radio__label-description">
              {description}
            </span>
          </>
        )}
      </label>
    </div>
  )
}
