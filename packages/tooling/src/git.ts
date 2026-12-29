/** Runs the `git` command in a directory the caller chooses. */

// Sub-path imports only: the hook that uses `Git` starts on every Bash call,
// and loading the barrels adds to that start-up time.
import * as Context from 'effect/Context'
import type * as Duration from 'effect/Duration'
import * as Effect from 'effect/Effect'
import * as Layer from 'effect/Layer'
import * as ChildProcess from 'effect/process/ChildProcess'
import * as ChildProcessSpawner from 'effect/process/ChildProcessSpawner'
import * as Schema from 'effect/Schema'
import * as Stream from 'effect/Stream'
import { nodeSpawnerLayer } from './node-spawner.ts'
import {
  runToExit,
  runToExitBytes,
  testSpawner,
  type TestResponse,
} from './process.ts'

const command = (args: ReadonlyArray<string>) => ['git', ...args].join(' ')

/** `git` could not be started, or ended without an exit code. */
export class GitProcessError extends Schema.TaggedError<GitProcessError>()(
  'GitProcessError',
  {
    cwd: Schema.String,
    args: Schema.Array(Schema.String),
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    return `Could not run \`${command(this.args)}\` in ${this.cwd}: ${String(this.cause)}`
  }
}

/** `git` exited with a code other than 0. */
export class GitCommandError extends Schema.TaggedError<GitCommandError>()(
  'GitCommandError',
  {
    cwd: Schema.String,
    args: Schema.Array(Schema.String),
    exitCode: Schema.Number,
    stderr: Schema.String,
  },
) {
  override get message(): string {
    return `\`${command(this.args)}\` in ${this.cwd} exited with code ${this.exitCode}: ${this.stderr.trim()}`
  }
}

/** `git` had not ended within the time `capture` allows, and was stopped. */
export class GitTimeoutError extends Schema.TaggedError<GitTimeoutError>()(
  'GitTimeoutError',
  {
    cwd: Schema.String,
    args: Schema.Array(Schema.String),
  },
) {
  override get message(): string {
    return `\`${command(this.args)}\` in ${this.cwd} timed out`
  }
}

export type GitError = GitProcessError | GitCommandError

/** How `capture` runs a command. */
export interface GitCaptureOptions {
  /** Written to stdin, which is then closed. Without it stdin is not read. */
  readonly input?: string
  /** How long `git` may run before it is stopped. */
  readonly timeout?: Duration.Input
}

/** What a command wrote and the code it exited with. */
export interface GitCapture {
  readonly stdout: Uint8Array
  readonly stderr: string
  readonly exitCode: number
}

/** What a test layer answers a command with. */
export type GitTestResponse = TestResponse

// These would make git use another repository or index than the directory's.
const unsetRepositoryVariables = {
  GIT_DIR: undefined,
  GIT_WORK_TREE: undefined,
  GIT_COMMON_DIR: undefined,
  GIT_INDEX_FILE: undefined,
  GIT_OBJECT_DIRECTORY: undefined,
}

export class Git extends Context.Service<
  Git,
  {
    /** Runs `git` with `args` in `cwd` and returns its stdout unchanged. */
    readonly run: (
      cwd: string,
      args: ReadonlyArray<string>,
    ) => Effect.Effect<string, GitError>
    /** Like `run`, split into lines without their line endings. */
    readonly lines: (
      cwd: string,
      args: ReadonlyArray<string>,
    ) => Effect.Effect<ReadonlyArray<string>, GitError>
    /**
     * Runs `git` and returns stdout as bytes with the exit code. A code other
     * than 0 is not a failure.
     */
    readonly capture: (
      cwd: string,
      args: ReadonlyArray<string>,
      options?: GitCaptureOptions,
    ) => Effect.Effect<GitCapture, GitProcessError | GitTimeoutError>
  }
>()('@pathableai/tooling/Git') {
  /** Runs `git` through whichever `ChildProcessSpawner` the caller provides. */
  static readonly layerNoDeps = Layer.effect(
    Git,
    Effect.gen(function* () {
      const spawner = yield* ChildProcessSpawner.ChildProcessSpawner

      const run = Effect.fn('Git.run')(function* (
        cwd: string,
        args: ReadonlyArray<string>,
      ) {
        const { stdout, stderr, exitCode } = yield* runToExit(
          spawner,
          ChildProcess.make('git', args, {
            cwd,
            env: unsetRepositoryVariables,
            extendEnv: true,
          }),
        ).pipe(
          Effect.mapError((cause) => new GitProcessError({ cwd, args, cause })),
        )
        if (exitCode !== 0) {
          return yield* new GitCommandError({ cwd, args, exitCode, stderr })
        }
        return stdout
      })

      const lines = Effect.fn('Git.lines')(function* (
        cwd: string,
        args: ReadonlyArray<string>,
      ) {
        const stdout = yield* run(cwd, args)
        const split = stdout.split(/\r?\n/u)
        return split.at(-1) === '' ? split.slice(0, -1) : split
      })

      const capture = Effect.fn('Git.capture')(function* (
        cwd: string,
        args: ReadonlyArray<string>,
        options: GitCaptureOptions = {},
      ) {
        const { input, timeout } = options
        const ran = runToExitBytes(
          spawner,
          ChildProcess.make('git', args, {
            cwd,
            env: unsetRepositoryVariables,
            extendEnv: true,
            stdin:
              input === undefined
                ? 'ignore'
                : Stream.succeed(new TextEncoder().encode(input)),
          }),
        ).pipe(
          Effect.mapError((cause) => new GitProcessError({ cwd, args, cause })),
        )
        return yield* timeout === undefined
          ? ran
          : Effect.timeoutOrElse(ran, {
              duration: timeout,
              orElse: () => Effect.fail(new GitTimeoutError({ cwd, args })),
            })
      })

      return Git.of({ run, lines, capture })
    }),
  )

  /**
   * Adds a worktree of the repository at `cwd` in `path`, with `commitish`
   * checked out. With `detach`, its HEAD is detached.
   */
  static readonly addWorktree = (
    cwd: string,
    path: string,
    commitish: string,
    options: { readonly detach?: boolean } = {},
  ): Effect.Effect<void, GitError, Git> =>
    Git.use((git) =>
      git.run(cwd, [
        'worktree',
        'add',
        ...(options.detach === true ? ['--detach'] : []),
        path,
        commitish,
      ]),
    ).pipe(Effect.asVoid)

  /**
   * Removes the worktree in `path`. `force` removes it even with modified or
   * untracked files.
   */
  static readonly removeWorktree = (
    cwd: string,
    path: string,
    options: { readonly force?: boolean } = {},
  ): Effect.Effect<void, GitError, Git> =>
    Git.use((git) =>
      git.run(cwd, [
        'worktree',
        'remove',
        ...(options.force === true ? ['--force'] : []),
        path,
      ]),
    ).pipe(Effect.asVoid)

  /** Forgets the worktrees whose directories are gone. */
  static readonly pruneWorktrees = (
    cwd: string,
  ): Effect.Effect<void, GitError, Git> =>
    Git.use((git) => git.run(cwd, ['worktree', 'prune'])).pipe(Effect.asVoid)

  /** Runs the installed `git`. */
  static readonly layer = Git.layerNoDeps.pipe(Layer.provide(nodeSpawnerLayer))

  /**
   * Answers only the given commands, keyed by their arguments joined with
   * spaces, and starts no process.
   */
  static readonly layerTest = (
    responses: Readonly<Record<string, GitTestResponse>>,
  ) => Git.layerNoDeps.pipe(Layer.provide(testSpawner('git', responses)))
}
