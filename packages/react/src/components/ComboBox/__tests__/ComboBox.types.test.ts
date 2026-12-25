import { describe, expectTypeOf, it } from 'vitest'
import type { ComboBoxProps } from '../ComboBox'

type Base = { label: 'Learning pathway'; options: ['Healthcare'] }

describe('ComboBoxProps types', () => {
  it('accepts an uncontrolled field, with or without a value at first', () => {
    expectTypeOf<Base>().toExtend<ComboBoxProps>()
    expectTypeOf<
      Base & { defaultValue: 'Healthcare'; name: 'pathway'; disabled: true }
    >().toExtend<ComboBoxProps>()
  })

  it('accepts a controlled field', () => {
    expectTypeOf<
      Base & { value: ''; onValueChange: (value: string) => void }
    >().toExtend<ComboBoxProps>()
  })

  it('refuses value together with defaultValue', () => {
    expectTypeOf<
      Base & { value: 'Healthcare'; defaultValue: 'Healthcare' }
    >().not.toExtend<ComboBoxProps>()
  })

  it('refuses the attributes the component generates', () => {
    expectTypeOf<
      Base & { 'aria-activedescendant': 'a' }
    >().not.toExtend<ComboBoxProps>()
    expectTypeOf<
      Base & { 'aria-autocomplete': 'none' }
    >().not.toExtend<ComboBoxProps>()
    expectTypeOf<
      Base & { 'aria-controls': 'a' }
    >().not.toExtend<ComboBoxProps>()
    expectTypeOf<
      Base & { 'aria-expanded': true }
    >().not.toExtend<ComboBoxProps>()
    expectTypeOf<Base & { 'aria-label': 'a' }>().not.toExtend<ComboBoxProps>()
    expectTypeOf<
      Base & { 'aria-labelledby': 'a' }
    >().not.toExtend<ComboBoxProps>()
    expectTypeOf<Base & { 'aria-hidden': true }>().not.toExtend<ComboBoxProps>()
    expectTypeOf<Base & { autoComplete: 'on' }>().not.toExtend<ComboBoxProps>()
    expectTypeOf<Base & { hidden: true }>().not.toExtend<ComboBoxProps>()
    expectTypeOf<Base & { role: 'textbox' }>().not.toExtend<ComboBoxProps>()
    expectTypeOf<Base & { type: 'search' }>().not.toExtend<ComboBoxProps>()
    expectTypeOf<Base & { list: 'a' }>().not.toExtend<ComboBoxProps>()
    expectTypeOf<Base & { readOnly: true }>().not.toExtend<ComboBoxProps>()
  })

  it('refuses a missing label or options', () => {
    expectTypeOf<{ options: [] }>().not.toExtend<ComboBoxProps>()
    expectTypeOf<{ label: 'Learning pathway' }>().not.toExtend<ComboBoxProps>()
  })
})
