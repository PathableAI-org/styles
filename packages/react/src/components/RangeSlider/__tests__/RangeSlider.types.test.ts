import { describe, expectTypeOf, it } from 'vitest'
import type { RangeSliderProps } from '../RangeSlider'

describe('RangeSliderProps types', () => {
  it('requires a label', () => {
    expectTypeOf<{ name: string }>().not.toExtend<RangeSliderProps>()
  })

  it('accepts valid props', () => {
    expectTypeOf<{ label: string }>().toExtend<RangeSliderProps>()
    expectTypeOf<{
      label: string
      hint: string
      name: string
      min: number
      max: number
      step: number
      defaultValue: number
      disabled: true
      'aria-disabled': true
      'aria-valuetext': string
    }>().toExtend<RangeSliderProps>()
  })

  it('refuses the attributes RangeSlider owns', () => {
    expectTypeOf<{
      label: string
      type: 'text'
    }>().not.toExtend<RangeSliderProps>()
    expectTypeOf<{
      label: string
      'aria-describedby': string
    }>().not.toExtend<RangeSliderProps>()
    expectTypeOf<{
      label: string
      'aria-invalid': boolean | 'true'
    }>().not.toExtend<RangeSliderProps>()
    expectTypeOf<{
      label: string
      dangerouslySetInnerHTML: { __html: string }
    }>().not.toExtend<RangeSliderProps>()
    expectTypeOf<{
      label: string
      children: string
    }>().not.toExtend<RangeSliderProps>()
  })
})
