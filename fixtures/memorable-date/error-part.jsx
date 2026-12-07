import { MemorableDate } from '@pathableai/react'

;<MemorableDate
  legend="Credential expiry date"
  id="memorable-date-error-part"
  hint="For example: 4 28 2027"
  month="text"
  state="error"
  error="Enter a month from 1 to 12."
  errorParts={['month']}
  monthProps={{ name: 'expiry_month', defaultValue: '13' }}
  dayProps={{ name: 'expiry_day', defaultValue: '13' }}
  yearProps={{ name: 'expiry_year', defaultValue: '2027' }}
/>
