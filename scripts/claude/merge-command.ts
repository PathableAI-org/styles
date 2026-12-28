/**
 * Which merge requests run without a permission prompt, for the Bash tool and
 * the GitHub MCP `merge_pull_request` tool.
 *
 * `.claude/settings.json` allows three merge routes without a permission
 * prompt.
 *
 * Bash, pinned merge: the REST merge of one of this repository's pull requests
 * (MERGE_ALLOW_RULE). A `*` in a permission rule matches any characters,
 * spaces included, so that rule on its own would also match other `gh api`
 * writes, such as `.../pulls/1/reviews/2/dismissals -f message=/merge x`. The
 * hook narrows it: every `gh api -X PUT` call on this repository's pull
 * requests in the command that the rule could match must be exactly
 * MERGE_COMMAND, with a 40-character head SHA. Only the start of the command or
 * `&&`, `||`, `;` or a newline may come before it, so no wrapper such as
 * `xargs` or `timeout` and no pipe can add arguments; only the end of the
 * command or a shell operator may come after it.
 *
 * Bash, merge queue: the REST request that adds one of this repository's pull
 * requests to the merge queue (QUEUE_ALLOW_RULE), for when `main` requires a
 * merge queue and rejects the pinned merge. Every `gh api -X PUT` call that
 * rule could match must be exactly QUEUE_COMMAND, with no other argument (no
 * `merge_method`, `commit_title` or `commit_message`) and the same rules for
 * what may come before and after it. The request takes no head SHA, so this
 * route cannot pin the head a person approved; the agent checks the head on
 * GitHub immediately before it.
 *
 * MCP: the tool call must name owner PathableAI-org, repo styles and
 * merge_method squash. The tool takes no head SHA, so this route cannot pin
 * the head a person approved.
 *
 * The hook denies anything else (a hook's deny wins over an allow rule) and
 * tells the agent the exact form; a person runs anything else.
 *
 * The allow rule alone did not get an Auto mode session past Auto mode's
 * classifier, so when the whole Bash command is one exact merge call, or one
 * exact queue call, and nothing else, the hook also returns an explicit
 * `allow` decision. It never allows a compound command, even one whose only
 * `gh api -X PUT` call is an exact form, because an allow covers every part of
 * the command; such a command gets no decision and the permission rules decide.
 * Whether a hook's allow gets past the classifier is not yet known.
 * See docs/engineering/git-workflow.md#merge-timing.
 */

