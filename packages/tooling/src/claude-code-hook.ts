/**
 * Claude Code command hooks: decoding the input, deciding, and answering on the
 * hook's streams and exit code.
 */

// Sub-path imports only: a hook starts on every tool call, and loading the
// `effect` barrel adds to that start-up time.
import * as Context from 'effect/Context'
import * as Effect from 'effect/Effect'
import * as Layer from 'effect/Layer'
import * as Ref from 'effect/Ref'
import * as Schema from 'effect/Schema'

const commonFields = {
  session_id: Schema.String,
  transcript_path: Schema.optionalKey(Schema.String),
  cwd: Schema.String,
  permission_mode: Schema.optionalKey(Schema.String),
  tool_name: Schema.String,
  tool_input: Schema.Unknown,
  tool_use_id: Schema.optionalKey(Schema.String),
}

/** The input of a `PreToolUse`, `PostToolUse` or `PostToolUseFailure` hook. */
export const HookEvent = Schema.Union([
  Schema.Struct({
    ...commonFields,
    hook_event_name: Schema.Literal('PreToolUse'),
  }),
  Schema.Struct({
    ...commonFields,
    hook_event_name: Schema.Literal('PostToolUse'),
    tool_response: Schema.Unknown,
  }),
  Schema.Struct({
    ...commonFields,
    hook_event_name: Schema.Literal('PostToolUseFailure'),
    error: Schema.String,
    is_interrupt: Schema.optionalKey(Schema.Boolean),
  }),
])

/** A decoded hook input, told apart by `hook_event_name`. */
export type HookEvent = typeof HookEvent.Type

/** The hook's input is not JSON. */
export class HookInputInvalidJson extends Schema.TaggedError<HookInputInvalidJson>()(
  'HookInputInvalidJson',
  { cause: Schema.Defect() },
) {
  override get message(): string {
    return `The hook input is not JSON: ${String(this.cause)}`
  }
}

/** The hook's input is JSON but not an event this module knows. */
export class HookInputDecodeError extends Schema.TaggedError<HookInputDecodeError>()(
  'HookInputDecodeError',
  { cause: Schema.Defect() },
) {
  override get message(): string {
    return `The hook input is not a tool-use event: ${String(this.cause)}`
  }
}

/** What a hook decides about a tool call. */
export type HookDecision =
  /** Says nothing, so Claude Code goes on as it would without the hook. */
  | { readonly _tag: 'Pass' }
  /** Asks the person before the call runs. Only for `PreToolUse`. */
  | { readonly _tag: 'Ask'; readonly reason: string }
  /** Runs the call without asking the person. Only for `PreToolUse`. */
  | { readonly _tag: 'Allow'; readonly reason: string }
  /** Refuses the call and hands `reason` to the agent. Only for `PreToolUse`. */
  | { readonly _tag: 'Deny'; readonly reason: string }
  /** Exit code 2: Claude Code hands `reason` to the agent. */
  | { readonly _tag: 'Block'; readonly reason: string }

/** The decision that says nothing. */
export const pass: HookDecision = { _tag: 'Pass' }

/** The decision to ask the person, showing them `reason`. */
export const ask = (reason: string): HookDecision => ({ _tag: 'Ask', reason })

/** The decision to let the call run without a prompt, saying `reason`. */
export const allow = (reason: string): HookDecision => ({
  _tag: 'Allow',
  reason,
})

/** The decision to refuse the call, telling the agent `reason`. */
export const deny = (reason: string): HookDecision => ({
  _tag: 'Deny',
  reason,
})

/** The decision to block with `reason`. */
export const block = (reason: string): HookDecision => ({
  _tag: 'Block',
  reason,
})

/** What a hook writes and the code it exits with. */
export interface HookOutput {
  readonly stdout: string
  readonly stderr: string
  readonly exitCode: number
}

const PermissionOutput = Schema.fromJsonString(
  Schema.Struct({
    hookSpecificOutput: Schema.Struct({
      hookEventName: Schema.Literal('PreToolUse'),
      permissionDecision: Schema.Literals(['allow', 'ask', 'deny']),
      permissionDecisionReason: Schema.String,
    }),
  }),
)
const encodePermissionOutput = Schema.encodeSync(PermissionOutput)

const permission = (
  permissionDecision: 'allow' | 'ask' | 'deny',
  permissionDecisionReason: string,
): HookOutput => ({
  stdout: `${encodePermissionOutput({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision,
      permissionDecisionReason,
    },
  })}\n`,
  stderr: '',
  exitCode: 0,
})

