// The bin: which arguments it runs, on test layers and as a process.

import { assert, describe, it } from '@effect/vitest'
import {
  Cause,
  Effect,
  Layer,
  Path,
  Runtime,
  Sink,
  Stdio,
  Terminal,
} from 'effect'
import { ChildProcessSpawner } from 'effect/process'
import { TestConsole } from 'effect/testing'
import { spawnSync } from 'node:child_process'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { main, report } from './cli.ts'
import { memoryFiles } from './memory-files.ts'
import { Sass } from './sass.ts'
import { StylesPackage } from './styles-package.ts'

/** The services `effect/cli` asks for. The programs use only `Path`. */
const terminal = Layer.mergeAll(
  Stdio.layerTest({ stdout: () => Sink.drain, stderr: () => Sink.drain }),
  Path.layer,
  Layer.succeed(
    Terminal.Terminal,
    Terminal.make({
      columns: Effect.succeed(80),
      rows: Effect.succeed(24),
      size: Effect.die('unused'),
      readInput: Effect.die('unused'),
      readLine: Effect.die('unused'),
      display: () => Effect.die('unused'),
    }),
  ),
  Layer.succeed(
    ChildProcessSpawner.ChildProcessSpawner,
    ChildProcessSpawner.make(() => Effect.die('unused')),
  ),
)

/** The failure of `main` on a styles package with no files. */
const run = (argv: ReadonlyArray<string>) =>
  Effect.gen(function* () {
    const error = yield* main(argv).pipe(Effect.flip)
    yield* report(Cause.fail(error))
    return {
      error,
      out: yield* TestConsole.logLines,
      err: yield* TestConsole.errorLines,
    }
  }).pipe(
    Effect.provide(
      Sass.layerTest({ files: {} }).pipe(
        Layer.provideMerge(
          Layer.mergeAll(
            terminal,
            memoryFiles({}),
            StylesPackage.layerTest('/styles'),
          ),
        ),
      ),
    ),
  )

describe('styles-build', () => {
  for (const argv of [
    [],
    ['nope'],
    ['--help'],
    ['--version'],
    ['--help', 'lint-tokens'],
  ]) {
    it.effect(`rejects ${JSON.stringify(argv)} and runs nothing`, () =>
      Effect.gen(function* () {
        const { error, out, err } = yield* run(argv)
        assert.strictEqual(error._tag, 'UsageError')
        assert.strictEqual(Runtime.getErrorExitCode(error), 1)
        assert.deepStrictEqual(out, [])
        assert.deepStrictEqual(err, [
          `usage: styles-build <build|lint-tokens|check-deviations>; received "${argv.join(' ')}"`,
        ])
      }),
    )
  }

  for (const rest of [['--help'], ['--unknown', 'extra']]) {
    it.effect(`ignores ${rest.join(' ')} after the subcommand`, () =>
      Effect.gen(function* () {
        // The empty package shows that the check ran.
        const { error, err } = yield* run(['check-deviations', ...rest])
        assert.strictEqual(error._tag, 'NoRegisterFile')
        assert.deepStrictEqual(err, [
          'packages/styles/deviations/ has no register file',
        ])
      }),
    )
  }
})

describe('styles-build build', () => {
  it.effect('runs the build, which fails on an empty package', () =>
    Effect.gen(function* () {
      // Clean succeeds on no files, and the first compile has no source.
      const { error, out, err } = yield* run(['build'])
      assert.strictEqual(error._tag, 'BundleCompileFailed')
      assert.strictEqual(Runtime.getErrorExitCode(error), 65)
      assert.deepStrictEqual(out, [
        '[clean] Emptied dist, img, fonts, components',
      ])
      assert.deepStrictEqual(err, [])
    }),
  )
})

describe('styles-build as a process', () => {
  it('exits 1 with one line on standard error for a usage error', () => {
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      [fileURLToPath(new URL('./cli.ts', import.meta.url)), 'nope'],
      { encoding: 'utf8' },
    )
    assert.strictEqual(status, 1)
    assert.strictEqual(stdout, '')
    assert.match(stderr, /^usage: styles-build [^\n]*\n$/u)
  })
})
