import type { KeyboardEvent } from 'react'
import {
  addDays,
  addMonths,
  clampDate,
  makeDate,
  monthName,
  monthNumber,
  toIsoDate,
  weekdayName,
} from './dates.js'

/** What the open calendar shows: the dates of a month, the months or years. */
export type CalendarView = 'dates' | 'months' | 'years'

/** How many years the year list shows at once. */
const YEARS = 12

/** The cells in a row of the month and year lists. */
const COLUMNS = 3

// 2 January 2000 was a Sunday.
const WEEK = Array.from({ length: 7 }, (_, index) =>
  weekdayName(makeDate(2000, 0, 2 + index)),
)

const range = (from: number, count: number) =>
  Array.from({ length: count }, (_, index) => from + index)

const rows = <Item,>(items: readonly Item[], size: number): Item[][] =>
  range(0, Math.ceil(items.length / size)).map((row) =>
    items.slice(row * size, (row + 1) * size),
  )

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max)

/** The date a key moves to from `date`, or `null` for any other key. */
function dateForKey(key: string, shift: boolean, date: Date): Date | null {
  switch (key) {
    case 'ArrowLeft':
      return addDays(date, -1)
    case 'ArrowRight':
      return addDays(date, 1)
    case 'ArrowUp':
      return addDays(date, -7)
    case 'ArrowDown':
      return addDays(date, 7)
    case 'Home':
      return addDays(date, -date.getUTCDay())
    case 'End':
      return addDays(date, 6 - date.getUTCDay())
    case 'PageUp':
      return addMonths(date, shift ? -12 : -1)
    case 'PageDown':
      return addMonths(date, shift ? 12 : 1)
    default:
      return null
  }
}

/**
 * The index a key moves to in the month or year list, from `index`; the list
 * starts at a multiple of 12, and a page is `page` cells.
 */
function indexForKey(key: string, index: number, page: number): number | null {
  const column = index % COLUMNS
  switch (key) {
    case 'ArrowLeft':
      return index - 1
    case 'ArrowRight':
      return index + 1
    case 'ArrowUp':
      return index - COLUMNS
    case 'ArrowDown':
      return index + COLUMNS
    case 'Home':
      return index - column
    case 'End':
      return index - column + COLUMNS - 1
    case 'PageUp':
      return index - page
    case 'PageDown':
      return index + page
    default:
      return null
  }
}

/** Moves through a grid with the keys `next` knows. */
function onGridKey<Target>(
  next: (key: string, shift: boolean) => Target | null,
  move: (target: Target) => void,
) {
  return (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const target = next(event.key, event.shiftKey)
    if (target === null) return
    event.preventDefault()
    move(target)
  }
}

export type DatePickerCalendarProps = {
  /** The block of the element classes. */
  block: string
  /** The date at the other end of a range, or `null`. */
  rangeDate: Date | null
  view: CalendarView
  /** The date the calendar is on; its month is the one shown. */
  cursor: Date
  /** The month (0 to 11) or year the tab stop of a list is on. */
  pick: number
  /** The date the field holds, or `null`. */
  selected: Date | null
  today: Date
  min: Date
  max: Date
  /** Choose a date: the calendar closes. */
  onChoose: (date: Date) => void
  /** Move to a date from the date grid, which keeps the tab stop focused. */
  onMoveDate: (date: Date) => void
  /** Move to a date from a header button, which keeps focus. */
  onStep: (date: Date) => void
  onShow: (view: 'months' | 'years') => void
  onPickMonth: (month: number) => void
  onPickYear: (year: number) => void
  /** Move the tab stop of a list; `keepFocus` leaves focus on a button. */
  onMovePick: (pick: number, keepFocus: boolean) => void
}

/** The content of the open calendar dialog. */
export function DatePickerCalendar(props: DatePickerCalendarProps) {
  if (props.view === 'months') return <Months {...props} />
  if (props.view === 'years') return <Years {...props} />
  return <Dates {...props} />
}

