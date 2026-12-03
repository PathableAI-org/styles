import { MemorableDate } from '@pathableai/react'

;<MemorableDate
  legend="Credential expiry date"
  id="memorable-date-text-month"
  hint="For example: 4 28 2027"
  month="text"
  monthProps={{ name: 'expiry_month' }}
  dayProps={{ name: 'expiry_day' }}
  yearProps={{ name: 'expiry_year' }}
/>
