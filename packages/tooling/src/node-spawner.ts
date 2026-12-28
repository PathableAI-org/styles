/**
 * A `ChildProcessSpawner` on `node:child_process` for what `Git` uses. It stands
 * in for `@effect/platform-node`'s spawner, which also needs the `FileSystem`
 * and `Path` layers, because loading them adds to a hook's start-up time.
 */

import { type ChildProcess as NodeProcess, spawn } from 'node:child_process'
import { accessSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Readable, Writable } from 'node:stream'
// Sub-path imports only, as `git.ts` explains.
import * as Deferred from 'effect/Deferred'
import * as Effect from 'effect/Effect'
import * as Layer from 'effect/Layer'
import * as PlatformError from 'effect/PlatformError'
import type * as ChildProcess from 'effect/process/ChildProcess'
import * as ChildProcessSpawner from 'effect/process/ChildProcessSpawner'
import * as Sink from 'effect/Sink'
import * as Stream from 'effect/Stream'

// Windows has no process groups to signal.
const ownsGroup = process.platform !== 'win32'

// How long stopping waits for the rest of the group once the leader has exited.
const groupGraceMillis = 1_000

const badArgument = (method: string, description: string) =>
  PlatformError.badArgument({ module: 'ChildProcess', method, description })

const systemTags: Readonly<Record<string, PlatformError.SystemErrorTag>> = {
  EACCES: 'PermissionDenied',
  EPERM: 'PermissionDenied',
  ENOENT: 'NotFound',
  ENOTDIR: 'BadResource',
}

const systemError = (method: string, cause: unknown) => {
  const code = (cause as NodeJS.ErrnoException).code ?? ''
  return PlatformError.systemError({
    _tag: systemTags[code] ?? 'Unknown',
    module: 'ChildProcess',
    method,
    cause,
  })
}

/** Why `command` asks for something this spawner does not do, if it does. */
const unsupported = (
  command: ChildProcess.StandardCommand,
): string | undefined => {
  const { options } = command
  const names = [
    'detached',
    'windowsHide',
    'additionalFds',
    'killSignal',
    'forceKillAfter',
  ] as const
  const name = names.find((key) => options[key] !== undefined)
  if (name !== undefined) return `The ${name} option is not supported`
  if (options.shell !== undefined && options.shell !== false)
    return 'The shell option is not supported'
  for (const stream of ['stdout', 'stderr'] as const) {
    if (options[stream] !== undefined && options[stream] !== 'pipe')
      return `Only a piped ${stream} is supported`
  }
  if (
    options.stdin !== undefined &&
    options.stdin !== 'ignore' &&
    !Stream.isStream(options.stdin)
  )
    return 'stdin must be a stream or ignored'
  if (
    [...command.args, ...Object.values(options.env ?? {})].some(
      (value) => value !== undefined && typeof value !== 'string',
    )
  )
    return 'Redacted arguments and variables are not supported'
  return undefined
}

const environment = ({ env, extendEnv }: ChildProcess.CommandOptions) => {
  if (env === undefined) return undefined
  const result: NodeJS.ProcessEnv = extendEnv === true ? { ...process.env } : {}
  for (const [name, value] of Object.entries(env)) {
    if (value === undefined) delete result[name]
    else result[name] = value as string
  }
  return result
}

const start = (command: ChildProcess.StandardCommand) =>
  Effect.callback<
    {
      readonly child: NodeProcess
      readonly exit: Deferred.Deferred<ChildProcessSpawner.ExitStatus>
      readonly stdout: Promise<Uint8Array>
      readonly stderr: Promise<Uint8Array>
    },
    PlatformError.PlatformError
  >((resume) => {
    const { cwd, stdin } = command.options
    const fail = (cause: unknown) =>
      resume(Effect.fail(systemError('spawn', cause)))
    let child: NodeProcess
    try {
      // `spawn` runs an empty `cwd` in this process's directory.
      if (cwd !== undefined) accessSync(cwd)
      child = spawn(command.command, command.args as ReadonlyArray<string>, {
        cwd: cwd === undefined ? undefined : resolve(cwd),
        env: environment(command.options),
        stdio: [Stream.isStream(stdin) ? 'pipe' : 'ignore', 'pipe', 'pipe'],
        detached: ownsGroup,
        windowsHide: !ownsGroup,
      })
    } catch (error) {
      fail(error)
      return
    }
    const exit = Deferred.makeUnsafe<ChildProcessSpawner.ExitStatus>()
    // Read from the start: Node discards unread output once the process exits.
    const stdout = collect(child.stdout)
    const stderr = collect(child.stderr)
    // A process that ends without reading all its input breaks the pipe.
    child.stdin?.on('error', () => {})
    child.on('error', fail)
    child.on('exit', (code, signal) => {
      // A failed command's leftover processes would keep its pipes open.
      if (code !== null && code !== 0) signalGroup(child)
      Deferred.doneUnsafe(
        exit,
        Effect.succeed(
          code === null
            ? { _tag: 'Signaled', signal: signal as ChildProcess.Signal }
            : { _tag: 'Exited', code: ChildProcessSpawner.ExitCode(code) },
        ),
      )
    })
    child.on('spawn', () =>
      resume(Effect.succeed({ child, exit, stdout, stderr })),
    )
    return Effect.sync(() => {
      signalGroup(child)
    })
  })

