/**
 * Helpers for rules written as Effect Schema checks that report messages.
 *
 * Effect runs the checks of a Struct only when every field decodes, so a part
 * that reports all its problems at once puts field shapes and cross-field rules
 * side by side as checks on a schema that accepts anything. A shape that a
 * schema could state alone is a check too, because every problem carries a
 * message written for page authors, in a fixed order.
 */

import { Cause, Exit, Schema, SchemaIssue } from 'effect'

import { isMapping } from './implementations.ts'

/** The messages a rule reports; none when the value meets it. */
export type Messages = ReadonlyArray<string>

const format = SchemaIssue.makeFormatterStandardSchemaV1()

/**
 * Every message of `schema` over `value`, one for each leaf issue, in check
 * order. Throws whatever a check throws, unwrapped.
 */
export const messagesOf = (
  schema: Schema.ConstraintDecoder<unknown>,
  value: unknown,
): Array<string> => {
  const exit = Schema.decodeUnknownExit(schema, { errors: 'all' })(value)
  if (Exit.isSuccess(exit)) return []
  const error = Cause.squash(exit.cause)
  if (!Schema.isSchemaError(error)) throw error
  return format(error.issue).issues.map((issue) => issue.message)
}

/** A check that reports each message `report` returns. */
export const rule = <T = unknown>(report: (value: T) => Messages) =>
  Schema.makeFilter<T>(report)

/** A schema that accepts any value and reports the messages of every check. */
export const rules = (
  first: ReturnType<typeof rule<unknown>>,
  ...rest: Array<ReturnType<typeof rule<unknown>>>
) => Schema.Unknown.check(first, ...rest)

/** A schema that reports `message` for a value `ok` rejects. */
export const expect = (
  ok: (value: unknown) => boolean,
  message: (value: unknown) => string,
) => rules(rule((value) => (ok(value) ? [] : [message(value)])))

const Mapping = Schema.declare(isMapping)

/**
 * A schema for a mapping: `wrong(value)` is the one problem of any other value,
 * and every check runs on a mapping.
 */
export const mappingRules = (
  wrong: (value: unknown) => string,
  first: ReturnType<typeof rule<Record<string, unknown>>>,
  ...rest: Array<ReturnType<typeof rule<Record<string, unknown>>>>
) => {
  const checked = Mapping.check(first, ...rest)
  return rules(
    rule((value) =>
      isMapping(value) ? messagesOf(checked, value) : [wrong(value)],
    ),
  )
}

/** The check of one field of a mapping; an absent field is checked as `undefined`. */
export const field = (key: string, schema: Schema.ConstraintDecoder<unknown>) =>
  rule<Record<string, unknown>>((value) => messagesOf(schema, value[key]))

/** `schema`, for a value that may also be `undefined`. */
export const optional = (schema: Schema.ConstraintDecoder<unknown>) =>
  rules(rule((value) => (value === undefined ? [] : messagesOf(schema, value))))

/** The messages of `item` over each entry of `entries`, holes included. */
export const eachMessages = (
  entries: ReadonlyArray<unknown>,
  item: (index: number) => Schema.ConstraintDecoder<unknown>,
): Array<string> =>
  Array.from(entries).flatMap((entry, index) => messagesOf(item(index), entry))

/** An object with a `safeParse(value)` that says whether `schema` accepts the value. */
export const safeParser = (schema: Schema.ConstraintDecoder<unknown>) => {
  const accepts = Schema.is(schema)
  return {
    safeParse: (value: unknown): { success: boolean } => ({
      success: accepts(value),
    }),
  }
}
