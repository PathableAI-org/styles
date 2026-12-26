/** Runs the `git` command in a directory the caller chooses. */

import { NodeServices } from '@effect/platform-node'
import { Context, Effect, Layer, Schema } from 'effect'
import { ChildProcess, ChildProcessSpawner } from 'effect/process'
import { runToExit, testSpawner, type TestResponse } from './process.ts'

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

export type GitError = GitProcessError | GitCommandError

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

      return Git.of({ run, lines })
    }),
  )

  /** Runs the installed `git`. */
  static readonly layer = Git.layerNoDeps.pipe(
    Layer.provide(NodeServices.layer),
  )

  /**
   * Answers only the given commands, keyed by their arguments joined with
   * spaces, and starts no process.
   */
  static readonly layerTest = (
    responses: Readonly<Record<string, GitTestResponse>>,
  ) => Git.layerNoDeps.pipe(Layer.provide(testSpawner('git', responses)))
}
