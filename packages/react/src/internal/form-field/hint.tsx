import type { ReactNode } from 'react'
import '@pathableai/styles/css/shared-form-control.css'
import '@pathableai/styles/css/hint.css'

export interface FormFieldHintProps {
  id: string
  children: ReactNode
}

export function FormFieldHint({ id, children }: FormFieldHintProps) {
  return (
    <span className="pathable-hint" id={id}>
      {children}
    </span>
  )
}
