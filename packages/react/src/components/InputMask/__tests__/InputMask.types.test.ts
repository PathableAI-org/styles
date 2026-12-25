import { describe, expectTypeOf, it } from 'vitest'
import type { InputMaskProps } from '../InputMask'

type Base = { label: 'Phone number'; mask: '___-___-____' }

describe('InputMaskProps types', () => {
  it('accepts an uncontrolled field, with or without a value at first', () => {
    expectTypeOf<Base>().toExtend<InputMaskProps>()
    expectTypeOf<Base & { defaultValue: '555' }>().toExtend<InputMaskProps>()
    expectTypeOf<
      Base & { charset: 'AA-#####'; type: 'tel' }
    >().toExtend<InputMaskProps>()
  })

  it('accepts a controlled field', () => {
    expectTypeOf<
      Base & { value: '555'; onValueChange: (value: string) => void }
    >().toExtend<InputMaskProps>()
  })

  it('refuses value together with defaultValue', () => {
    expectTypeOf<
      Base & { value: '555'; defaultValue: '555' }
    >().not.toExtend<InputMaskProps>()
  })

  it('refuses the attributes the component generates', () => {
    expectTypeOf<
      Base & { 'aria-describedby': 'a' }
    >().not.toExtend<InputMaskProps>()
    expectTypeOf<
      Base & { 'aria-invalid': true }
    >().not.toExtend<InputMaskProps>()
    expectTypeOf<
      Base & { 'aria-labelledby': 'a' }
    >().not.toExtend<InputMaskProps>()
    expectTypeOf<
      Base & { 'aria-hidden': true }
    >().not.toExtend<InputMaskProps>()
    expectTypeOf<Base & { hidden: true }>().not.toExtend<InputMaskProps>()
    expectTypeOf<Base & { maxLength: 3 }>().not.toExtend<InputMaskProps>()
    expectTypeOf<Base & { pattern: 'x' }>().not.toExtend<InputMaskProps>()
    expectTypeOf<Base & { placeholder: 'x' }>().not.toExtend<InputMaskProps>()
    expectTypeOf<Base & { inputMode: 'email' }>().not.toExtend<InputMaskProps>()
  })

  it('refuses a missing label or mask', () => {
    expectTypeOf<{ mask: '___' }>().not.toExtend<InputMaskProps>()
    expectTypeOf<{ label: 'Phone number' }>().not.toExtend<InputMaskProps>()
  })
})
