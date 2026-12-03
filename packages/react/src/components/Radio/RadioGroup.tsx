import type { FieldsetHTMLAttributes, ReactNode, Ref } from 'react'
import { FormFieldFieldset } from '../../internal/form-field/fieldset.js'
import { FormFieldLegend } from '../../internal/form-field/legend.js'
import { FormFieldRequiredMarker } from '../../internal/form-field/required-marker.js'

export type RadioGroupProps = Omit<
  FieldsetHTMLAttributes<HTMLFieldSetElement>,
  'children' | 'dangerouslySetInnerHTML'
> & {
  /** The question the group answers, shown as the fieldset's legend. */
  legend: ReactNode
  /**
   * Adds the visible required marker to the legend. It is not forwarded to the
   * fieldset; mark a `Radio` with native `required` for validation.
   */
  required?: boolean
  /** The `Radio` choices. */
  children: ReactNode
  /** Refused: the legend is `legend` and the choices are `children`. */
  dangerouslySetInnerHTML?: never
  ref?: Ref<HTMLFieldSetElement>
}

/**
 * The fieldset and legend around several `Radio` choices. Native fieldset
 * attributes and `ref` pass through; `className` is added after the component
 * class.
 */
export function RadioGroup({
  legend,
  required,
  children,
  dangerouslySetInnerHTML: _dangerouslySetInnerHTML,
  ...attributes
}: RadioGroupProps) {
  return (
    <FormFieldFieldset {...attributes}>
      <FormFieldLegend>
        {legend}
        {required ? (
          <>
            {' '}
            <FormFieldRequiredMarker />
          </>
        ) : null}
      </FormFieldLegend>
      {children}
    </FormFieldFieldset>
  )
}
