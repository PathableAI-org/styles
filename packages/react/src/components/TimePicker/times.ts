/** The last minute of a day, counted from midnight. */
const LAST_MINUTE = 24 * 60 - 1

/** The minutes from midnight to `time`, "HH:MM", or `fallback` for no time. */
function minutes(time: string | undefined, fallback: number): number {
  const parts = /^(\d{1,2}):(\d{2})$/.exec(time ?? '')
  if (parts === null) return fallback
  return Math.min(Number(parts[1]) * 60 + Number(parts[2]), LAST_MINUTE)
}

/** A time of day as the list shows it, such as "1:00pm". */
function timeText(time: number): string {
  const hour = Math.floor(time / 60)
  const minute = String(time % 60).padStart(2, '0')
  return `${String(hour % 12 || 12)}:${minute}${hour < 12 ? 'am' : 'pm'}`
}

/**
 * The times from `minTime` to `maxTime`, `step` minutes apart. The defaults are
 * those of the USWDS time picker.
 */
export function timeOptions(
  minTime: string | undefined,
  maxTime: string | undefined,
  step: number | undefined,
): readonly string[] {
  const last = minutes(maxTime, LAST_MINUTE)
  // A step of no length would list without end.
  const gap = Math.floor(Math.max(1, step || 30))
  const options: string[] = []
  for (let time = minutes(minTime, 0); time <= last; time += gap) {
    options.push(timeText(time))
  }
  return options
}

/** A time's part of its option's ID: "900-am" for "9:00am". */
export function timeKey(option: string): string {
  return `${option.slice(0, -2).replace(':', '')}-${option.slice(-2)}`
}

/**
 * The times that start with `query`, in any case and with or without one
 * leading zero of the hour. An hour followed by "a" or "p" also takes the times
 * in that hour before or after noon.
 */
export function matchingTimes(
  options: readonly string[],
  query: string,
): readonly string[] {
  const wanted = query.toLowerCase()
  const short = /^(1[0-2]|0?[1-9])([ap])$/.exec(wanted)
  return options.filter(
    (option) =>
      option.startsWith(wanted) ||
      // A "0" alone is not yet an hour.
      (wanted !== '0' &&
        option.indexOf(':') === 1 &&
        `0${option}`.startsWith(wanted)) ||
      (short !== null &&
        option.startsWith(`${String(Number(short[1]))}:`) &&
        option.endsWith(`${String(short[2])}m`)),
  )
}
