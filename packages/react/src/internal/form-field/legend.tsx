import type { ReactNode } from 'react'

export interface FormFieldLegendProps {
  children: ReactNode
}

export function FormFieldLegend({ children }: FormFieldLegendProps) {
  return <legend className="pathable-legend">{children}</legend>
}
