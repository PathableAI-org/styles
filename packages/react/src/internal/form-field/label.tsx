import type { ReactNode } from 'react'
import '@pathableai/styles/css/label.css'

export interface FormFieldLabelProps {
  htmlFor: string
  error?: boolean
  children: ReactNode
}

export function FormFieldLabel({
  htmlFor,
  error,
  children,
}: FormFieldLabelProps) {
  const className = error
    ? 'pathable-label pathable-label--error'
    : 'pathable-label'
  return (
    <label className={className} htmlFor={htmlFor}>
      {children}
    </label>
  )
}
