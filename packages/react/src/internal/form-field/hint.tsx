import type { ReactNode } from 'react'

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
