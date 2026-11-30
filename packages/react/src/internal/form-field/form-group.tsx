import type { ReactNode } from 'react'
import '@pathableai/styles/css/form-group.css'

export interface FormFieldGroupProps {
  error?: boolean
  children: ReactNode
}

export function FormFieldGroup({ error, children }: FormFieldGroupProps) {
  const className = error
    ? 'pathable-form-group pathable-form-group--error'
    : 'pathable-form-group'
  return <div className={className}>{children}</div>
}
