import { assert, describe, it, layer } from '@effect/vitest'
import { Effect, Layer, Predicate, Ref, Schema, Sink, Stream } from 'effect'
import { ChildProcessSpawner } from 'effect/process'
import { GitHubCli } from './github-cli.ts'

const Issue = Schema.Struct({ number: Schema.Number, title: Schema.String })

const responses = {
  'api repos/o/r/issues/1': '{"number":1,"title":"Synthetic","extra":true}',
  'api text': 'not json',
  'api wrong': '{"number":"one"}',
  'api missing': {
    exitCode: 1,
    stdout: '{"message":"Not Found"}',
    stderr: 'gh: Not Found (HTTP 404)\n',
  },
}

describe('GitHubCli', () => {
  layer(GitHubCli.layerTest(responses))('with the test layer', (it) => {
    it.effect('decodes the response with the given schema', () =>
      Effect.gen(function* () {
        const github = yield* GitHubCli
        assert.deepStrictEqual(yield* github.api('repos/o/r/issues/1', Issue), {
          number: 1,
          title: 'Synthetic',
        })
      }),
    )

    it.effect.each([
      ['output that is not JSON', 'text', 'GitHubCliInvalidJson'],
      ['output outside the schema', 'wrong', 'GitHubCliDecodeError'],
      ['a response gh cannot be run for', 'unknown', 'GitHubCliProcessError'],
    ] as const)('fails on %s', ([, path, tag]) =>
      Effect.gen(function* () {
        const github = yield* GitHubCli
        const error = yield* Effect.flip(github.api(path, Issue))
        assert.strictEqual(error._tag, tag)
        assert.include(error.message, `gh api ${path}`)
      }),
    )

    it.effect('fails with the exit code and stderr of a failed command', () =>
      Effect.gen(function* () {
        const github = yield* GitHubCli
        const error = yield* Effect.flip(github.api('missing', Issue))
        assert.strictEqual(error._tag, 'GitHubCliCommandError')
        if (error._tag === 'GitHubCliCommandError') {
          assert.deepStrictEqual(error.args, ['api', 'missing'])
          assert.strictEqual(error.exitCode, 1)
          assert.strictEqual(error.stderr, 'gh: Not Found (HTTP 404)\n')
          assert.include(error.message, 'HTTP 404')
        }
      }),
    )
  })

  it.effect('passes the method and fields to gh as literal strings', () =>
    Effect.gen(function* () {
      const seen = yield* Ref.make<
        ReadonlyArray<readonly [string, ReadonlyArray<string>]>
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
              stdout: Stream.make(new TextEncoder().encode('{}')),
              stderr: Stream.empty,
              all: Stream.empty,
              getInputFd: () => Sink.drain,
              getOutputFd: () => Stream.empty,
              unref: Effect.succeed(Effect.void),
            })
          }),
        ),
      )
      yield* GitHubCli.use((github) =>
        github.api('repos/o/r/issues', Schema.Struct({}), {
          method: 'PATCH',
          fields: { title: '@not-a-file', state: 'closed' },
        }),
      ).pipe(Effect.provide(GitHubCli.layerNoDeps.pipe(Layer.provide(spawner))))
      assert.deepStrictEqual(yield* Ref.get(seen), [
        [
          'gh',
          [
            'api',
            'repos/o/r/issues',
            '--method',
            'PATCH',
            '--raw-field',
            'title=@not-a-file',
            '--raw-field',
            'state=closed',
          ],
        ],
      ])
    }),
  )
})
