// The bin: which arguments it runs, on test layers and as a process.

import { assert, describe, it } from '@effect/vitest'
import { Markdown } from '@pathableai/tooling/markdown'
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
import { stylesFolder } from './styles-folder.ts'
import { StylesPackage } from './styles-package.ts'

/** The services `effect/cli` asks for; the command uses none of them. */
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
      Layer.mergeAll(
        terminal,
        memoryFiles({}),
        Markdown.layer,
        StylesPackage.layerTest('/styles'),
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
          `usage: styles-build <lint-tokens|check-deviations>; received "${argv.join(' ')}"`,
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

const bin = (args: ReadonlyArray<string>, cwd: string) =>
  spawnSync(
    process.execPath,
    [fileURLToPath(new URL('./cli.ts', import.meta.url)), ...args],
    { cwd, encoding: 'utf8' },
  )

describe('styles-build as a process', () => {
  it('exits 1 with one line on standard error for a usage error', () => {
    const { status, stdout, stderr } = bin(['nope'], stylesFolder)
    assert.strictEqual(status, 1)
    assert.strictEqual(stdout, '')
    assert.match(stderr, /^usage: styles-build [^\n]*\n$/u)
  })

  it('checks the deviations of the folder it runs in', () => {
    const { status, stdout, stderr } = bin(['check-deviations'], stylesFolder)
    assert.strictEqual(status, 0, stderr)
    assert.match(
      stdout,
      /^check-deviations: \d+ deviation\(s\) registered and cited\n$/u,
    )
  })
})
