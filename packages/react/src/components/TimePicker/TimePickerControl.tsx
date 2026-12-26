'use client'

import { useMemo } from 'react'
// The time picker's classes are internal to `@pathableai/styles`: they are in
// no CSS module or bundle, so the component imports their stylesheet itself.
import '@pathableai/styles/dist/internal/time-picker.css'
import {
  FilteredListField,
  type FilteredListFieldProps,
} from '../../internal/filtered-list-field/filtered-list-field.js'
import { matchingTimes, timeKey, timeOptions } from './times.js'

/** What the server-safe `TimePicker` passes to its client part. */
export type TimePickerControlProps = FilteredListFieldProps & {
  minTime: string | undefined
  maxTime: string | undefined
  step: number | undefined
}

/** Internal client part of `TimePicker`, never exported from the package. */
export function TimePickerControl({
  minTime,
  maxTime,
  step,
  ...props
}: TimePickerControlProps) {
  const options = useMemo(
    () => timeOptions(minTime, maxTime, step),
    [minTime, maxTime, step],
  )
  return (
    <FilteredListField
      {...props}
      component="TimePicker"
      block="pathable-time-picker"
      options={options}
      filter={matchingTimes}
      optionKey={timeKey}
    />
  )
}
