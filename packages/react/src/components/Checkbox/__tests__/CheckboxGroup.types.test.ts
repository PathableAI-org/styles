import { describe, expectTypeOf, it } from 'vitest'
import type { ReactNode } from 'react'
import type { CheckboxGroupProps } from '../CheckboxGroup'

describe('CheckboxGroupProps types', () => {
  it('requires a legend and children', () => {
    expectTypeOf<{ children: ReactNode }>().not.toExtend<CheckboxGroupProps>()
    expectTypeOf<{ legend: string }>().not.toExtend<CheckboxGroupProps>()
  })

  it('accepts valid props', () => {
    expectTypeOf<{
      legend: string
      children: ReactNode
      className: string
      disabled: true
      name: string
    }>().toExtend<CheckboxGroupProps>()
  })

  it('refuses dangerouslySetInnerHTML', () => {
    expectTypeOf<{
      legend: string
      children: ReactNode
      dangerouslySetInnerHTML: { __html: string }
    }>().not.toExtend<CheckboxGroupProps>()
  })
})
