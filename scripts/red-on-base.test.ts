/**
 * The red-on-base check: its arguments, its verdicts against throwaway
 * repositories, and the clean-up of its worktree and temporary directory.
 */
import { spawn, spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { NodeServices } from '@effect/platform-node'
import { assert, describe, it } from '@effect/vitest'
import { Git } from '@pathableai/tooling/git'
import {
  Cause,
  Effect,
  Exit,
  Fiber,
  FileSystem,
  Layer,
  Path,
  PlatformError,
  Ref,
} from 'effect'
import { ChildProcessSpawner } from 'effect/process'

import {
  OutputLimit,
  parseArgs,
  redOnBase,
  type Run,
  Shell,
  TreeCopy,
} from './red-on-base.ts'
import { sampleRepo } from './tests/support.mjs'

const script = join(dirname(fileURLToPath(import.meta.url)), 'red-on-base.ts')

const live = Layer.mergeAll(Shell.layer, TreeCopy.layer, Git.layer).pipe(
  Layer.provideMerge(NodeServices.layer),
)

type Repo = ReturnType<typeof sampleRepo>

const testFile = (assertion: string) =>
  `import assert from 'node:assert/strict'
import { test } from 'node:test'
import { value } from '../src/value.mjs'

test('value', () => {
  ${assertion}
})
`

/** A repository with `src/value.mjs` committed, removed with the scope. */
const setup = Effect.acquireRelease(
  Effect.sync(() => {
    const repo = sampleRepo()
    repo.commit('feat: value', { 'src/value.mjs': 'export const value = 1\n' })
    return repo
  }),
  (repo) => Effect.sync(() => repo.remove()),
)

const writeTest = (repo: Repo, assertion: string) => {
  mkdirSync(join(repo.dir, 'test'), { recursive: true })
  writeFileSync(join(repo.dir, 'test/value.test.mjs'), testFile(assertion))
}

const changeValue = (repo: Repo) => {
  writeFileSync(join(repo.dir, 'src/value.mjs'), 'export const value = 2\n')
}

const snapshot = (repo: Repo, files: ReadonlyArray<string>) => ({
  contents: files.map((file) => readFileSync(join(repo.dir, file), 'utf8')),
  status: repo.git('status', '--porcelain'),
})

const worktreePaths = (repo: Repo) =>
  repo
    .git('worktree', 'list', '--porcelain')
    .split('\n')
    .filter((line) => line.startsWith('worktree '))
    .map((line) => line.slice('worktree '.length))

const run = (repo: Repo, options: Partial<Run> & Pick<Run, 'check'>) =>
  redOnBase({
    base: 'HEAD',
    paths: [],
    root: repo.dir,
    ...options,
  })

const testCheck = 'node --test test/value.test.mjs'
const testPaths = ['test/value.test.mjs']

describe('redOnBase', () => {
  it.live('reports red for a real change and leaves no trace', () =>
    Effect.gen(function* () {
      const repo = yield* setup
      changeValue(repo)
      writeTest(repo, 'assert.equal(value, 2)')
      const files = ['src/value.mjs', 'test/value.test.mjs']
      const before = snapshot(repo, files)

      const result = yield* run(repo, { check: testCheck, paths: testPaths })

      assert.strictEqual(result.verdict, 'red')
      assert.strictEqual(result.code, 0)
      assert.match(result.output, /\nVerdict: red: check fails on base$/u)
      assert.deepStrictEqual(worktreePaths(repo), [repo.dir])
      assert.deepStrictEqual(snapshot(repo, files), before)
    }).pipe(Effect.provide(live)),
  )

  it.live('reports passes-on-base for a tautological test', () =>
    Effect.gen(function* () {
      const repo = yield* setup
      changeValue(repo)
      writeTest(repo, 'assert.equal(value, value)')

      const result = yield* run(repo, { check: testCheck, paths: testPaths })

      assert.strictEqual(result.verdict, 'passes-on-base')
      assert.strictEqual(result.code, 1)
      assert.match(
        result.output,
        /\nVerdict: passes-on-base: check passes on base, so it proves nothing$/u,
      )
    }).pipe(Effect.provide(live)),
  )

  it.live(
    'reports error when the base build fails and does not run the check',
    () =>
      Effect.gen(function* () {
        const repo = yield* setup
        writeTest(repo, 'assert.equal(value, 2)')
        const marker = join(repo.dir, 'check-ran')
        const before = snapshot(repo, testPaths)
        const build = 'echo built; node -e "process.exit(1)"'

        const result = yield* run(repo, {
          build: [build],
          check: `touch ${marker}`,
          paths: testPaths,
        })

        assert.strictEqual(result.verdict, 'error')
        assert.strictEqual(result.code, 2)
        assert.strictEqual(
          result.output,
          `built\nVerdict: error: base build failed: ${build}`,
        )
        assert.isFalse(existsSync(marker))
        assert.deepStrictEqual(worktreePaths(repo), [repo.dir])
        assert.deepStrictEqual(snapshot(repo, testPaths), before)
      }).pipe(Effect.provide(live)),
  )

  it.live('removes its temporary directory', () =>
    Effect.gen(function* () {
      const repo = yield* setup
      writeTest(repo, 'assert.equal(value, 1)')

      const result = yield* run(repo, { check: 'pwd', paths: testPaths })

      assert.strictEqual(result.verdict, 'passes-on-base')
      const seen = /(\S+\/base)\s*$/mu.exec(result.output)?.[1]
      assert.isDefined(seen)
      assert.isFalse(existsSync(seen ?? ''))
      assert.isFalse(existsSync(dirname(seen ?? '')))
    }).pipe(Effect.provide(live)),
  )

  const incomplete = [
    ['a check killed by a signal', 'kill -9 $$', 'signal SIGKILL'],
    [
      'a check the shell forks that is killed',
      'true && node -e "process.kill(process.pid, 9)"',
      'exit status 137',
    ],
    [
      'a check that cannot start',
      'no-such-command-red-on-base',
      'exit status 127',
    ],
  ] as const
  it.live.each(incomplete)('reports error, not red, for %s', ([, check, why]) =>
    Effect.gen(function* () {
      const repo = yield* setup
      const result = yield* run(repo, { check })

      assert.strictEqual(result.verdict, 'error')
      assert.strictEqual(result.code, 2)
      assert.include(
        result.output,
        `\nVerdict: error: check did not complete (${why})`,
      )
      assert.deepStrictEqual(worktreePaths(repo), [repo.dir])
    }).pipe(Effect.provide(live)),
  )

  it.live('does not overflow on more than 1 MiB of output', () =>
    Effect.gen(function* () {
      const repo = yield* setup
      const result = yield* run(repo, {
        check: `node -e "process.stdout.write('x'.repeat(2 * 1024 * 1024))"`,
      })

      assert.strictEqual(result.verdict, 'passes-on-base')
      assert.strictEqual(result.code, 1)
    }).pipe(Effect.provide(live)),
  )

  it.live('reports error, not red, for output past the limit', () =>
    Effect.gen(function* () {
      const repo = yield* setup
      const result = yield* run(repo, { check: 'yes' }).pipe(
        Effect.provideService(OutputLimit, 1024),
      )

      assert.strictEqual(result.code, 2)
      assert.include(
        result.output,
        'Verdict: error: check did not complete (spawnSync ENOBUFS)',
      )
    }).pipe(Effect.provide(live)),
  )

  it.live('reports green with --expect green on an unchanged check', () =>
    Effect.gen(function* () {
      const repo = yield* setup
      writeTest(repo, 'assert.equal(value, 1)')

      const result = yield* run(repo, {
        check: testCheck,
        expect: 'green',
        paths: testPaths,
      })

      assert.strictEqual(result.verdict, 'green')
      assert.strictEqual(result.code, 0)
      assert.match(result.output, /\nVerdict: green: check passes on base$/u)
    }).pipe(Effect.provide(live)),
  )

  it.live('reports fails-on-base with --expect green on a failing check', () =>
    Effect.gen(function* () {
      const repo = yield* setup
      const result = yield* run(repo, { check: 'false', expect: 'green' })

      assert.strictEqual(result.verdict, 'fails-on-base')
      assert.strictEqual(result.code, 1)
      assert.strictEqual(
        result.output,
        '\nVerdict: fails-on-base: check fails on base',
      )
    }).pipe(Effect.provide(live)),
  )
})

describe('parseArgs', () => {
  const repoWithTest = Effect.gen(function* () {
    const repo = yield* setup
    writeTest(repo, 'assert.equal(value, 1)')
    return repo
  })
  const rejection = (argv: ReadonlyArray<string>, root: string) =>
    Effect.flip(parseArgs(argv, root)).pipe(
      Effect.map((error) => [error._tag, error.message]),
    )

  it.effect('parses a complete command line', () =>
    Effect.gen(function* () {
      const repo = yield* repoWithTest
      const parsed = yield* parseArgs(
        [
          '--base',
          'HEAD',
          '--build',
          'true',
          '--check',
          'true',
          '--',
          'test/value.test.mjs',
        ],
        repo.dir,
      )
      assert.deepStrictEqual(parsed, {
        base: 'HEAD',
        build: ['true'],
        check: 'true',
        expect: 'red',
        paths: testPaths,
      })
    }).pipe(Effect.provide(NodeServices.layer)),
  )

  it.effect('rejects a missing --base or --check', () =>
    Effect.gen(function* () {
      const repo = yield* repoWithTest
      assert.deepStrictEqual(yield* rejection(['--check', 'true'], repo.dir), [
        'UsageError',
        '--base is required',
      ])
      assert.deepStrictEqual(yield* rejection(['--base', 'HEAD'], repo.dir), [
        'UsageError',
        '--check is required',
      ])
    }).pipe(Effect.provide(NodeServices.layer)),
  )

  it.effect('rejects a path outside the repository and a missing path', () =>
    Effect.gen(function* () {
      const repo = yield* repoWithTest
      const args = ['--base', 'HEAD', '--check', 'true']
      assert.deepStrictEqual(
        yield* rejection([...args, '../outside'], repo.dir),
        ['UsageError', 'Path ../outside is outside the repository'],
      )
      assert.deepStrictEqual(
        yield* rejection([...args, 'test/missing.mjs'], repo.dir),
        [
          'UsageError',
          'Path test/missing.mjs does not exist in the working tree',
        ],
      )
    }).pipe(Effect.provide(NodeServices.layer)),
  )
})

/** Test layers that record each Git command and file removal. */
const recording = (
  calls: Ref.Ref<ReadonlyArray<string>>,
  shell: Layer.Layer<Shell>,
) => {
  const record = (call: string) => Ref.update(calls, (all) => [...all, call])
  return Layer.mergeAll(
    shell,
    TreeCopy.layerTest((from) => record(`copy ${from}`)),
    Path.layer,
    FileSystem.layerNoop({
      makeTempDirectory: () => Effect.succeed('/tmp/red'),
      realPath: (path) => Effect.succeed(path),
      remove: (path) => record(`remove ${path}`),
    }),
    Layer.succeed(
      Git,
      Git.of({
        run: (_cwd, args) =>
          Effect.as(record(`git ${args.join(' ')}`), 'abc123\n'),
        lines: () => Effect.die('unused'),
        capture: () => Effect.die('unused'),
      }),
    ),
  )
}

const cleanUp = [
  'git rev-parse --verify HEAD^{commit}',
  'git worktree add --detach /tmp/red/base abc123',
  'copy /repo/a',
  'git worktree remove --force /tmp/red/base',
  'remove /tmp/red',
  'git worktree prune',
]

const options = { base: 'HEAD', check: 'check', paths: ['a'], root: '/repo' }

describe('clean-up', () => {
  it.effect('follows a defect', () =>
    Effect.gen(function* () {
      const calls = yield* Ref.make<ReadonlyArray<string>>([])
      const result = yield* redOnBase(options).pipe(
        Effect.provide(recording(calls, Shell.layerTest({}))),
      )
      assert.deepStrictEqual(result, {
        code: 2,
        output: 'Error: no test result for `check`',
        verdict: 'error',
      })
      assert.deepStrictEqual(yield* Ref.get(calls), cleanUp)
    }),
  )

  it.effect('follows an interruption', () =>
    Effect.gen(function* () {
      const calls = yield* Ref.make<ReadonlyArray<string>>([])
      const hanging = Layer.succeed(
        Shell,
        Shell.of({ run: () => Effect.never }),
      )
      const fiber = yield* redOnBase(options).pipe(
        Effect.provide(recording(calls, hanging)),
        Effect.forkChild({ startImmediately: true }),
      )
      yield* Fiber.interrupt(fiber)
      const exit = yield* Fiber.await(fiber)
      assert.isTrue(Exit.isFailure(exit) && Cause.hasInterruptsOnly(exit.cause))
      assert.deepStrictEqual(yield* Ref.get(calls), cleanUp)
    }),
  )
})

describe('Shell', () => {
  it.effect('reports a command that cannot be spawned as incomplete', () =>
    Effect.gen(function* () {
      const failing = Layer.succeed(
        ChildProcessSpawner.ChildProcessSpawner,
        ChildProcessSpawner.make(() =>
          Effect.fail(
            PlatformError.systemError({
              _tag: 'NotFound',
              module: 'ChildProcess',
              method: 'spawn',
              cause: Object.assign(new Error('spawn'), { code: 'ENOENT' }),
            }),
          ),
        ),
      )
      const result = yield* Shell.use((shell) =>
        shell.run('check', '/repo'),
      ).pipe(Effect.provide(Shell.layer.pipe(Layer.provide(failing))))
      assert.deepStrictEqual(result, {
        incomplete: 'spawnSync ENOENT',
        ok: false,
        output: '',
      })
    }),
  )

  it.effect('fails an empty command with EmptyCommandError', () =>
    Effect.gen(function* () {
      const error = yield* Shell.use((shell) => shell.run('', '/repo')).pipe(
        Effect.flip,
        Effect.provide(
          Shell.layer.pipe(
            Layer.provide(
              Layer.succeed(
                ChildProcessSpawner.ChildProcessSpawner,
                ChildProcessSpawner.make(() =>
                  Effect.die(new Error('no command should start')),
                ),
              ),
            ),
          ),
        ),
      )
      assert.strictEqual(error._tag, 'EmptyCommandError')
      assert.strictEqual(
        error.message,
        "The argument 'file' cannot be empty. Received ''",
      )
    }),
  )
})

/** An empty directory for the program's temporary files. */
const temporary = Effect.acquireRelease(
  Effect.sync(() =>
    realpathSync(mkdtempSync(join(tmpdir(), 'red-on-base-test-'))),
  ),
  (directory) =>
    Effect.sync(() => rmSync(directory, { force: true, recursive: true })),
)

const environment = (directory: string) => ({
  ...process.env,
  TMPDIR: directory,
})

describe('the program', () => {
  const runs = [
    ['a red run', ['--base', 'HEAD', '--check', 'false'], 0, 'stdout'],
    [
      'an unexpected result',
      ['--base', 'HEAD', '--check', 'true'],
      1,
      'stdout',
    ],
    [
      'a failing build',
      ['--base', 'HEAD', '--build', 'false', '--check', 'true'],
      2,
      'stdout',
    ],
    [
      'an incomplete check',
      ['--base', 'HEAD', '--check', 'kill -9 $$'],
      2,
      'stdout',
    ],
    [
      'a base that is no commit',
      ['--base', 'nope', '--check', 'true'],
      2,
      'stdout',
    ],
    ['a bad command line', ['--base', 'HEAD'], 2, 'stderr'],
  ] as const
  it.live.each(runs)(
    'leaves no worktree or temporary directory after %s',
    ([, args, code, stream]) =>
      Effect.gen(function* () {
        const repo = yield* setup
        const directory = yield* temporary
        const result = spawnSync('node', [script, ...args], {
          cwd: repo.dir,
          encoding: 'utf8',
          env: environment(directory),
        })

        assert.strictEqual(result.status, code)
        assert.notStrictEqual(result[stream], '')
        assert.strictEqual(
          result[stream === 'stdout' ? 'stderr' : 'stdout'],
          '',
        )
        assert.deepStrictEqual(readdirSync(directory), [])
        assert.deepStrictEqual(worktreePaths(repo), [repo.dir])
      }),
  )

  const signals = [
    ['SIGINT', 130],
    ['SIGTERM', 143],
  ] as const
  it.live.each(signals)(
    'cleans up and exits with its own code on %s',
    ([signal, code]) =>
      Effect.gen(function* () {
        const repo = yield* setup
        const directory = yield* temporary
        const marker = join(repo.dir, 'started')
        const child = yield* Effect.acquireRelease(
          Effect.sync(() =>
            spawn(
              'node',
              [
                script,
                '--base',
                'HEAD',
                '--check',
                `touch ${marker}; sleep 60`,
              ],
              { cwd: repo.dir, env: environment(directory), stdio: 'ignore' },
            ),
          ),
          (running) => Effect.sync(() => running.kill('SIGKILL')),
        )
        const ended = new Promise<number | null>((done) => {
          child.on('exit', (status) => done(status))
        })
        while (!existsSync(marker)) yield* Effect.sleep('50 millis')
        assert.strictEqual(worktreePaths(repo).length, 2)
        child.kill(signal)

        assert.strictEqual(yield* Effect.promise(() => ended), code)
        assert.deepStrictEqual(readdirSync(directory), [])
        assert.deepStrictEqual(worktreePaths(repo), [repo.dir])
      }),
    30_000,
  )
})
