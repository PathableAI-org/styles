import { describe, expectTypeOf, it } from 'vitest'
import type { ReactNode } from 'react'
import type { RadioGroupProps } from '../RadioGroup'

describe('RadioGroupProps types', () => {
  it('requires a legend and children', () => {
    expectTypeOf<{ children: ReactNode }>().not.toExtend<RadioGroupProps>()
    expectTypeOf<{ legend: string }>().not.toExtend<RadioGroupProps>()
  })

  it('accepts valid props', () => {
    expectTypeOf<{
      legend: string
      children: ReactNode
      className: string
      disabled: true
      name: string
      required: true
    }>().toExtend<RadioGroupProps>()
  })

  it('refuses dangerouslySetInnerHTML', () => {
    expectTypeOf<{
      legend: string
      children: ReactNode
      dangerouslySetInnerHTML: { __html: string }
    }>().not.toExtend<RadioGroupProps>()
  })
})