import {
  allow,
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

/** The allow rule in `.claude/settings.json` that this hook narrows. */
export const MERGE_ALLOW_RULE =
  'Bash(gh api -X PUT repos/PathableAI-org/styles/pulls/*/merge *)'

/** The only command form the allow rule may let through. */
export const MERGE_COMMAND =
  'gh api -X PUT repos/PathableAI-org/styles/pulls/<number>/merge -f merge_method=squash -f sha=<head SHA>'

/** The allow rule in `.claude/settings.json` for the merge-queue request. */
export const QUEUE_ALLOW_RULE =
  'Bash(gh api -X PUT repos/PathableAI-org/styles/pulls/*/merge-async *)'

/** The only command form the queue allow rule may let through. */
export const QUEUE_COMMAND =
  'gh api -X PUT repos/PathableAI-org/styles/pulls/<number>/merge-async -f merge_action=merge_queue'

const PREFIX = 'gh api -X PUT repos/PathableAI-org/styles/pulls/'
const ARGS = String.raw`(?: -f merge_method=squash -f sha=[0-9a-f]{40}| -f sha=[0-9a-f]{40} -f merge_method=squash)`
// Both are matched against the text from PREFIX onwards. LOOSE covers every
// command the allow rule could match, whatever the letter case. In STRICT,
// after the arguments only trailing spaces, then the end of the command or a
// shell operator, may follow.
const LOOSE = new RegExp(
  String.raw`^gh api -X PUT repos/PathableAI-org/styles/pulls/.*/merge `,
  'is',
)
const STRICT = new RegExp(
  String.raw`^gh api -X PUT repos/PathableAI-org/styles/pulls/[1-9][0-9]*/merge${ARGS}[ \t]*(?:$|[;&|\n])`,
)
// The whole command, with only spaces or tabs around it, is one exact merge.
const EXACT = new RegExp(
  String.raw`^[ \t]*gh api -X PUT repos/PathableAI-org/styles/pulls/[1-9][0-9]*/merge${ARGS}[ \t]*$`,
)
// The same three patterns for the merge-queue request. QUEUE_LOOSE also
// covers a bare call with no arguments. The permissions documentation says a
// trailing ` *` matches the bare command only when it is the rule's only
// wildcard, which it is not here, so this is defence in depth.
const QUEUE_ARGS = ' -f merge_action=merge_queue'
const QUEUE_LOOSE = new RegExp(
  String.raw`^gh api -X PUT repos/PathableAI-org/styles/pulls/.*/merge-async(?:\s|[;&|]|$)`,
  'is',
)
const QUEUE_STRICT = new RegExp(
  String.raw`^gh api -X PUT repos/PathableAI-org/styles/pulls/[1-9][0-9]*/merge-async${QUEUE_ARGS}[ \t]*(?:$|[;&|\n])`,
)
const QUEUE_EXACT = new RegExp(
  String.raw`^[ \t]*gh api -X PUT repos/PathableAI-org/styles/pulls/[1-9][0-9]*/merge-async${QUEUE_ARGS}[ \t]*$`,
)
// Whether the call's own path, not later text, ends in `/merge-async`; it
// picks which exact form a denial names.
const QUEUE_PATH = new RegExp(
  String.raw`^gh api -X PUT repos/PathableAI-org/styles/pulls/\S*/merge-async(?:\s|$)`,
  'i',
)
// Matched against the text before PREFIX: empty, or ending in `&&`, `||`, `;`
// or a newline that no backslash escapes (a line continuation would join the
// call to a wrapper on the line before), then spaces.
const STARTS = /(?:^|&&|\|\||;|(?<!\\)\n)[ \t]*$/

/** The GitHub MCP merge tool that this hook narrows. */
export const MCP_MERGE_TOOL = 'mcp__github__merge_pull_request'

// Claude Code sends more than this, and the hook decides on any JSON value, so
// every field is optional and unchecked, and whatever is not an object reads as
// an empty one.
const Payload = Schema.Struct({
  tool_name: Schema.optionalKey(Schema.Unknown),
  tool_input: Schema.optionalKey(Schema.Unknown),
})
const BashInput = Schema.Struct({
  command: Schema.optionalKey(Schema.Unknown),
})
const McpMergeInput = Schema.Struct({
  owner: Schema.optionalKey(Schema.Unknown),
  repo: Schema.optionalKey(Schema.Unknown),
  merge_method: Schema.optionalKey(Schema.Unknown),
})

const decodePayload = Schema.decodeUnknownOption(Payload)
const decodeBashInput = Schema.decodeUnknownOption(BashInput)
const decodeMcpMergeInput = Schema.decodeUnknownOption(McpMergeInput)

// Converts any JSON value with `String()`, as the old hook did, objects
// included. An object whose `toString` is not a function makes it throw, as it
// did before.
const asText = (value: unknown): string => String(value)

/**
 * The reason to deny a GitHub MCP merge call with the tool input `input`, or
 * `undefined` when it names this repository and a squash merge.
 */
export function mcpMergeDenial(input: unknown): string | undefined {
  const fields: typeof McpMergeInput.Type = Option.getOrElse(
    decodeMcpMergeInput(input),
    () => ({}),
  )
  const owner = asText(fields.owner ?? '').toLowerCase()
  const repo = asText(fields.repo ?? '').toLowerCase()
  if (
    owner === 'pathableai-org' &&
    repo === 'styles' &&
    fields.merge_method === 'squash'
  )
    return undefined
  return `${MCP_MERGE_TOOL} is allowed without a prompt only with owner PathableAI-org, repo styles and merge_method squash. Use those, or ask a person to merge.`
}

const MERGE_DENIAL = [
  `This \`gh api -X PUT\` call on a pull request is not the exact merge form that ${MERGE_ALLOW_RULE} in .claude/settings.json allows:`,
  `  ${MERGE_COMMAND}`,
  'with the 40-character head SHA, nothing before it but the start of the command, `&&`, `||`, `;` or an unescaped newline, and nothing after it. Use that form, or ask a person to run any other.',
].join('\n')

const QUEUE_DENIAL = [
  `This \`gh api -X PUT\` call on a pull request is not the exact merge-queue form that ${QUEUE_ALLOW_RULE} in .claude/settings.json allows:`,
  `  ${QUEUE_COMMAND}`,
  'with no other argument (no `merge_method`, `commit_title` or `commit_message`), nothing before it but the start of the command, `&&`, `||`, `;` or an unescaped newline, and nothing after it. Use that form, or ask a person to run any other.',
].join('\n')

/**
 * The reason to deny a Bash command, or `undefined` when every
 * `gh api -X PUT` call in it that either allow rule could match is the exact
 * merge form or the exact merge-queue form.
 */
export function mergeCommandDenial(command: unknown): string | undefined {
  const text = asText(command ?? '')
  const lower = text.toLowerCase()
  const prefix = PREFIX.toLowerCase()
  for (
    let at = lower.indexOf(prefix);
    at !== -1;
    at = lower.indexOf(prefix, at + 1)
  ) {
    const rest = text.slice(at)
    const merge = LOOSE.test(rest)
    const queue = QUEUE_LOOSE.test(rest)
    if (!merge && !queue) continue
    // An exact call of either form passes, even when text after it is what
    // makes the other rule match: that text is checked as its own call.
    if (
      STARTS.test(text.slice(0, at)) &&
      (STRICT.test(rest) || QUEUE_STRICT.test(rest))
    )
      continue
    return queue && (!merge || QUEUE_PATH.test(rest))
      ? QUEUE_DENIAL
      : MERGE_DENIAL
  }
  return undefined
}

/** Whether a Bash command is exactly one allowed merge call and nothing else. */
export function isExactMergeCommand(command: unknown): boolean {
  return typeof command === 'string' && EXACT.test(command)
}

/**
 * Whether a Bash command is exactly one allowed merge-queue call and nothing
 * else.
 */
export function isExactQueueCommand(command: unknown): boolean {
  return typeof command === 'string' && QUEUE_EXACT.test(command)
}

/** The reason the hook gives with its allow decision. */
export const ALLOW_REASON = `The command is exactly ${MERGE_COMMAND}, with a 40-character head SHA and nothing else, which ${MERGE_ALLOW_RULE} in .claude/settings.json allows. The agent merges only a pull request that docs/engineering/git-workflow.md#merge-timing lets it merge.`

/** The reason the hook gives with its allow decision for the queue request. */
export const QUEUE_ALLOW_REASON = `The command is exactly ${QUEUE_COMMAND} and nothing else, which ${QUEUE_ALLOW_RULE} in .claude/settings.json allows. This request cannot pin the head SHA, so the agent must first check that the pull request's head on GitHub equals the SHA the approval covers, and enqueues only a pull request that docs/engineering/git-workflow.md#merge-timing lets it merge.`

/** What the hook decides about the hook input `json`. */
function evaluate(json: unknown): HookDecision {
  const payload: typeof Payload.Type = Option.getOrElse(
    decodePayload(json),
    () => ({}),
  )
  let reason: string | undefined
  if (payload.tool_name === 'Bash') {
    const { command }: typeof BashInput.Type = Option.getOrElse(
      decodeBashInput(payload.tool_input),
      () => ({}),
    )
    reason = mergeCommandDenial(command)
    if (reason === undefined && isExactMergeCommand(command))
      return allow(ALLOW_REASON)
    if (reason === undefined && isExactQueueCommand(command))
      return allow(QUEUE_ALLOW_REASON)
  } else if (payload.tool_name === MCP_MERGE_TOOL)
    reason = mcpMergeDenial(payload.tool_input)
  return reason === undefined ? pass : deny(reason)
}

const decodeAnswer = Schema.decodeUnknownSync(
  Schema.fromJsonString(
    Schema.Struct({
      hookSpecificOutput: Schema.Struct({
        hookEventName: Schema.Literal('PreToolUse'),
        permissionDecision: Schema.Literals(['allow', 'deny']),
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