/** The output that carries `decision` to Claude Code. */
export const toHookOutput = (decision: HookDecision): HookOutput => {
  switch (decision._tag) {
    case 'Pass':
      return { stdout: '', stderr: '', exitCode: 0 }
    case 'Ask':
      return permission('ask', decision.reason)
    case 'Allow':
      return permission('allow', decision.reason)
    case 'Deny':
      return permission('deny', decision.reason)
    case 'Block':
      return { stdout: '', stderr: `${decision.reason}\n`, exitCode: 2 }
  }
}

/** The standard streams and exit code of the running hook. */
export class HookStreams extends Context.Service<
  HookStreams,
  {
    /** The whole of the hook's standard input. */
    readonly input: Effect.Effect<string>
    readonly writeStdout: (text: string) => Effect.Effect<void>
    readonly writeStderr: (text: string) => Effect.Effect<void>
    readonly setExitCode: (code: number) => Effect.Effect<void>
  }
>()('@pathableai/tooling/HookStreams') {
  /**
   * This process's streams. `input` is standard input, which the caller has
   * already read, because it can be read only once.
   */
  static readonly layer = (input: string) =>
    Layer.succeed(
      HookStreams,
      HookStreams.of({
        input: Effect.succeed(input),
        writeStdout: (text) =>
          Effect.sync(() => {
            process.stdout.write(text)
          }),
        writeStderr: (text) =>
          Effect.sync(() => {
            process.stderr.write(text)
          }),
        setExitCode: (code) =>
          Effect.sync(() => {
            process.exitCode = code
          }),
      }),
    )

  /**
   * Answers `input` and records what the hook writes, for `HookStreamsTest` to
   * read. It touches no process stream.
   */
  static readonly layerTest = (input: string) =>
    Layer.effectContext(
      Effect.gen(function* () {
        const written = yield* Ref.make<HookOutput>({
          stdout: '',
          stderr: '',
          exitCode: 0,
        })
        const streams = HookStreams.of({
          input: Effect.succeed(input),
          writeStdout: (text) =>
            Ref.update(written, (all) => ({
              ...all,
              stdout: all.stdout + text,
            })),
          writeStderr: (text) =>
            Ref.update(written, (all) => ({
              ...all,
              stderr: all.stderr + text,
            })),
          setExitCode: (exitCode) =>
            Ref.update(written, (all) => ({ ...all, exitCode })),
        })
        return Context.make(HookStreams, streams).pipe(
          Context.add(HookStreamsTest, { output: Ref.get(written) }),
        )
      }),
    )
}

/** What a hook has written to `HookStreams.layerTest`. */
export class HookStreamsTest extends Context.Service<
  HookStreamsTest,
  { readonly output: Effect.Effect<HookOutput> }
>()('@pathableai/tooling/HookStreamsTest') {}

const decodeJson = Schema.decodeUnknownEffect(
  Schema.fromJsonString(Schema.Unknown),
)
const decodeEvent = Schema.decodeUnknownEffect(HookEvent)

/**
 * The hook's input parsed as JSON and not checked further, for a hook that
 * decides on inputs `HookEvent` rejects.
 */
export const readHookJson = Effect.gen(function* () {
  const streams = yield* HookStreams
  const text = yield* streams.input
  return yield* decodeJson(text).pipe(
    Effect.mapError((cause) => new HookInputInvalidJson({ cause })),
  )
})

/** The hook's input decoded as a `HookEvent`. */
export const readHookEvent = Effect.gen(function* () {
  const json = yield* readHookJson
  return yield* decodeEvent(json).pipe(
    Effect.mapError((cause) => new HookInputDecodeError({ cause })),
  )
})

/**
 * Runs `decide` and answers with its decision. When `decide` fails, `runHook`
 * fails with the same error and writes nothing and sets no exit code: it never
 * turns a failure into the `pass` decision, so the caller must answer it.
 */
export const runHook = <E, R>(decide: Effect.Effect<HookDecision, E, R>) =>
  Effect.gen(function* () {
    const streams = yield* HookStreams
    const { stdout, stderr, exitCode } = toHookOutput(yield* decide)
    if (stdout !== '') yield* streams.writeStdout(stdout)
    if (stderr !== '') yield* streams.writeStderr(stderr)
    yield* streams.setExitCode(exitCode)
  })
