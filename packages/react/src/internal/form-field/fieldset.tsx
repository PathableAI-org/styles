import type { FieldsetHTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/shared-form-control.css'
import '@pathableai/styles/css/fieldset.css'
import { mergeClasses } from '../resolvers/mergeClasses.js'

export interface FormFieldFieldsetProps extends Omit<
  FieldsetHTMLAttributes<HTMLFieldSetElement>,
  'children'
> {
  children: ReactNode
  ref?: Ref<HTMLFieldSetElement>
}

export function FormFieldFieldset({
  children,
  className,
  ...attributes
}: FormFieldFieldsetProps) {
  return (
    <fieldset
      {...attributes}
      className={mergeClasses('pathable-fieldset', className)}
    >
      {children}
    </fieldset>
  )
}
