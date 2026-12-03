import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/shared-form-control.css'
import '@pathableai/styles/css/checkbox.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The look of a Checkbox choice. */
export type CheckboxVariant = 'default' | 'tile'

/** Attributes Checkbox owns, so a consumer cannot pass them to the input. */
type OwnedAttributes = 'type' | 'children' | 'dangerouslySetInnerHTML'

interface CheckboxFieldProps {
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
  variant?: CheckboxVariant
  /**
   * Draws the dash by rendering `data-indeterminate`. It does not set the
   * input's `indeterminate` property: the application does that in script.
   */
  indeterminate?: boolean
  /** Refused: the input is always a checkbox. */
  type?: never
  /** Refused: the label is `label`. */
  children?: never
  /** Refused: the label is `label`. */
  dangerouslySetInnerHTML?: never
  ref?: Ref<HTMLInputElement>
}

export type CheckboxProps = CheckboxFieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, OwnedAttributes>

/**
 * One checkbox with its label: the wrapper, the native
 * `<input type="checkbox">` and the `<label>` that follows it. React
 * generates the `id` unless one is passed and wires the label's `for`.
 * Native input attributes and `ref` go to the input; `className` is added
 * after the component classes.
 */
export function Checkbox(props: CheckboxProps) {
  const generatedId = useId()
  // An empty id would leave the label pointing at nothing.
  const id = props.id || generatedId

  const {
    label,
    description,
    id: _id,
    variant,
    indeterminate,
    type: _type,
    children: _children,
    dangerouslySetInnerHTML: _dangerouslySetInnerHTML,
    className,
    ...attributes
  } = props

  return (
    // `data-indeterminate` is written after the spread, so one passed by a
    // plain-JS or spread caller reaches the DOM only through `indeterminate`.
    <div className="pathable-checkbox">
      <input
        {...attributes}
        data-indeterminate={indeterminate ? '' : undefined}
        className={mergeClasses(
          'pathable-checkbox__input',
          variant === 'tile' ? 'pathable-checkbox__input--tile' : undefined,
          className,
        )}
        id={id}
        type="checkbox"
      />
      <label className="pathable-checkbox__label" htmlFor={id}>
        {label}
        {description === undefined || description === null ? null : (
          <>
            {' '}
            <span className="pathable-checkbox__label-description">
              {description}
            </span>
          </>
        )}
      </label>
    </div>
  )
}
