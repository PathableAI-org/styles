import type { FormHTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/form.css'
import { FormFieldRequiredMarker } from '../../internal/form-field/required-marker.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

export type FormProps = FormHTMLAttributes<HTMLFormElement> & {
  /** The fields and the submit button. */
  children?: ReactNode
  /**
   * Renders the note that explains the required marker, as the form's first
   * child. Set it when any field in the form is required.
   */
  requiredNote?: boolean
  ref?: Ref<HTMLFormElement>
}

/**
 * The `<form class="pathable-form">` container. Native form attributes and
 * `ref` pass through; `className` is added after the component class.
 */
export function Form({
  children,
  className,
  requiredNote = false,
  ...attributes
}: FormProps) {
  return (
    <form {...attributes} className={mergeClasses('pathable-form', className)}>
      {requiredNote ? (
        <p>
          Required fields are marked with an asterisk (
          <FormFieldRequiredMarker />
          ).
        </p>
      ) : null}
      {children}
    </form>
  )
}
