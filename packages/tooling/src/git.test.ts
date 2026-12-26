import { NodeServices } from '@effect/platform-node'
import { assert, describe, it, layer } from '@effect/vitest'
import { Effect, FileSystem, Layer, Predicate, Ref, Sink, Stream } from 'effect'
import { ChildProcessSpawner } from 'effect/process'
import { Git } from './git.ts'

const responses = {
  'rev-parse HEAD': 'abc123\n',
  'ls-files': 'a.txt\r\nb c.txt\n',
  status: '',
  'show nope': { exitCode: 128, stderr: 'fatal: bad object nope\n' },
}

describe('Git', () => {
  layer(Git.layerTest(responses))('with the test layer', (it) => {
    it.effect('returns stdout unchanged', () =>
      Effect.gen(function* () {
        const git = yield* Git
        assert.strictEqual(
          yield* git.run('/repo', ['rev-parse', 'HEAD']),
          'abc123\n',
        )
      }),
    )

    it.effect('splits output into lines', () =>
      Effect.gen(function* () {
        const git = yield* Git
        assert.deepStrictEqual(yield* git.lines('/repo', ['ls-files']), [
          'a.txt',
          'b c.txt',
        ])
        assert.deepStrictEqual(yield* git.lines('/repo', ['status']), [])
      }),
    )

    it.effect('fails with the exit code and stderr of a failed command', () =>
      Effect.gen(function* () {
        const git = yield* Git
        const error = yield* Effect.flip(git.run('/repo', ['show', 'nope']))
        assert.strictEqual(error._tag, 'GitCommandError')
        if (error._tag === 'GitCommandError') {
          assert.strictEqual(error.cwd, '/repo')
          assert.deepStrictEqual(error.args, ['show', 'nope'])
          assert.strictEqual(error.exitCode, 128)
          assert.strictEqual(error.stderr, 'fatal: bad object nope\n')
          assert.include(error.message, 'git show nope')
          assert.include(error.message, 'fatal: bad object nope')
        }
      }),
    )

    it.effect('fails when git cannot be run', () =>
      Effect.gen(function* () {
        const git = yield* Git
        const error = yield* Effect.flip(git.run('/repo', ['unknown']))
        assert.strictEqual(error._tag, 'GitProcessError')
        assert.include(error.message, 'git unknown')
      }),
    )
  })

  it.effect('runs git in the given directory', () =>
    Effect.gen(function* () {
      const seen = yield* Ref.make<
        ReadonlyArray<
          readonly [string, ReadonlyArray<string>, string | undefined]
        >
      >([])
      const spawner = Layer.succeed(
        ChildProcessSpawner.ChildProcessSpawner,
        ChildProcessSpawner.make((command) =>
          Effect.gen(function* () {
            if (command._tag === 'StandardCommand') {
              yield* Ref.update(seen, (all) => [
                ...all,
                [
                  command.command,
                  command.args.filter(Predicate.isString),
                  command.options.cwd,
                ] as const,
              ])
            }
            return ChildProcessSpawner.makeHandle({
              pid: ChildProcessSpawner.ProcessId(1),
              exitCode: Effect.succeed(ChildProcessSpawner.ExitCode(0)),
              exitStatus: Effect.succeed({
                _tag: 'Exited',
                code: ChildProcessSpawner.ExitCode(0),
              }),
              isRunning: Effect.succeed(false),
              kill: () => Effect.void,
              stdin: Sink.drain,
              stdout: Stream.empty,
              stderr: Stream.empty,
              all: Stream.empty,
              getInputFd: () => Sink.drain,
              getOutputFd: () => Stream.empty,
              unref: Effect.succeed(Effect.void),
            })
          }),
        ),
      )
      yield* Git.use((git) => git.run('/somewhere', ['status'])).pipe(
        Effect.provide(Git.layerNoDeps.pipe(Layer.provide(spawner))),
      )
      assert.deepStrictEqual(yield* Ref.get(seen), [
        ['git', ['status'], '/somewhere'],
      ])
    }),
  )

  it.effect('works on a real temporary repository with the live layer', () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const directory = yield* fs.makeTempDirectoryScoped()
      const git = yield* Git
      yield* git.run(directory, ['init', '--quiet'])
      yield* fs.writeFileString(`${directory}/note.txt`, 'synthetic\n')
      yield* git.run(directory, ['add', 'note.txt'])
      const staged = yield* git.lines(directory, ['ls-files', '--stage'])
      assert.strictEqual(staged.length, 1)
      assert.match(staged[0] ?? '', /^100644 [0-9a-f]+ 0\tnote\.txt$/u)

      const error = yield* Effect.flip(
        git.run(directory, ['rev-parse', '--verify', 'HEAD']),
      )
      assert.strictEqual(error._tag, 'GitCommandError')
    }).pipe(Effect.provide([Git.layer, NodeServices.layer])),
  )
})
