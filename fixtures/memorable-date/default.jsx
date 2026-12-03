import { MemorableDate } from '@pathableai/react'

;<MemorableDate
  legend="Program start date"
  id="memorable-date-default"
  hint="For example: January 19 2026"
  monthProps={{ name: 'start_date_month' }}
  dayProps={{ name: 'start_date_day' }}
  yearProps={{ name: 'start_date_year' }}
/>