const collect = (readable: Readable | null): Promise<Uint8Array> => {
  const output = new Promise<Uint8Array>((done, fail) => {
    const chunks: Array<Buffer> = []
    readable?.on('data', (chunk: Buffer) => chunks.push(chunk))
    readable?.on('error', fail)
    readable?.on('close', () => {
      if (readable.readableEnded) done(Buffer.concat(chunks))
      else fail(new Error('The output was closed before it was read'))
    })
  })
  // Without a reader yet, a failure must not count as unhandled.
  output.catch(() => {})
  return output
}

/** Sends `signal` to the process and its group; false when none is left. */
const signalGroup = (child: NodeProcess, signal: 'SIGTERM' | 0 = 'SIGTERM') => {
  if (child.pid === undefined) return false
  try {
    if (ownsGroup) return process.kill(-child.pid, signal)
    return child.exitCode === null && child.kill(signal)
  } catch {
    return false
  }
}

const stop = Effect.fnUntraced(function* (
  child: NodeProcess,
  exit: Deferred.Deferred<ChildProcessSpawner.ExitStatus>,
) {
  const signalled = signalGroup(child)
  yield* Deferred.await(exit)
  if (!signalled) return
  const deadline = Date.now() + groupGraceMillis
  while (Date.now() < deadline && signalGroup(child, 0)) {
    // A real timer, so that a test clock cannot stall a release.
    yield* Effect.promise(() => new Promise((done) => setTimeout(done, 10)))
  }
})

const write = (stdin: Writable, chunk: Uint8Array) =>
  Effect.callback<void>((resume) => {
    stdin.write(chunk, () => resume(Effect.void))
  })

const spawnCommand = Effect.fnUntraced(function* (
  command: ChildProcess.Command,
) {
  if (command._tag !== 'StandardCommand')
    return yield* Effect.fail(badArgument('spawn', 'Pipes are not supported'))
  const problem = unsupported(command)
  if (problem !== undefined)
    return yield* Effect.fail(badArgument('spawn', problem))

  const { child, exit, stdout, stderr } = yield* Effect.acquireRelease(
    start(command),
    (started) =>
      stop(started.child, started.exit).pipe(
        Effect.ensuring(
          Effect.sync(() => {
            for (const stream of started.child.stdio) stream?.destroy()
          }),
        ),
      ),
    { interruptible: true },
  )

  const inputFailure = Deferred.makeUnsafe<never, PlatformError.PlatformError>()
  const input = command.options.stdin
  const pipe = child.stdin
  if (Stream.isStream(input) && pipe !== null) {
    yield* Stream.runForEach(
      input as Stream.Stream<Uint8Array, PlatformError.PlatformError>,
      (chunk) => write(pipe, chunk),
    ).pipe(
      Effect.tapCause((cause) => Deferred.failCause(inputFailure, cause)),
      Effect.andThen(Effect.sync(() => pipe.end())),
      Effect.forkScoped,
    )
  }

  const output = (method: string, collected: Promise<Uint8Array>) =>
    Stream.fromEffect(
      Effect.tryPromise({
        try: () => collected,
        catch: (error) => systemError(method, error),
      }),
    )
  const out = output('stdout', stdout)
  const err = output('stderr', stderr)

  // Truncated input matters more than how the process then ended.
  const exitStatus = Effect.raceFirst(
    Deferred.await(exit),
    Deferred.await(inputFailure),
  )
  const unsupportedStream = (method: string) =>
    badArgument(method, `${method} is not supported`)

  return ChildProcessSpawner.makeHandle({
    pid: ChildProcessSpawner.ProcessId(child.pid as number),
    exitStatus,
    exitCode: Effect.flatMap(exitStatus, (status) =>
      status._tag === 'Exited'
        ? Effect.succeed(status.code)
        : Effect.fail(
            systemError(
              'exitCode',
              new Error(`The process was ended by ${status.signal}`),
            ),
          ),
    ),
    isRunning: Effect.sync(() => !Deferred.isDoneUnsafe(exit)),
    kill: (options) =>
      options === undefined
        ? stop(child, exit)
        : Effect.fail(badArgument('kill', 'Kill options are not supported')),
    stdin: Sink.fail(unsupportedStream('stdin')),
    stdout: out,
    stderr: err,
    all: Stream.merge(out, err),
    getInputFd: () => Sink.fail(unsupportedStream('getInputFd')),
    getOutputFd: () => Stream.fail(unsupportedStream('getOutputFd')),
    unref: Effect.fail(unsupportedStream('unref')),
  })
})

/**
 * Provides a `ChildProcessSpawner` for one command with piped output, whose
 * stdin is a stream or else empty. It fails anything else with a `BadArgument`
 * `PlatformError`. Closing a command's scope stops its process group.
 */
export const nodeSpawnerLayer: Layer.Layer<ChildProcessSpawner.ChildProcessSpawner> =
  Layer.succeed(
    ChildProcessSpawner.ChildProcessSpawner,
    ChildProcessSpawner.make((command) => spawnCommand(command)),
  )
