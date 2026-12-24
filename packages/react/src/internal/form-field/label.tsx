import type { ReactNode } from 'react'

export interface FormFieldLabelProps {
  htmlFor: string
  id?: string
  error?: boolean
  children: ReactNode
}

export function FormFieldLabel({
  htmlFor,
  id,
  error,
  children,
}: FormFieldLabelProps) {
  const className = error
    ? 'pathable-label pathable-label--error'
    : 'pathable-label'
  return (
    <label className={className} htmlFor={htmlFor} id={id}>
      {children}
    </label>
  )
}
