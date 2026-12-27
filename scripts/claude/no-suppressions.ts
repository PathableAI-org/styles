/**
 * Which tool calls add a lint, format or type-check suppression directive.
 * Only text being added counts: a directive that is already in the file, or
 * that the change removes, is not flagged.
 */

import { existsSync, readFileSync } from 'node:fs'
import {
  block,
  HookStreams,
  pass,
  readHookJson,
  runHook,
} from '@pathableai/tooling/claude-code-hook'
import * as Context from 'effect/Context'
import * as Effect from 'effect/Effect'
import * as Layer from 'effect/Layer'
import * as Option from 'effect/Option'
import * as Schema from 'effect/Schema'

// The Effect directive is assembled so that this file's text does not contain
// it: the language service honours it anywhere in a file.
const EFFECT_DIRECTIVE = '@effect-' + 'diagnostics'

const DIRECTIVES = [
  'eslint-disable',
  'stylelint-disable',
  'prettier-ignore',
  'markdownlint-disable',
  '@ts-ignore',
  '@ts-expect-error',
  '@ts-nocheck',
  EFFECT_DIRECTIVE,
]

// A directive only takes effect inside a comment, so require a comment
// opener (`//`, `/*`, `<!--` or `#`) before it on the same line. This keeps
// prose that merely names a directive, such as `eslint-disable` in a doc,
// from being flagged. The exception is below.
const COMMENT_OPENER = String.raw`(?:\/\/|\/\*+|<!--|#)[^\S\r\n]*`

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// The Effect language service honours its directive anywhere in a file's text,
// so outside Markdown it needs no comment opener.
const HONOURED_ANYWHERE = new Set([EFFECT_DIRECTIVE])
const MARKDOWN_FILE = /\.mdx?$/i

// Prefix match, so `eslint-disable` also covers `eslint-disable-next-line`.
const PATTERNS = DIRECTIVES.map((name) => ({
  name,
  inComment: new RegExp(`${COMMENT_OPENER}${escapeRegExp(name)}`, 'g'),
  anywhere: HONOURED_ANYWHERE.has(name)
    ? new RegExp(escapeRegExp(name), 'g')
    : null,
}))

/** The directives that appear more often in `after` than in `before`. */
export function addedDirectives(
  before: string,
  after: string,
  filePath = '',
): Array<string> {
  const markdown = MARKDOWN_FILE.test(filePath)
  return PATTERNS.filter(({ inComment, anywhere }) => {
    const regex = !markdown && anywhere ? anywhere : inComment
    const count = (text: string) => text.match(regex)?.length ?? 0
    return count(after) > count(before)
  }).map(({ name }) => name)
}

/** The text of the files a `Write` replaces. */
export class ExistingFiles extends Context.Service<
  ExistingFiles,
  {
    /** The file's text, or `''` when there is none to read. */
    readonly read: (path: string) => Effect.Effect<string>
  }
>()('styles/claude/ExistingFiles') {
  /** Reads from disk, resolving a relative path against the working directory. */
  static readonly layer = Layer.succeed(
    ExistingFiles,
    ExistingFiles.of({
      read: (path) =>
        Effect.sync(() => {
          try {
            return existsSync(path) ? readFileSync(path, 'utf8') : ''
          } catch {
            return ''
          }
        }),
    }),
  )

  /** Reads from a map of path to text. */
  static readonly layerTest = (files: Readonly<Record<string, string>>) =>
    Layer.succeed(
      ExistingFiles,
      ExistingFiles.of({
        read: (path) => Effect.sync(() => files[path] ?? ''),
      }),
    )
}

