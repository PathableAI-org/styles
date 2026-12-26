import { describe, expectTypeOf, it } from 'vitest'
import type { DatePickerProps } from '../DatePicker'

type Base = { label: 'Appointment date' }

describe('DatePickerProps types', () => {
  it('accepts an uncontrolled field, with or without a date at first', () => {
    expectTypeOf<Base>().toExtend<DatePickerProps>()
    expectTypeOf<
      Base & {
        defaultValue: '06/15/2026'
        minDate: '2026-06-08'
        maxDate: '2026-07-20'
        name: 'appointment'
        disabled: true
      }
    >().toExtend<DatePickerProps>()
  })

  it('accepts a controlled field', () => {
    expectTypeOf<
      Base & { value: ''; onValueChange: (value: string) => void }
    >().toExtend<DatePickerProps>()
  })

  it('accepts a message for a date the field flags', () => {
    expectTypeOf<
      Base & { invalidMessage: 'Enter the appointment date.' }
    >().toExtend<DatePickerProps>()
    expectTypeOf<DatePickerProps['invalidMessage']>().toEqualTypeOf<
      string | undefined
    >()
  })

  it('refuses value together with defaultValue', () => {
    expectTypeOf<
      Base & { value: '06/15/2026'; defaultValue: '06/15/2026' }
    >().not.toExtend<DatePickerProps>()
  })

  it('refuses the attributes the component generates', () => {
    expectTypeOf<
      Base & { 'aria-controls': 'a' }
    >().not.toExtend<DatePickerProps>()
    expectTypeOf<
      Base & { 'aria-expanded': true }
    >().not.toExtend<DatePickerProps>()
    expectTypeOf<
      Base & { 'aria-haspopup': 'menu' }
    >().not.toExtend<DatePickerProps>()
    expectTypeOf<
      Base & { 'aria-hidden': true }
    >().not.toExtend<DatePickerProps>()
    expectTypeOf<Base & { 'aria-label': 'a' }>().not.toExtend<DatePickerProps>()
    expectTypeOf<
      Base & { 'aria-labelledby': 'a' }
    >().not.toExtend<DatePickerProps>()
    expectTypeOf<
      Base & { autoComplete: 'on' }
    >().not.toExtend<DatePickerProps>()
    expectTypeOf<Base & { hidden: true }>().not.toExtend<DatePickerProps>()
    expectTypeOf<Base & { list: 'a' }>().not.toExtend<DatePickerProps>()
    expectTypeOf<Base & { max: '1' }>().not.toExtend<DatePickerProps>()
    expectTypeOf<Base & { min: '1' }>().not.toExtend<DatePickerProps>()
    expectTypeOf<Base & { readOnly: true }>().not.toExtend<DatePickerProps>()
    expectTypeOf<Base & { role: 'combobox' }>().not.toExtend<DatePickerProps>()
    expectTypeOf<Base & { type: 'date' }>().not.toExtend<DatePickerProps>()
  })

  it('refuses a missing label', () => {
    expectTypeOf<{ id: 'a' }>().not.toExtend<DatePickerProps>()
  })
})
