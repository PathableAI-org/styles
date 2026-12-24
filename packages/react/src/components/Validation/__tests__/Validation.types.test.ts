import { describe, expectTypeOf, it } from 'vitest'
import type { ValidationProps } from '../Validation'

type Base = {
  id: string
  label: string
  heading: string
  headingLevel: 3
  requirements: readonly { id: string; label: string; pattern: string }[]
}

describe('ValidationProps types', () => {
  it('accepts either state mode', () => {
    expectTypeOf<Base>().toExtend<ValidationProps>()
    expectTypeOf<Base & { defaultValue: string }>().toExtend<ValidationProps>()
    expectTypeOf<
      Base & { value: string; onValueChange: (value: string) => void }
    >().toExtend<ValidationProps>()
  })

  it('refuses value with defaultValue', () => {
    expectTypeOf<
      Base & { value: string; defaultValue: string }
    >().not.toExtend<ValidationProps>()
  })

  it('refuses each generated attribute', () => {
    expectTypeOf<
      Base & { 'aria-describedby': string }
    >().not.toExtend<ValidationProps>()
    expectTypeOf<
      Base & { 'aria-controls': string }
    >().not.toExtend<ValidationProps>()
    expectTypeOf<
      Base & { 'aria-labelledby': string }
    >().not.toExtend<ValidationProps>()
  })
})