// Claude Code sends more than this, and the hook decides on any JSON value, so
// every field is optional and unchecked, and whatever is not an object reads as
// an empty one.
const Payload = Schema.Struct({
  tool_name: Schema.optionalKey(Schema.Unknown),
  tool_input: Schema.optionalKey(Schema.Unknown),
})
const ToolInput = Schema.Struct({
  file_path: Schema.optionalKey(Schema.Unknown),
  content: Schema.optionalKey(Schema.Unknown),
  old_string: Schema.optionalKey(Schema.Unknown),
  new_string: Schema.optionalKey(Schema.Unknown),
  edits: Schema.optionalKey(Schema.Unknown),
})
const Edit = Schema.Struct({
  old_string: Schema.optionalKey(Schema.Unknown),
  new_string: Schema.optionalKey(Schema.Unknown),
})

const decodePayload = Schema.decodeUnknownOption(Payload)
const decodeToolInput = Schema.decodeUnknownOption(ToolInput)
const decodeEdit = Schema.decodeUnknownOption(Edit)

const readPayload = (json: unknown) => {
  const payload = Option.getOrElse(decodePayload(json), () => ({
    tool_name: undefined,
    tool_input: undefined,
  }))
  const input: typeof ToolInput.Type = Option.getOrElse(
    decodeToolInput(payload.tool_input),
    () => ({}),
  )
  return { toolName: payload.tool_name, input }
}

// Any JSON value counts as the text it converts to, an object included.
const asText = (value: unknown): string => String(value)

const textPair = (edit: typeof Edit.Type) => ({
  before: asText(edit.old_string ?? ''),
  after: asText(edit.new_string ?? ''),
})

/** The before and after text of each change a tool call makes. */
const changesFor = Effect.fnUntraced(function* (
  toolName: unknown,
  input: typeof ToolInput.Type,
) {
  switch (toolName) {
    case 'Edit':
      return [textPair(input)]
    case 'MultiEdit':
      return (Array.isArray(input.edits) ? input.edits : []).map((edit) =>
        textPair(Option.getOrElse(decodeEdit(edit), () => ({}))),
      )
    case 'Write': {
      const files = yield* ExistingFiles
      const before = input.file_path
        ? yield* files.read(asText(input.file_path))
        : ''
      return [{ before, after: asText(input.content ?? '') }]
    }
    default:
      return []
  }
})

/** Whether to block the tool call that the hook input `json` describes. */
export const evaluate = Effect.fnUntraced(function* (json: unknown) {
  const { toolName, input } = readPayload(json)
  const filePath = asText(input.file_path ?? '')
  const found = new Set<string>()
  for (const { before, after } of yield* changesFor(toolName, input)) {
    for (const name of addedDirectives(before, after, filePath)) found.add(name)
  }
  const directives = DIRECTIVES.filter((name) => found.has(name))
  return { block: directives.length > 0, directives }
})

/** What the agent reads when its change is blocked. */
export function blockMessage(
  directives: ReadonlyArray<string>,
  filePath?: unknown,
): string {
  return [
    `Blocked: this change adds ${directives.map((d) => `\`${d}\``).join(', ')}${filePath ? ` to ${asText(filePath)}` : ''}.`,
    'This repository does not allow agents to add lint, format or type-check suppressions (see "No check suppressions" in AGENTS.md).',
    'Fix the root cause so the check passes. If you believe the rule itself is wrong, stop and ask a human to decide; do not work around this hook.',
  ].join('\n')
}

const decide = readHookJson.pipe(
  Effect.flatMap((json) =>
    Effect.gen(function* () {
      const result = yield* evaluate(json)
      return result.block
        ? block(
            blockMessage(result.directives, readPayload(json).input.file_path),
          )
        : pass
    }),
  ),
  // Unreadable input: do not block the agent on a hook fault.
  Effect.catchTag('HookInputInvalidJson', () => Effect.succeed(pass)),
)

/** Answers the hook input `input` on this process's streams and exit code. */
export const run = (input: string): Promise<void> =>
  Effect.runPromise(
    runHook(decide).pipe(
      Effect.provide(
        Layer.mergeAll(HookStreams.layer(input), ExistingFiles.layer),
      ),
    ),
  )
