import { describe, expectTypeOf, it } from 'vitest'
import type { DateRangePickerProps } from '../DateRangePicker'

type Base = { startLabel: 'Start'; endLabel: 'End' }
type Change = (value: string) => void

describe('DateRangePickerProps types', () => {
  it('accepts uncontrolled fields, with or without dates at first', () => {
    expectTypeOf<Base>().toExtend<DateRangePickerProps>()
    expectTypeOf<
      Base & {
        id: 'stay'
        defaultStartValue: '06/10/2026'
        defaultEndValue: '06/18/2026'
        startName: 'from'
        endName: 'to'
        minDate: '2026-06-08'
        maxDate: '2026-07-20'
        invalidMessage: 'Enter a date.'
        disabled: true
        className: 'margin-0'
      }
    >().toExtend<DateRangePickerProps>()
  })

  it('accepts controlled fields, each on its own', () => {
    expectTypeOf<
      Base & { startValue: ''; onStartValueChange: Change }
    >().toExtend<DateRangePickerProps>()
    expectTypeOf<
      Base & { endValue: ''; defaultStartValue: '' }
    >().toExtend<DateRangePickerProps>()
    expectTypeOf<
      Base & { startValue: ''; endValue: ''; onEndValueChange: Change }
    >().toExtend<DateRangePickerProps>()
  })

  it('refuses controlled with uncontrolled on either side', () => {
    expectTypeOf<
      Base & { startValue: ''; defaultStartValue: '' }
    >().not.toExtend<DateRangePickerProps>()
    expectTypeOf<
      Base & { endValue: ''; defaultEndValue: '' }
    >().not.toExtend<DateRangePickerProps>()
  })

  it('refuses the attributes the component generates', () => {
    expectTypeOf<
      Base & { 'aria-controls': 'a' }
    >().not.toExtend<DateRangePickerProps>()
    expectTypeOf<
      Base & { 'aria-expanded': true }
    >().not.toExtend<DateRangePickerProps>()
    expectTypeOf<
      Base & { 'aria-haspopup': 'menu' }
    >().not.toExtend<DateRangePickerProps>()
    expectTypeOf<
      Base & { 'aria-hidden': true }
    >().not.toExtend<DateRangePickerProps>()
    expectTypeOf<
      Base & { 'aria-label': 'a' }
    >().not.toExtend<DateRangePickerProps>()
    expectTypeOf<
      Base & { 'aria-labelledby': 'a' }
    >().not.toExtend<DateRangePickerProps>()
    expectTypeOf<Base & { hidden: true }>().not.toExtend<DateRangePickerProps>()
    expectTypeOf<
      Base & { role: 'group' }
    >().not.toExtend<DateRangePickerProps>()
  })

  it('refuses a missing label', () => {
    expectTypeOf<{ startLabel: 'a' }>().not.toExtend<DateRangePickerProps>()
    expectTypeOf<{ endLabel: 'a' }>().not.toExtend<DateRangePickerProps>()
  })
})