/**
 * The range modifiers of the date `value` (`YYYY-MM-DD`): the other end of the
 * range, and, once the field holds a date it allows too, the first and last
 * date and the dates between them.
 */
function rangeClasses(
  element: string,
  value: string,
  other: string | null,
  chosen: string | null,
): string {
  if (other === null) return ''
  const names = value === other ? ['range-date'] : []
  if (chosen !== null) {
    const [start, end] = chosen < other ? [chosen, other] : [other, chosen]
    if (value === start) names.push('range-date-start')
    if (value === end) names.push('range-date-end')
    if (value > start && value < end) names.push('within-range')
  }
  return names.map((name) => ` ${element}--${name}`).join('')
}

function Dates({
  block,
  rangeDate,
  cursor,
  selected,
  today,
  min,
  max,
  onChoose,
  onMoveDate,
  onStep,
  onShow,
}: DatePickerCalendarProps) {
  const BLOCK = `${block}__calendar`
  const chosen =
    selected !== null && selected >= min && selected <= max ? selected : null
  const year = cursor.getUTCFullYear()
  const month = cursor.getUTCMonth()
  const first = makeDate(year, month, 1)
  const last = makeDate(year, month + 1, 0)
  const start = addDays(first, -first.getUTCDay())
  const count = first.getUTCDay() + last.getUTCDate() + 6 - last.getUTCDay()
  const days = range(0, count).map((index) => addDays(start, index))
  const atStart = monthNumber(cursor) <= monthNumber(min)
  const atEnd = monthNumber(cursor) >= monthNumber(max)

  const step = (name: string, label: string, months: number) => (
    <div className={`${BLOCK}__cell ${BLOCK}__cell--center-items`}>
      <button
        type="button"
        className={`${BLOCK}__${name}`}
        aria-label={label}
        disabled={months < 0 ? atStart : atEnd}
        onClick={() => {
          onStep(clampDate(addMonths(cursor, months), min, max))
        }}
      />
    </div>
  )

  return (
    <>
      <div className={`${BLOCK}__row`}>
        {step('previous-year', 'Navigate back one year', -12)}
        {step('previous-month', 'Navigate back one month', -1)}
        <div className={`${BLOCK}__cell ${BLOCK}__month-label`}>
          <button
            type="button"
            className={`${BLOCK}__month-selection`}
            aria-label={`${monthName(month)}. Select month`}
            onClick={() => {
              onShow('months')
            }}
          >
            {monthName(month)}
          </button>
          <button
            type="button"
            className={`${BLOCK}__year-selection`}
            aria-label={`${String(year)}. Select year`}
            onClick={() => {
              onShow('years')
            }}
          >
            {year}
          </button>
        </div>
        {step('next-month', 'Navigate forward one month', 1)}
        {step('next-year', 'Navigate forward one year', 12)}
      </div>
      <table
        className={`${BLOCK}__table`}
        role="grid"
        aria-label={`${monthName(month)} ${String(year)}`}
        onKeyDown={onGridKey(
          (key, shift) => dateForKey(key, shift, cursor),
          (date) => {
            onMoveDate(clampDate(date, min, max))
          },
        )}
      >
        <thead>
          <tr>
            {WEEK.map((name) => (
              <th key={name} className={`${BLOCK}__day-of-week`} scope="col">
                <span aria-hidden="true">{name.charAt(0)}</span>
                <span className="pathable-sr-only">{name}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows(days, 7).map((week) => (
            <tr key={toIsoDate(week[0] as Date)}>
              {week.map((date) => {
                const value = toIsoDate(date)
                const shift = monthNumber(date) - monthNumber(cursor)
                const modifier =
                  shift === 0
                    ? ''
                    : ` ${BLOCK}__date--${shift < 0 ? 'previous' : 'next'}-month`
                return (
                  <td key={value} aria-selected={value === isoOf(selected)}>
                    <button
                      type="button"
                      tabIndex={value === toIsoDate(cursor) ? 0 : -1}
                      className={`${BLOCK}__date${modifier}${rangeClasses(`${BLOCK}__date`, value, isoOf(rangeDate), isoOf(chosen))}`}
                      data-value={value}
                      aria-current={
                        value === toIsoDate(today) ? 'date' : undefined
                      }
                      disabled={date < min || date > max}
                      onClick={() => {
                        onChoose(date)
                      }}
                    >
                      {date.getUTCDate()}
                      <span className="pathable-sr-only">
                        {` ${monthName(date.getUTCMonth())} ${String(date.getUTCFullYear())} ${weekdayName(date)}`}
                      </span>
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

const isoOf = (date: Date | null) => (date === null ? null : toIsoDate(date))

function Months({
  block,
  cursor,
  pick,
  min,
  max,
  onPickMonth,
  onMovePick,
}: DatePickerCalendarProps) {
  const year = cursor.getUTCFullYear()
  const BLOCK = `${block}__calendar`
  const from = year === min.getUTCFullYear() ? min.getUTCMonth() : 0
  const to = year === max.getUTCFullYear() ? max.getUTCMonth() : 11
  return (
    <div className={`${BLOCK}__month-picker`}>
      <table
        className={`${BLOCK}__table`}
        role="grid"
        aria-label="Months"
        onKeyDown={onGridKey(
          // A page reaches the first or last month.
          (key) => indexForKey(key, pick, 12),
          (month) => {
            onMovePick(clamp(month, from, to), false)
          },
        )}
      >
        <tbody>
          {rows(range(0, 12), COLUMNS).map((row) => (
            <tr key={row[0]}>
              {row.map((month) => (
                <td key={month} aria-selected={month === cursor.getUTCMonth()}>
                  <button
                    type="button"
                    tabIndex={month === pick ? 0 : -1}
                    className={`${BLOCK}__month`}
                    data-value={month}
                    disabled={month < from || month > to}
                    onClick={() => {
                      onPickMonth(month)
                    }}
                  >
                    {monthName(month)}
                  </button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Years({
  block,
  cursor,
  pick,
  min,
  max,
  onPickYear,
  onMovePick,
}: DatePickerCalendarProps) {
  const BLOCK = `${block}__calendar`
  const from = min.getUTCFullYear()
  const to = max.getUTCFullYear()
  const start = pick - (pick % YEARS)
  const years = range(start, YEARS)

  const chunk = (name: string, label: string, by: number, atEnd: boolean) => (
    <td>
      <button
        type="button"
        className={`${BLOCK}__${name}`}
        aria-label={label}
        disabled={atEnd}
        onClick={() => {
          onMovePick(clamp(pick + by, from, to), true)
        }}
      />
    </td>
  )

  return (
    <div className={`${BLOCK}__year-picker`}>
      <table className={`${BLOCK}__table`} role="none">
        <tbody>
          <tr>
            {chunk(
              'previous-year-chunk',
              'Navigate back 12 years',
              -YEARS,
              start <= from,
            )}
            <td colSpan={COLUMNS}>
              <table
                className={`${BLOCK}__table`}
                role="grid"
                aria-label={`Years ${String(start)} to ${String(start + YEARS - 1)}`}
                onKeyDown={onGridKey(
                  (key) => indexForKey(key, pick, YEARS),
                  (year) => {
                    onMovePick(clamp(year, from, to), false)
                  },
                )}
              >
                <tbody>
                  {rows(years, COLUMNS).map((row) => (
                    <tr key={row[0]}>
                      {row.map((year) => (
                        <td
                          key={year}
                          aria-selected={year === cursor.getUTCFullYear()}
                        >
                          <button
                            type="button"
                            tabIndex={year === pick ? 0 : -1}
                            className={`${BLOCK}__year`}
                            data-value={year}
                            disabled={year < from || year > to}
                            onClick={() => {
                              onPickYear(year)
                            }}
                          >
                            {year}
                          </button>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </td>
            {chunk(
              'next-year-chunk',
              'Navigate forward 12 years',
              YEARS,
              start + YEARS > to,
            )}
          </tr>
        </tbody>
      </table>
    </div>
  )
}
