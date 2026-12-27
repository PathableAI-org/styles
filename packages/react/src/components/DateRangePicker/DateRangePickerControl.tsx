'use client'

import { useState } from 'react'
import { DatePickerControl } from '../DatePicker/DatePickerControl.js'
import {
  parseFieldDate,
  parseIsoDate,
  toFieldDate,
} from '../DatePicker/dates.js'

/** What the server-safe `DateRangePicker` passes to its client part. */
export type DateRangePickerControlProps = {
  id: string
  startLabel: string
  endLabel: string
  startName?: string | undefined
  endName?: string | undefined
  disabled?: boolean | undefined
  minDate?: string | undefined
  maxDate?: string | undefined
  invalidMessage: string
  startValue?: string | undefined
  defaultStartValue?: string | undefined
  onStartValueChange?: ((value: string) => void) | undefined
  endValue?: string | undefined
  defaultEndValue?: string | undefined
  onEndValueChange?: ((value: string) => void) | undefined
}

const BLOCK = 'pathable-date-range-picker'

/** The hint of both fields: the format, and the limits the application set. */
function hintFor(first: Date | null, last: Date | null): string {
  const format = 'mm/dd/yyyy'
  if (first !== null && last !== null) {
    return first > last
      ? format
      : `${format}, from ${toFieldDate(first)} to ${toFieldDate(last)}`
  }
  if (first !== null) return `${format}, from ${toFieldDate(first)}`
  if (last !== null) return `${format}, up to ${toFieldDate(last)}`
  return format
}

/**
 * Internal client part of `DateRangePicker`, never exported from the package:
 * the two fields. It is client code because each field's text limits the other
 * field's calendar.
 */
export function DateRangePickerControl({
  id,
  startLabel,
  endLabel,
  startName,
  endName,
  disabled,
  minDate,
  maxDate,
  invalidMessage,
  startValue,
  defaultStartValue,
  onStartValueChange,
  endValue,
  defaultEndValue,
  onEndValueChange,
}: DateRangePickerControlProps) {
  // Each field holds its own text and reports it here.
  const [startText, setStartText] = useState(
    () => startValue ?? defaultStartValue ?? '',
  )
  const [endText, setEndText] = useState(
    () => endValue ?? defaultEndValue ?? '',
  )
  // An open calendar is a modal dialog that can lie over the other field, so
  // that field is inert until the calendar closes.
  const [startOpen, setStartOpen] = useState(false)
  const [endOpen, setEndOpen] = useState(false)
  const first = parseIsoDate(minDate)
  const last = parseIsoDate(maxDate)

  /** The date `text` names, when the application's limits allow it. */
  const allowed = (text: string) => {
    const date = parseFieldDate(text)
    if (date === null) return null
    if ((first !== null && date < first) || (last !== null && date > last)) {
      return null
    }
    return date
  }
  const start = allowed(startValue ?? startText)
  const end = allowed(endValue ?? endText)

  const shared = {
    block: BLOCK,
    fieldClass: `${BLOCK}__field`,
    component: 'DateRangePicker',
    hint: hintFor(first, last),
    invalidMessage,
    minDate,
    maxDate,
  }

  return (
    <>
      <div className="pathable-form-group" inert={endOpen}>
        <DatePickerControl
          {...shared}
          onOpenChange={setStartOpen}
          id={`${id}-start`}
          label={startLabel}
          attributes={{ name: startName, disabled }}
          value={startValue}
          defaultValue={defaultStartValue}
          onValueChange={onStartValueChange}
          valueProp="startValue"
          toggleLabel="Toggle start date calendar"
          dialogLabel="Choose start date"
          statusLabel="Start date calendar status"
          before={end}
          rangeDate={end}
          onTextChange={setStartText}
        />
      </div>
      <div className="pathable-form-group" inert={startOpen}>
        <DatePickerControl
          {...shared}
          onOpenChange={setEndOpen}
          id={`${id}-end`}
          label={endLabel}
          attributes={{ name: endName, disabled }}
          value={endValue}
          defaultValue={defaultEndValue}
          onValueChange={onEndValueChange}
          valueProp="endValue"
          reportLimits={false}
          toggleLabel="Toggle end date calendar"
          dialogLabel="Choose end date"
          statusLabel="End date calendar status"
          after={start}
          rangeDate={start}
          onTextChange={setEndText}
        />
      </div>
    </>
  )
}
