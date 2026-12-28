/**
 * Which tool calls would add the `oracle-approved` label.
 *
 * Only a person may add it: the Oracle guard job of CI Full
 * (.github/workflows/ci-full.yml) passes a pull request that changes the
 * behaviour oracle and behaviour code together only when a person added the
 * label after the latest push. The hook denies every agent route to adding it
 * that Claude Code can see:
 *
 * Bash: a command that names `oracle-approved` (any letter case) and also
 * invokes `gh`, `curl` or `wget`, or names `api.github.com` or `octokit`.
 * Plain reads such as `grep oracle-approved file` pass.
 *
 * MCP: a tool whose name contains `github` and whose input names
 * `oracle-approved` in a `labels`, `label` or `name` field, as a string or an
 * array. A pull request body that merely mentions the label is not a label
 * route.
 *
 * The hook binds only Claude Code. Codex, OpenCode, Cursor and people are not
 * bound by it; the guard's own check, that a person (not a bot) added the
 * label, is what holds for them. See .agents/guardrails.md.
 */

import {
  deny,
  type HookDecision,
  HookStreams,
  pass,
  readHookJson,
  runHook,
  toHookOutput,
} from '@pathableai/tooling/claude-code-hook'
// Sub-path imports: a hook starts on every Bash call, and loading the `effect`
// barrel adds to that start-up time.
import * as Effect from 'effect/Effect'
import * as Option from 'effect/Option'
import * as Schema from 'effect/Schema'

/** The label only a person may add. */
export const APPROVED_LABEL = 'oracle-approved'

const REASON = `Only a person may add the \`${APPROVED_LABEL}\` label. Ask a person to add it after reviewing the oracle change (.agents/guardrails.md). When the command only mentions the label in prose (a pull request or issue body, a comment), put that text in a file and pass it with \`-F body=@<file>\`.`

const NAMES_LABEL = new RegExp(APPROVED_LABEL, 'i')
const GITHUB_ROUTE =
  /(?:^|[\s;&|()`'"=])(?:gh|curl|wget)(?=[\s;&|()`'"]|$)|api\.github\.com|octokit/i

// Claude Code sends more than this, and the hook decides on any JSON value, so
// every field is optional and unchecked, and whatever is not an object reads as
// an empty one.
const Payload = Schema.Struct({
  tool_name: Schema.optionalKey(Schema.Unknown),
  tool_input: Schema.optionalKey(Schema.Unknown),
})
const ToolInput = Schema.Struct({
  command: Schema.optionalKey(Schema.Unknown),
  labels: Schema.optionalKey(Schema.Unknown),
  label: Schema.optionalKey(Schema.Unknown),
  name: Schema.optionalKey(Schema.Unknown),
})

const decodePayload = Schema.decodeUnknownOption(Payload)
const decodeToolInput = Schema.decodeUnknownOption(ToolInput)

const readToolInput = (input: unknown): typeof ToolInput.Type =>
  Option.getOrElse(decodeToolInput(input), () => ({}))

// Converts any JSON value with `String()`, as the old hook did, objects
// included. An object whose `toString` is not a function makes it throw, as it
// did before.
const asText = (value: unknown): string => String(value)

/** The reason to deny a Bash command, or `undefined`. */
export function bashDenial(command: unknown): string | undefined {
  const text = asText(command ?? '')
  if (NAMES_LABEL.test(text) && GITHUB_ROUTE.test(text)) return REASON
  return undefined
}

// Whether `value` is a string naming the label, or an array that holds one at
// any depth. It walks with its own stack rather than recursing, so no nesting
// depth can overflow the call stack and crash the hook, which would let the
// call through.
const namesLabel = (value: unknown): boolean => {
  const pending: Array<unknown> = [value]
  while (pending.length > 0) {
    const next = pending.pop()
    if (Array.isArray(next)) pending.push(...(next as Array<unknown>))
    else if (typeof next === 'string' && NAMES_LABEL.test(next)) return true
  }
  return false
}

/** The reason to deny a GitHub MCP tool call, or `undefined`. */
export function mcpDenial(tool: string, input: unknown): string | undefined {
  if (!/^mcp__/.test(tool) || !/github/i.test(tool)) return undefined
  const fields = readToolInput(input)
  for (const field of ['labels', 'label', 'name'] as const)
    if (namesLabel(fields[field])) return REASON
  return undefined
}

/** What the hook decides about the hook input `json`. */
function evaluate(json: unknown): HookDecision {
  const payload: typeof Payload.Type = Option.getOrElse(
    decodePayload(json),
    () => ({}),
  )
  const tool = asText(payload.tool_name ?? '')
  const reason =
    tool === 'Bash'
      ? bashDenial(readToolInput(payload.tool_input).command)
      : mcpDenial(tool, payload.tool_input)
  return reason === undefined ? pass : deny(reason)
}

const decodeAnswer = Schema.decodeUnknownSync(
  Schema.fromJsonString(
    Schema.Struct({
      hookSpecificOutput: Schema.Struct({
        hookEventName: Schema.Literal('PreToolUse'),
        permissionDecision: Schema.Literal('deny'),
        permissionDecisionReason: Schema.String,
      }),
    }),
  ),
  // A key this schema does not name fails the decode instead of being dropped.
  { onExcessProperty: 'error' },
)

/**
 * The hook's answer to a PreToolUse payload, in the shape Claude Code reads, or
 * `undefined` to leave the decision to the permission rules.
 *
 * @internal
 */
export function hookOutput(payload: unknown) {
  const { stdout } = toHookOutput(evaluate(payload))
  return stdout === '' ? undefined : decodeAnswer(stdout)
}

const decide = readHookJson.pipe(
  Effect.map((json) => evaluate(json)),
  // Unreadable input: leave the decision to the permission rules.
  Effect.catchTag('HookInputInvalidJson', () => Effect.succeed(pass)),
)

/** Answers the hook input `input` on this process's streams and exit code. */
export const run = (input: string): Promise<void> =>
  Effect.runPromise(
    runHook(decide).pipe(Effect.provide(HookStreams.layer(input))),
  )
