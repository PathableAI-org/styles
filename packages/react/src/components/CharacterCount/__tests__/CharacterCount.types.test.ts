import { describe, expectTypeOf, it } from 'vitest'
import type { CharacterCountProps } from '../CharacterCount'

type Base = { label: 'Preferred name'; maxLength: 20 }

describe('CharacterCountProps types', () => {
  it('accepts an uncontrolled field, with or without a value at first', () => {
    expectTypeOf<Base>().toExtend<CharacterCountProps>()
    expectTypeOf<
      Base & { defaultValue: 'Amara' }
    >().toExtend<CharacterCountProps>()
  })

  it('accepts a controlled field', () => {
    expectTypeOf<
      Base & { value: 'Amara'; onValueChange: (value: string) => void }
    >().toExtend<CharacterCountProps>()
  })

  it('refuses value together with defaultValue', () => {
    expectTypeOf<
      Base & { value: 'Amara'; defaultValue: 'Amara' }
    >().not.toExtend<CharacterCountProps>()
  })

  it('refuses the attributes the component generates', () => {
    expectTypeOf<
      Base & { 'aria-invalid': true }
    >().not.toExtend<CharacterCountProps>()
    expectTypeOf<
      Base & { 'aria-describedby': 'a' }
    >().not.toExtend<CharacterCountProps>()
    expectTypeOf<
      Base & { 'aria-labelledby': 'a' }
    >().not.toExtend<CharacterCountProps>()
    expectTypeOf<
      Base & { 'aria-live': 'off' }
    >().not.toExtend<CharacterCountProps>()
    expectTypeOf<
      Base & { role: 'status' }
    >().not.toExtend<CharacterCountProps>()
  })

  it('refuses a missing label or limit', () => {
    expectTypeOf<{ maxLength: 20 }>().not.toExtend<CharacterCountProps>()
    expectTypeOf<{
      label: 'Preferred name'
    }>().not.toExtend<CharacterCountProps>()
  })
})
