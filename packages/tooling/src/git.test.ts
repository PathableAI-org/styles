import { NodeServices } from '@effect/platform-node'
import { assert, describe, it, layer } from '@effect/vitest'
import { Effect, Fiber, FileSystem, Layer, Ref, Stream } from 'effect'
import { type ChildProcess, ChildProcessSpawner } from 'effect/process'
import { TestClock } from 'effect/testing'
import { Git } from './git.ts'
import { testSpawner } from './process.ts'

const responses = {
  'rev-parse HEAD': 'abc123\n',
  'ls-files': 'a.txt\r\nb c.txt\n',
  'worktree add --detach /tmp/w abc123': '',
  'worktree add /tmp/w main': '',
  'worktree remove --force /tmp/w': '',
  'worktree remove /tmp/w': {
    exitCode: 128,
    stderr: "fatal: '/tmp/w' contains modified or untracked files\n",
  },
  'worktree prune': '',
  status: '',
  'show nope': { exitCode: 128, stderr: 'fatal: bad object nope\n' },
  'merge-tree': { exitCode: 1, stderr: 'conflict\n', stdout: 'tree123\n' },
  'cat-file blob x': {
    exitCode: 0,
    stderr: '',
    stdout: new Uint8Array([0xef, 0xbb, 0xbf, 0x00, 0xff]),
  },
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

    it.effect('captures stdout as the bytes git wrote', () =>
      Effect.gen(function* () {
        const git = yield* Git
        const result = yield* git.capture('/repo', ['cat-file', 'blob', 'x'])
        assert.deepStrictEqual(
          [...result.stdout],
          [0xef, 0xbb, 0xbf, 0x00, 0xff],
        )
        assert.strictEqual(result.exitCode, 0)
      }),
    )

    it.effect('captures stdout and the exit code of a failed command', () =>
      Effect.gen(function* () {
        const git = yield* Git
        const result = yield* git.capture('/repo', ['merge-tree'])
        assert.strictEqual(result.exitCode, 1)
        assert.strictEqual(result.stderr, 'conflict\n')
        assert.strictEqual(new TextDecoder().decode(result.stdout), 'tree123\n')
      }),
    )

    // The layer answers only these argument lists, so a success shows them.
    it.effect('adds, removes and prunes worktrees', () =>
      Effect.gen(function* () {
        yield* Git.addWorktree('/repo', '/tmp/w', 'abc123', { detach: true })
        yield* Git.addWorktree('/repo', '/tmp/w', 'main')
        yield* Git.removeWorktree('/repo', '/tmp/w', { force: true })
        yield* Git.pruneWorktrees('/repo')
        const error = yield* Effect.flip(Git.removeWorktree('/repo', '/tmp/w'))
        assert.strictEqual(error._tag, 'GitCommandError')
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
      const seen = yield* Ref.make<ReadonlyArray<ChildProcess.StandardCommand>>(
        [],
      )
      const spawner = testSpawner('git', { status: '' }, (command) =>
        Ref.update(seen, (all) => [...all, command]),
      )
      yield* Git.use((git) => git.run('/somewhere', ['status'])).pipe(
        Effect.provide(Git.layerNoDeps.pipe(Layer.provide(spawner))),
      )
      assert.deepStrictEqual(
        (yield* Ref.get(seen)).map((command) => [
          command.command,
          command.args,
          command.options.cwd,
        ]),
        [['git', ['status'], '/somewhere']],
      )
    }),
  )

  it.effect('writes the input to stdin and otherwise does not read it', () =>
    Effect.gen(function* () {
      const seen = yield* Ref.make<ReadonlyArray<ChildProcess.StandardCommand>>(
        [],
      )
      const spawner = testSpawner('git', { status: '' }, (command) =>
        Ref.update(seen, (all) => [...all, command]),
      )
      yield* Git.use((git) =>
        Effect.all([
          git.capture('/somewhere', ['status'], { input: '^abc\n' }),
          git.capture('/somewhere', ['status']),
        ]),
      ).pipe(Effect.provide(Git.layerNoDeps.pipe(Layer.provide(spawner))))
      const [withInput, without] = (yield* Ref.get(seen)).map(
        (command) => command.options.stdin,
      )
      assert.isTrue(Stream.isStream(withInput))
      if (Stream.isStream(withInput)) {
        const written = yield* (withInput as Stream.Stream<Uint8Array>).pipe(
          Stream.decodeText(),
          Stream.mkString,
        )
        assert.strictEqual(written, '^abc\n')
      }
      assert.strictEqual(without, 'ignore')
    }),
  )

  it.effect('fails with a tagged error when git outlives the timeout', () =>
    Effect.gen(function* () {
      const hanging = Layer.succeed(
        ChildProcessSpawner.ChildProcessSpawner,
        ChildProcessSpawner.make(() => Effect.never),
      )
      const fiber = yield* Git.use((git) =>
        git.capture('/somewhere', ['status'], { timeout: '5 seconds' }),
      ).pipe(
        Effect.provide(Git.layerNoDeps.pipe(Layer.provide(hanging))),
        Effect.flip,
        Effect.forkChild,
      )
      yield* TestClock.adjust('5 seconds')
      const error = yield* Fiber.join(fiber)
      assert.strictEqual(error._tag, 'GitTimeoutError')
      assert.strictEqual(error.cwd, '/somewhere')
    }),
  )

  it.effect('passes input to a real git', () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const directory = yield* fs.makeTempDirectoryScoped()
      const git = yield* Git
      yield* git.run(directory, ['init', '--quiet'])
      const result = yield* git.capture(directory, ['hash-object', '--stdin'], {
        input: 'synthetic\n',
      })
      const empty = yield* git.capture(directory, ['hash-object', '--stdin'], {
        input: '',
      })
      assert.strictEqual(
        new TextDecoder().decode(result.stdout),
        'e92ead713f6b33ce110428338b2ebb19147b4eef\n',
      )
      assert.strictEqual(
        new TextDecoder().decode(empty.stdout),
        'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391\n',
      )
    }).pipe(Effect.provide([Git.layer, NodeServices.layer])),
  )

  it.effect('unsets the variables that would choose another repository', () =>
    Effect.gen(function* () {
      const seen = yield* Ref.make<ReadonlyArray<ChildProcess.StandardCommand>>(
        [],
      )
      const spawner = testSpawner('git', { status: '' }, (command) =>
        Ref.update(seen, (all) => [...all, command]),
      )
      yield* Git.use((git) => git.run('/somewhere', ['status'])).pipe(
        Effect.provide(Git.layerNoDeps.pipe(Layer.provide(spawner))),
      )
      const [command] = yield* Ref.get(seen)
      const env = command?.options.env ?? {}
      // Each name is present and undefined, which removes it from the child.
      assert.deepStrictEqual(Object.keys(env).sort(), [
        'GIT_COMMON_DIR',
        'GIT_DIR',
        'GIT_INDEX_FILE',
        'GIT_OBJECT_DIRECTORY',
        'GIT_WORK_TREE',
      ])
      assert.isTrue(Object.values(env).every((value) => value === undefined))
      assert.strictEqual(command?.options.extendEnv, true)
    }),
  )

  it.effect('adds, removes and prunes worktrees of a real repository', () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const root = yield* fs.realPath(yield* fs.makeTempDirectoryScoped())
      const repository = `${root}/repository`
      const tree = `${root}/tree`
      yield* fs.makeDirectory(repository)
      const git = yield* Git
      yield* git.run(repository, ['init', '--quiet'])
      yield* git.run(repository, [
        '-c',
        'user.name=Synthetic',
        '-c',
        'user.email=synthetic@example.test',
        '-c',
        'commit.gpgsign=false',
        '-c',
        'core.hooksPath=/dev/null',
        'commit',
        '--quiet',
        '--allow-empty',
        '--message',
        'start',
      ])
      const listed = git
        .lines(repository, ['worktree', 'list', '--porcelain'])
        .pipe(
          Effect.map((lines) =>
            lines.filter((line) => line.startsWith('worktree ')),
          ),
        )
      const both = [`worktree ${repository}`, `worktree ${tree}`]

      yield* Git.addWorktree(repository, tree, 'HEAD', { detach: true })
      assert.deepStrictEqual(yield* listed, both)

      yield* fs.writeFileString(`${tree}/untracked.txt`, 'synthetic\n')
      const refused = yield* Effect.flip(Git.removeWorktree(repository, tree))
      assert.strictEqual(refused._tag, 'GitCommandError')
      yield* Git.removeWorktree(repository, tree, { force: true })
      assert.isFalse(yield* fs.exists(tree))
      assert.deepStrictEqual(yield* listed, [`worktree ${repository}`])

      yield* Git.addWorktree(repository, tree, 'HEAD', { detach: true })
      yield* fs.remove(tree, { recursive: true })
      assert.deepStrictEqual(yield* listed, both)
      yield* Git.pruneWorktrees(repository)
      assert.deepStrictEqual(yield* listed, [`worktree ${repository}`])
    }).pipe(Effect.provide([Git.layer, NodeServices.layer])),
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
