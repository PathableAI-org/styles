import type { ReactNode } from 'react'
import '@pathableai/styles/css/shared-form-control.css'
import '@pathableai/styles/css/fieldset.css'

export interface FormFieldFieldsetProps {
  children: ReactNode
}

export function FormFieldFieldset({ children }: FormFieldFieldsetProps) {
  return <fieldset className="pathable-fieldset">{children}</fieldset>
}
