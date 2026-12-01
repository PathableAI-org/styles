import type { ReactNode } from 'react'
import '@pathableai/styles/css/legend.css'

export interface FormFieldLegendProps {
  children: ReactNode
}

export function FormFieldLegend({ children }: FormFieldLegendProps) {
  return <legend className="pathable-legend">{children}</legend>
}
