import { MemorableDate } from '@pathableai/react'

;<MemorableDate
  legend="Program start date"
  id="memorable-date-error"
  hint="For example: January 19 2026"
  state="error"
  error="Enter a start date that is today or later."
  monthProps={{ name: 'start_date_month', defaultValue: '1' }}
  dayProps={{ name: 'start_date_day', defaultValue: '19' }}
  yearProps={{ name: 'start_date_year', defaultValue: '2025' }}
/>
