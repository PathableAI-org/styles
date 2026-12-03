import type { FieldsetHTMLAttributes, ReactNode, Ref } from 'react'
import { FormFieldFieldset } from '../../internal/form-field/fieldset.js'
import { FormFieldLegend } from '../../internal/form-field/legend.js'

export type RadioGroupProps = Omit<
  FieldsetHTMLAttributes<HTMLFieldSetElement>,
  'children' | 'dangerouslySetInnerHTML'
> & {
  /** The question the group answers, shown as the fieldset's legend. */
  legend: ReactNode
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
  children,
  dangerouslySetInnerHTML: _dangerouslySetInnerHTML,
  ...attributes
}: RadioGroupProps) {
  return (
    <FormFieldFieldset {...attributes}>
      <FormFieldLegend>{legend}</FormFieldLegend>
      {children}
    </FormFieldFieldset>
  )
}
