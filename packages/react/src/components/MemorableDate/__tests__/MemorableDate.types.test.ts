import { describe, expectTypeOf, it } from 'vitest'
import type { MemorableDateProps } from '../MemorableDate'

describe('MemorableDateProps types', () => {
  it('rejects an error state without an error message', () => {
    expectTypeOf<{
      legend: string
      state: 'error'
    }>().not.toExtend<MemorableDateProps>()
  })

  it('rejects an error message outside the error state', () => {
    expectTypeOf<{
      legend: string
      error: string
    }>().not.toExtend<MemorableDateProps>()
  })

  it('requires a legend', () => {
    expectTypeOf<object>().not.toExtend<MemorableDateProps>()
  })

  it('refuses an id on each part', () => {
    expectTypeOf<{
      legend: string
      monthProps: { id: string }
    }>().not.toExtend<MemorableDateProps>()
    expectTypeOf<{
      legend: string
      dayProps: { id: string }
    }>().not.toExtend<MemorableDateProps>()
    expectTypeOf<{
      legend: string
      yearProps: { className: string }
    }>().not.toExtend<MemorableDateProps>()
  })

  it('refuses owned attributes on the day input', () => {
    expectTypeOf<{
      legend: string
      dayProps: { 'aria-describedby': string }
    }>().not.toExtend<MemorableDateProps>()
    expectTypeOf<{
      legend: string
      dayProps: { maxLength: number }
    }>().not.toExtend<MemorableDateProps>()
    expectTypeOf<{
      legend: string
      yearProps: { inputMode: 'text' }
    }>().not.toExtend<MemorableDateProps>()
  })

  it('takes select attributes for a select month and input for text', () => {
    expectTypeOf<{
      legend: string
      monthProps: { multiple: boolean }
    }>().toExtend<MemorableDateProps>()
    expectTypeOf<{
      legend: string
      monthProps: { placeholder: string }
    }>().not.toExtend<MemorableDateProps>()
    expectTypeOf<{
      legend: string
      month: 'text'
      monthProps: { placeholder: string }
    }>().toExtend<MemorableDateProps>()
    expectTypeOf<{
      legend: string
      month: 'text'
      monthProps: { maxLength: number }
    }>().not.toExtend<MemorableDateProps>()
    expectTypeOf<{
      legend: string
      month: 'text'
      monthProps: { name: string }
    }>().toExtend<MemorableDateProps>()
  })

  it('allows errorParts only in the error state, with valid part names', () => {
    expectTypeOf<{
      legend: string
      errorParts: readonly ['day']
    }>().not.toExtend<MemorableDateProps>()
    expectTypeOf<{
      legend: string
      state: 'error'
      error: string
      errorParts: readonly ['hour']
    }>().not.toExtend<MemorableDateProps>()
    expectTypeOf<{
      legend: string
      state: 'error'
      error: string
      errorParts: readonly ['day', 'year']
    }>().toExtend<MemorableDateProps>()
  })

  it('accepts valid props', () => {
    expectTypeOf<{
      legend: string
      hint: string
      state: 'error'
      error: string
      dayProps: { name: string }
    }>().toExtend<MemorableDateProps>()
  })
})
