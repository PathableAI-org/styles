/**
 * Reading front matter values, which are untrusted. A rule or renderer reads a
 * value it needs through these: a value the wrong shape for what is done with
 * it throws a TypeError, as using it would.
 */

/** `value?.[key]`: undefined when `value` is absent. */
export const optionalMember = (value: unknown, key: string): unknown =>
  value === undefined || value === null
    ? undefined
    : Reflect.get(Object(value), key)

/** `value[key]`: throws when `value` is absent. */
export function member(value: unknown, key: string): unknown {
  if (value === undefined || value === null) {
    throw new TypeError(
      `Cannot read properties of ${String(value)} (reading '${key}')`,
    )
  }
  return optionalMember(value, key)
}

/** `value` when it is a string. */
export function textOf(value: unknown): string {
  if (typeof value !== 'string') {
    throw new TypeError(`expected a string; received ${String(value)}`)
  }
  return value
}

/** `value` when it is a list. */
export function arrayOf(value: unknown): ReadonlyArray<unknown> {
  if (!Array.isArray(value)) {
    throw new TypeError(`expected a list; received ${String(value)}`)
  }
  return value
}
