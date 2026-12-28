import { tmpdir } from 'node:os'
import { realpathSync } from 'node:fs'
import { assert, describe, it, layer } from '@effect/vitest'
import { Deferred, Effect, Fiber, type PlatformError, Stream } from 'effect'
import { ChildProcess, ChildProcessSpawner } from 'effect/process'
import { nodeSpawnerLayer } from './node-spawner.ts'
import { runToExitBytes } from './process.ts'

const node = (script: string, options: ChildProcess.CommandOptions = {}) =>
  ChildProcess.make(process.execPath, ['-e', script], options)

const run = (command: ChildProcess.Command) =>
  ChildProcessSpawner.ChildProcessSpawner.use((spawner) =>
    runToExitBytes(spawner, command),
  )

const failureOf = (command: ChildProcess.Command) =>
  Effect.flip(run(command)).pipe(
    Effect.map((error: PlatformError.PlatformError) => error.reason),
  )

const isAlive = (pid: number) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

describe('nodeSpawnerLayer', () => {
  layer(nodeSpawnerLayer)('with real processes', (it) => {
    it.effect('collects the bytes of stdout and stderr and the exit code', () =>
      Effect.gen(function* () {
        const result = yield* run(
          node(
            'process.stdout.write(Buffer.from([0xef,0xbb,0xbf,0,0xff]));' +
              'process.stderr.write("oops\\n");process.exitCode = 3',
          ),
        )
        assert.deepStrictEqual(
          [...result.stdout],
          [0xef, 0xbb, 0xbf, 0x00, 0xff],
        )
        assert.strictEqual(result.stderr, 'oops\n')
        assert.strictEqual(result.exitCode, 3)
      }),
    )

    it.effect('writes the stdin stream to the process and closes it', () =>
      Effect.gen(function* () {
        const input = 'x'.repeat(1_000_000)
        const result = yield* run(
          node('process.stdin.pipe(process.stdout)', {
            stdin: Stream.make(
              new TextEncoder().encode(input),
              new TextEncoder().encode('end'),
            ),
          }),
        )
        assert.strictEqual(
          Buffer.from(result.stdout).toString('utf8'),
          `${input}end`,
        )
      }),
    )

    it.effect('runs in the directory with the environment it is given', () =>
      Effect.gen(function* () {
        const directory = realpathSync(tmpdir())
        const result = yield* run(
          node(
            'process.stdout.write(JSON.stringify([process.cwd(),' +
              'process.env.SPAWNER_ADDED,"PATH" in process.env]))',
            {
              cwd: directory,
              env: { SPAWNER_ADDED: 'yes', PATH: undefined },
              extendEnv: true,
            },
          ),
        )
        assert.deepStrictEqual(
          JSON.parse(Buffer.from(result.stdout).toString('utf8')),
          [directory, 'yes', false],
        )
      }),
    )

    it.effect('stops the process when the effect is interrupted', () =>
      Effect.gen(function* () {
        const started = yield* Deferred.make<number>()
        const fiber = yield* Effect.gen(function* () {
          const handle = yield* node('setInterval(() => {}, 1000)')
          yield* Deferred.succeed(started, handle.pid)
          return yield* handle.exitCode
        }).pipe(Effect.scoped, Effect.forkChild)
        const pid = yield* Deferred.await(started)
        assert.isTrue(isAlive(pid))
        yield* Fiber.interrupt(fiber)
        assert.isFalse(isAlive(pid))
      }),
    )

    it.effect('fails with the system error when the program is missing', () =>
      Effect.gen(function* () {
        const reason = yield* failureOf(
          ChildProcess.make('no-such-program-for-spawner-test', []),
        )
        assert.strictEqual(reason._tag, 'NotFound')
        assert.strictEqual(
          (reason.cause as NodeJS.ErrnoException).code,
          'ENOENT',
        )
      }),
    )

    it.effect('fails when the directory is empty or missing', () =>
      Effect.gen(function* () {
        for (const cwd of ['', '/no/such/directory']) {
          const reason = yield* failureOf(node('', { cwd }))
          assert.strictEqual(reason._tag, 'NotFound')
        }
      }),
    )

    it.effect('rejects what it does not support with a typed error', () =>
      Effect.gen(function* () {
        const unsupported: ReadonlyArray<ChildProcess.Command> = [
          node('').pipe(ChildProcess.pipeTo(node(''))),
          node('', { shell: true }),
          node('', { detached: false }),
          node('', { stdin: 'inherit' }),
          node('', { stdout: 'ignore' }),
          node('', { stderr: 'inherit' }),
          node('', { additionalFds: { fd3: { type: 'output' } } }),
          node('', { forceKillAfter: '1 second' }),
        ]
        for (const command of unsupported) {
          const reason = yield* failureOf(command)
          assert.strictEqual(reason._tag, 'BadArgument')
        }
      }),
    )

    it.effect('fails the stdin sink, which it does not support', () =>
      Effect.gen(function* () {
        const handle = yield* node('')
        const error = yield* Effect.flip(
          Stream.run(Stream.make(new Uint8Array([1])), handle.stdin),
        )
        assert.strictEqual(error.reason._tag, 'BadArgument')
      }),
    )
  })

  it.effect('fails the exit code of a process a signal ended', () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(
        run(node('process.kill(process.pid, "SIGKILL")')),
      )
      assert.strictEqual(error._tag, 'PlatformError')
      // Callers tell this apart from a failed spawn by the method.
      assert.strictEqual(error.reason.method, 'exitCode')
    }).pipe(Effect.provide(nodeSpawnerLayer)),
  )
})
