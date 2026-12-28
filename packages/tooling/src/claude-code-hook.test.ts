import { assert, describe, it } from '@effect/vitest'
import { Effect } from 'effect'
import {
  allow,
  ask,
  block,
  deny,
  type HookDecision,
  type HookEvent,
  HookStreams,
  HookStreamsTest,
  pass,
  readHookEvent,
  readHookJson,
  runHook,
} from './claude-code-hook.ts'

const common = {
  session_id: 's1',
  cwd: '/work',
  tool_name: 'Edit',
  tool_input: { file_path: 'a.ts' },
}

const read = (input: string) =>
  readHookEvent.pipe(Effect.provide(HookStreams.layerTest(input)))

const answer = <E>(decide: Effect.Effect<HookDecision, E>) =>
  Effect.gen(function* () {
    yield* runHook(decide)
    const streams = yield* HookStreamsTest
    return yield* streams.output
  }).pipe(Effect.provide(HookStreams.layerTest('')))

describe('readHookEvent', () => {
  const events: ReadonlyArray<HookEvent> = [
    { ...common, hook_event_name: 'PreToolUse' },
    { ...common, hook_event_name: 'PostToolUse', tool_response: { ok: true } },
    { ...common, hook_event_name: 'PostToolUseFailure', error: 'failed' },
  ]

  it.effect.each(events)('decodes $hook_event_name', (event) =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* read(JSON.stringify(event)), event)
    }),
  )

  it.effect.each(['', 'not json', '\uFEFF{}'])(
    'fails with HookInputInvalidJson on %j',
    (input) =>
      Effect.gen(function* () {
        const error = yield* Effect.flip(read(input))
        assert.strictEqual(error._tag, 'HookInputInvalidJson')
      }),
  )

  it.effect.each([
    null,
    [],
    { ...common, hook_event_name: 'Stop' },
    { ...common, hook_event_name: 'PostToolUseFailure' },
    { hook_event_name: 'PreToolUse' },
  ])('fails with HookInputDecodeError on %j', (input) =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(read(JSON.stringify(input)))
      assert.strictEqual(error._tag, 'HookInputDecodeError')
    }),
  )
})

describe('readHookJson', () => {
  it.effect('returns JSON that is not a hook event as it is', () =>
    Effect.gen(function* () {
      const json = yield* readHookJson.pipe(
        Effect.provide(HookStreams.layerTest('{"tool_name":5}')),
      )
      assert.deepStrictEqual(json, { tool_name: 5 })
    }),
  )
})

describe('runHook', () => {
  it.effect('writes nothing and exits 0 to pass', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* answer(Effect.succeed(pass)), {
        stdout: '',
        stderr: '',
        exitCode: 0,
      })
    }),
  )

  it.effect('writes the permission JSON and exits 0 to ask', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* answer(Effect.succeed(ask('Why "x"?'))), {
        stdout:
          '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Why \\"x\\"?"}}\n',
        stderr: '',
        exitCode: 0,
      })
    }),
  )

  it.effect.each([
    { permissionDecision: 'allow', decision: allow('Why "x"?') },
    { permissionDecision: 'deny', decision: deny('Why "x"?') },
  ])(
    'writes the permission JSON and exits 0 to $permissionDecision',
    ({ permissionDecision, decision }) =>
      Effect.gen(function* () {
        assert.deepStrictEqual(yield* answer(Effect.succeed(decision)), {
          stdout: `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"${permissionDecision}","permissionDecisionReason":"Why \\"x\\"?"}}\n`,
          stderr: '',
          exitCode: 0,
        })
      }),
  )

  it.effect('writes the reason to stderr and exits 2 to block', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* answer(Effect.succeed(block('No.'))), {
        stdout: '',
        stderr: 'No.\n',
        exitCode: 2,
      })
    }),
  )

  it.effect('fails with the error of a failed decide and writes nothing', () =>
    Effect.gen(function* () {
      yield* Effect.gen(function* () {
        const error = yield* Effect.flip(runHook(Effect.fail('boom')))
        assert.strictEqual(error, 'boom')
        const streams = yield* HookStreamsTest
        assert.deepStrictEqual(yield* streams.output, {
          stdout: '',
          stderr: '',
          exitCode: 0,
        })
      }).pipe(Effect.provide(HookStreams.layerTest('')))
    }),
  )
})
