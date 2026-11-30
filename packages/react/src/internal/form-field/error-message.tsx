import type { ReactNode } from 'react'
import '@pathableai/styles/css/error-message.css'

export interface FormFieldErrorMessageProps {
  id: string
  children: ReactNode
}

export function FormFieldErrorMessage({
  id,
  children,
}: FormFieldErrorMessageProps) {
  return (
    <span className="pathable-error-message" id={id}>
      {children}
    </span>
  )
}
