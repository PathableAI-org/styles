/** Running a child process to completion, and its test double. */

// Sub-path imports only, as `git.ts` explains.
import * as Effect from 'effect/Effect'
import * as Layer from 'effect/Layer'
import * as PlatformError from 'effect/PlatformError'
import * as Predicate from 'effect/Predicate'
import type * as ChildProcess from 'effect/process/ChildProcess'
import * as ChildProcessSpawner from 'effect/process/ChildProcessSpawner'
import * as Sink from 'effect/Sink'
import * as Stream from 'effect/Stream'

/**
 * What a test spawner answers a command with: its stdout, or a failed exit.
 */
export type TestResponse =
  | string
  | {
      readonly exitCode: number
      readonly stderr: string
      readonly stdout?: string | Uint8Array
    }

const text = <E>(stream: Stream.Stream<Uint8Array, E>) =>
  stream.pipe(Stream.decodeText(), Stream.mkString)

/** Runs `command` and collects its output, whatever its exit code. */
export const runToExit = Effect.fnUntraced(function* (
  spawner: ChildProcessSpawner.ChildProcessSpawner['Service'],
  command: ChildProcess.Command,
) {
  const handle = yield* spawner.spawn(command)
  // Both pipes are read at once so that a full one cannot block the process.
  const [stdout, stderr, exitCode] = yield* Effect.all(
    [text(handle.stdout), text(handle.stderr), handle.exitCode],
    { concurrency: 'unbounded' },
  )
  return { stdout, stderr, exitCode }
}, Effect.scoped)

const bytes = <E>(stream: Stream.Stream<Uint8Array, E>) =>
  stream.pipe(
    Stream.runCollect,
    Effect.map((chunks) => Buffer.concat(chunks)),
  )

/** Like `runToExit`, with stdout as the bytes `command` wrote. */
export const runToExitBytes = Effect.fnUntraced(function* (
  spawner: ChildProcessSpawner.ChildProcessSpawner['Service'],
  command: ChildProcess.Command,
) {
  const handle = yield* spawner.spawn(command)
  // Both pipes are read at once so that a full one cannot block the process.
  const [stdout, stderr, exitCode] = yield* Effect.all(
    [bytes(handle.stdout), text(handle.stderr), handle.exitCode],
    { concurrency: 'unbounded' },
  )
  return { stdout, stderr, exitCode }
}, Effect.scoped)

/**
 * Starts no process: answers the arguments of `program`, joined with spaces,
 * from `responses`. `onSpawn` sees each command first, so a test can record it.
 */
export const testSpawner = (
  program: string,
  responses: Readonly<Record<string, TestResponse>>,
  onSpawn: (
    command: ChildProcess.StandardCommand,
  ) => Effect.Effect<void> = () => Effect.void,
): Layer.Layer<ChildProcessSpawner.ChildProcessSpawner> =>
  Layer.succeed(
    ChildProcessSpawner.ChildProcessSpawner,
    ChildProcessSpawner.make((spawned) => {
      const seen =
        spawned._tag === 'StandardCommand' ? onSpawn(spawned) : Effect.void
      const key =
        spawned._tag === 'StandardCommand'
          ? spawned.args.filter(Predicate.isString).join(' ')
          : ''
      const response = Object.hasOwn(responses, key)
        ? responses[key]
        : undefined
      if (response === undefined) {
        const missing = Effect.fail(
          PlatformError.systemError({
            _tag: 'NotFound',
            module: 'ChildProcess',
            method: 'spawn',
            description: `no test response for \`${program} ${key}\``,
          }),
        )
        return Effect.andThen(seen, missing)
      }
      const result =
        typeof response === 'string'
          ? { exitCode: 0, stdout: response, stderr: '' }
          : { stdout: '', ...response }
      const code = ChildProcessSpawner.ExitCode(result.exitCode)
      const encode = (value: string | Uint8Array) =>
        Stream.succeed(
          typeof value === 'string' ? new TextEncoder().encode(value) : value,
        )
      return Effect.as(
        seen,
        ChildProcessSpawner.makeHandle({
          pid: ChildProcessSpawner.ProcessId(1),
          exitCode: Effect.succeed(code),
          exitStatus: Effect.succeed({ _tag: 'Exited', code }),
          isRunning: Effect.succeed(false),
          kill: () => Effect.void,
          stdin: Sink.drain,
          stdout: encode(result.stdout),
          stderr: encode(result.stderr),
          all: Stream.concat(encode(result.stdout), encode(result.stderr)),
          getInputFd: () => Sink.drain,
          getOutputFd: () => Stream.empty,
          unref: Effect.succeed(Effect.void),
        }),
      )
    }),
  )
