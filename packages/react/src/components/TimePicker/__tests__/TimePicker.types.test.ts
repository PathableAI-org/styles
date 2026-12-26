import { describe, expectTypeOf, it } from 'vitest'
import type { TimePickerProps } from '../TimePicker'

type Base = { label: 'Appointment time' }

describe('TimePickerProps types', () => {
  it('accepts an uncontrolled field, with or without a value at first', () => {
    expectTypeOf<Base>().toExtend<TimePickerProps>()
    expectTypeOf<
      Base & {
        defaultValue: '1:00pm'
        minTime: '09:00'
        maxTime: '17:00'
        step: 60
        hint: 'Morning only'
        name: 'time'
        disabled: true
      }
    >().toExtend<TimePickerProps>()
  })

  it('accepts a controlled field', () => {
    expectTypeOf<
      Base & { value: ''; onValueChange: (value: string) => void }
    >().toExtend<TimePickerProps>()
  })

  it('refuses value together with defaultValue', () => {
    expectTypeOf<
      Base & { value: '1:00pm'; defaultValue: '1:00pm' }
    >().not.toExtend<TimePickerProps>()
  })

  it('refuses the attributes the component generates', () => {
    expectTypeOf<
      Base & { 'aria-activedescendant': 'a' }
    >().not.toExtend<TimePickerProps>()
    expectTypeOf<
      Base & { 'aria-autocomplete': 'none' }
    >().not.toExtend<TimePickerProps>()
    expectTypeOf<
      Base & { 'aria-controls': 'a' }
    >().not.toExtend<TimePickerProps>()
    expectTypeOf<
      Base & { 'aria-describedby': 'a' }
    >().not.toExtend<TimePickerProps>()
    expectTypeOf<
      Base & { 'aria-expanded': true }
    >().not.toExtend<TimePickerProps>()
    expectTypeOf<Base & { 'aria-label': 'a' }>().not.toExtend<TimePickerProps>()
    expectTypeOf<
      Base & { 'aria-labelledby': 'a' }
    >().not.toExtend<TimePickerProps>()
    expectTypeOf<
      Base & { 'aria-hidden': true }
    >().not.toExtend<TimePickerProps>()
    expectTypeOf<
      Base & { autoComplete: 'on' }
    >().not.toExtend<TimePickerProps>()
    expectTypeOf<Base & { hidden: true }>().not.toExtend<TimePickerProps>()
    expectTypeOf<Base & { role: 'textbox' }>().not.toExtend<TimePickerProps>()
    expectTypeOf<Base & { type: 'time' }>().not.toExtend<TimePickerProps>()
    expectTypeOf<Base & { list: 'a' }>().not.toExtend<TimePickerProps>()
    expectTypeOf<Base & { readOnly: true }>().not.toExtend<TimePickerProps>()
  })

  it('refuses a missing label', () => {
    expectTypeOf<{ step: 60 }>().not.toExtend<TimePickerProps>()
  })
})
