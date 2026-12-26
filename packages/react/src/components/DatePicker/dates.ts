/**
 * The date arithmetic of `DatePicker`. A date is a `Date` at midnight UTC,
 * read and written only through its UTC parts, so no time zone or daylight
 * saving change moves it. Today is the one date read from local time.
 */

/** The date of `year`, the zero-based `month` and `day`; they may overflow. */
export function makeDate(year: number, month: number, day: number): Date {
  const date = new Date(0)
  // Unlike `Date.UTC`, this takes a year below 100 as written.
  date.setUTCFullYear(year, month, day)
  return date
}

/** The date of the calendar parts, or `null` when no such date exists. */
function realDate(year: number, month: number, day: number): Date | null {
  const date = makeDate(year, month - 1, day)
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? date
    : null
}

/** The date a field's text names, as month/day/year, or `null`. */
export function parseFieldDate(text: string): Date | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim())
  if (match === null) return null
  return realDate(Number(match[3]), Number(match[1]), Number(match[2]))
}

/** The date of a `YYYY-MM-DD` string, or `null`. */
export function parseIsoDate(text: string | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text ?? '')
  if (match === null) return null
  return realDate(Number(match[1]), Number(match[2]), Number(match[3]))
}

const pad = (value: number, length = 2) => String(value).padStart(length, '0')

/** The date as `YYYY-MM-DD`. */
export function toIsoDate(date: Date): string {
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

/** The date as the field holds it, `mm/dd/yyyy`. */
export function toFieldDate(date: Date): string {
  return `${pad(date.getUTCMonth() + 1)}/${pad(date.getUTCDate())}/${pad(date.getUTCFullYear(), 4)}`
}

/** The reader's own date today. */
export function today(): Date {
  const now = new Date()
  return makeDate(now.getFullYear(), now.getMonth(), now.getDate())
}

export function addDays(date: Date, days: number): Date {
  return makeDate(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() + days,
  )
}

/** The same day `months` away, or that month's last day when it is shorter. */
export function addMonths(date: Date, months: number): Date {
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth() + months
  const last = makeDate(year, month + 1, 0).getUTCDate()
  return makeDate(year, month, Math.min(date.getUTCDate(), last))
}

/** `date`, moved into the range from `min` to `max`. */
export function clampDate(date: Date, min: Date, max: Date): Date {
  if (date < min) return min
  return date > max ? max : date
}

/** A number that orders dates by month: months since year 0. */
export function monthNumber(date: Date): number {
  return date.getUTCFullYear() * 12 + date.getUTCMonth()
}

const monthFormat = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  timeZone: 'UTC',
})
const weekdayFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  timeZone: 'UTC',
})

/** The English name of the zero-based `month`. */
export function monthName(month: number): string {
  return monthFormat.format(makeDate(2000, month, 1))
}

/** The English name of the date's day of the week. */
export function weekdayName(date: Date): string {
  return weekdayFormat.format(date)
}
