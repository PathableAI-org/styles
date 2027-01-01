// The Sass service: the command it runs, and what a failure carries.

import { assert, describe, it } from '@effect/vitest'
import { Effect, Layer, Path, PlatformError, Sink, Stream } from 'effect'
import { ChildProcessSpawner } from 'effect/process'
import type { ChildProcess } from 'effect/process'

import { memoryDisk } from './memory-files.ts'
import { Sass } from './sass.ts'
import { StylesPackage } from './styles-package.ts'

/** A spawner that records each command and ends it with `exitCode`. */
const spawner = (
  seen: Array<ChildProcess.StandardCommand>,
  exitCode: number | 'missing',
) =>
  Layer.succeed(
    ChildProcessSpawner.ChildProcessSpawner,
    ChildProcessSpawner.make((command) => {
      if (command._tag === 'StandardCommand') seen.push(command)
      if (exitCode === 'missing') {
        return Effect.fail(
          PlatformError.systemError({
            _tag: 'NotFound',
            module: 'ChildProcess',
            method: 'spawn',
          }),
        )
      }
      const code = ChildProcessSpawner.ExitCode(exitCode)
      return Effect.succeed(
        ChildProcessSpawner.makeHandle({
          pid: ChildProcessSpawner.ProcessId(1),
          exitCode: Effect.succeed(code),
          exitStatus: Effect.succeed({ _tag: 'Exited', code }),
          isRunning: Effect.succeed(false),
          kill: () => Effect.void,
          stdin: Sink.drain,
          stdout: Stream.empty,
          stderr: Stream.empty,
          all: Stream.empty,
          getInputFd: () => Sink.drain,
          getOutputFd: () => Stream.empty,
          unref: Effect.succeed(Effect.void),
        }),
      )
    }),
  )

const live = (
  seen: Array<ChildProcess.StandardCommand>,
  exitCode: number | 'missing' = 0,
) =>
  Sass.layer.pipe(
    Layer.provide(spawner(seen, exitCode)),
    Layer.provide(StylesPackage.layerTest('/styles')),
  )

const compileFile = Effect.gen(function* () {
  const sass = yield* Sass
  yield* sass.compileFile('src/a.scss', 'dist/a.css')
})

describe('compileFile', () => {
  it.effect('runs sass in the styles package with its output inherited', () =>
    Effect.gen(function* () {
      const seen: Array<ChildProcess.StandardCommand> = []
      yield* compileFile.pipe(Effect.provide(live(seen)))
      assert.deepStrictEqual(
        seen.map(({ command, args, options }) => ({ command, args, options })),
        [
          {
            command: 'sass',
            args: [
              '--quiet-deps',
              '--load-path=node_modules/@uswds/uswds/packages',
              'src/a.scss',
              'dist/a.css',
            ],
            options: {
              cwd: '/styles',
              stdout: 'inherit',
              stderr: 'inherit',
            },
          },
        ],
      )
    }),
  )

  it.effect('fails with the exit code of sass', () =>
    Effect.gen(function* () {
      const error = yield* compileFile.pipe(
        Effect.provide(live([], 65)),
        Effect.flip,
      )
      if (error._tag !== 'SassFailed') assert.fail(error._tag)
      assert.strictEqual(error.exitCode, 65)
      assert.strictEqual(
        error.message,
        'sass exited with code 65 compiling src/a.scss',
      )
    }),
  )

  it.effect('fails when sass does not start', () =>
    Effect.gen(function* () {
      const error = yield* compileFile.pipe(
        Effect.provide(live([], 'missing')),
        Effect.flip,
      )
      assert.strictEqual(error._tag, 'SassNotRun')
    }),
  )
})

const compileString = (source: string) =>
  Effect.gen(function* () {
    const sass = yield* Sass
    return yield* sass.compileString(source, {})
  }).pipe(Effect.provide(live([])))

describe('compileString', () => {
  it.effect('compiles to expanded CSS', () =>
    Effect.gen(function* () {
      assert.strictEqual(
        yield* compileString('.a { .b { c: d } }'),
        '.a .b {\n  c: d;\n}',
      )
    }),
  )

  it.effect('fails with the compile error', () =>
    Effect.gen(function* () {
      const error = yield* compileString('.a {').pipe(Effect.flip)
      assert.strictEqual(error._tag, 'SassStringFailed')
      assert.include(error.message, 'expected')
    }),
  )
})

describe('the test layer', () => {
  const compile = (input: string) =>
    Effect.gen(function* () {
      const sass = yield* Sass
      yield* sass.compileFile(input, 'dist/a.css')
    })

  it.effect('writes the canned CSS, and fails on an unknown input', () =>
    Effect.gen(function* () {
      const disk = memoryDisk({})
      const layer = Sass.layerTest({ files: { 'src/a.scss': 'a{}' } }).pipe(
        Layer.provide(
          Layer.mergeAll(
            disk.layer,
            Path.layer,
            StylesPackage.layerTest('/styles'),
          ),
        ),
      )
      yield* compile('src/a.scss').pipe(Effect.provide(layer))
      assert.deepStrictEqual(disk.files, { '/styles/dist/a.css': 'a{}' })
      const error = yield* compile('src/b.scss').pipe(
        Effect.provide(layer),
        Effect.flip,
      )
      assert.strictEqual(error._tag, 'SassFailed')
    }),
  )
})
