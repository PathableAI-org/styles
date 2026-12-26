/** Calls the GitHub API through the `gh` command. */

import { NodeServices } from '@effect/platform-node'
import { Context, Effect, Layer, Schema } from 'effect'
import { ChildProcess, ChildProcessSpawner } from 'effect/process'
import { runToExit, testSpawner, type TestResponse } from './process.ts'

const command = (args: ReadonlyArray<string>) => ['gh', ...args].join(' ')

/** `gh` could not be started, or ended without an exit code. */
export class GitHubCliProcessError extends Schema.TaggedError<GitHubCliProcessError>()(
  'GitHubCliProcessError',
  { args: Schema.Array(Schema.String), cause: Schema.Defect() },
) {
  override get message(): string {
    return `Could not run \`${command(this.args)}\`: ${String(this.cause)}`
  }
}

/** `gh` exited with a code other than 0. */
export class GitHubCliCommandError extends Schema.TaggedError<GitHubCliCommandError>()(
  'GitHubCliCommandError',
  {
    args: Schema.Array(Schema.String),
    exitCode: Schema.Number,
    stderr: Schema.String,
  },
) {
  override get message(): string {
    return `\`${command(this.args)}\` exited with code ${this.exitCode}: ${this.stderr.trim()}`
  }
}

export class GitHubCliInvalidJson extends Schema.TaggedError<GitHubCliInvalidJson>()(
  'GitHubCliInvalidJson',
  { args: Schema.Array(Schema.String), cause: Schema.Defect() },
) {
  override get message(): string {
    return `\`${command(this.args)}\` did not print JSON: ${String(this.cause)}`
  }
}

/** The response does not match the caller's schema. */
export class GitHubCliDecodeError extends Schema.TaggedError<GitHubCliDecodeError>()(
  'GitHubCliDecodeError',
  { args: Schema.Array(Schema.String), cause: Schema.Defect() },
) {
  override get message(): string {
    return `\`${command(this.args)}\` printed an unexpected response: ${String(this.cause)}`
  }
}

export type GitHubCliError =
  | GitHubCliProcessError
  | GitHubCliCommandError
  | GitHubCliInvalidJson
  | GitHubCliDecodeError

export interface GitHubApiOptions {
  /** `gh` sends `GET`, or `POST` when there are fields. */
  readonly method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  /** Sent as strings; `gh` reads no file and converts no type. */
  readonly fields?: Readonly<Record<string, string>>
}

/** What a test layer answers a command with. */
export type GitHubCliTestResponse = TestResponse

export class GitHubCli extends Context.Service<
  GitHubCli,
  {
    /**
     * Runs `gh api <path>` and decodes the JSON it prints. When it prints
     * nothing or only whitespace, as for 204 No Content, the schema decodes
     * `undefined`.
     */
    readonly api: <A>(
      path: string,
      schema: Schema.Decoder<A>,
      options?: GitHubApiOptions,
    ) => Effect.Effect<A, GitHubCliError>
  }
>()('@pathableai/tooling/GitHubCli') {
  /** Runs `gh` through whichever `ChildProcessSpawner` the caller provides. */
  static readonly layerNoDeps = Layer.effect(
    GitHubCli,
    Effect.gen(function* () {
      const spawner = yield* ChildProcessSpawner.ChildProcessSpawner

      const run = Effect.fn('GitHubCli.run')(function* (
        args: ReadonlyArray<string>,
      ) {
        const { stdout, stderr, exitCode } = yield* runToExit(
          spawner,
          ChildProcess.make('gh', args),
        ).pipe(
          Effect.mapError(
            (cause) => new GitHubCliProcessError({ args, cause }),
          ),
        )
        if (exitCode !== 0) {
          return yield* new GitHubCliCommandError({ args, exitCode, stderr })
        }
        return stdout
      })

      const api = Effect.fn('GitHubCli.api')(function* <A>(
        path: string,
        schema: Schema.Decoder<A>,
        options?: GitHubApiOptions,
      ) {
        const args = [
          'api',
          path,
          ...(options?.method === undefined
            ? []
            : ['--method', options.method]),
          ...Object.entries(options?.fields ?? {}).flatMap(([name, value]) => [
            '--raw-field',
            `${name}=${value}`,
          ]),
        ]
        const stdout = yield* run(args)
        const json = yield* Effect.try({
          try: (): unknown =>
            stdout.trim() === '' ? undefined : JSON.parse(stdout),
          catch: (cause) => new GitHubCliInvalidJson({ args, cause }),
        })
        return yield* Schema.decodeUnknownEffect(schema)(json).pipe(
          Effect.mapError((cause) => new GitHubCliDecodeError({ args, cause })),
        )
      })

      return GitHubCli.of({ api })
    }),
  )

  /** Runs the installed `gh`, with its own authentication. */
  static readonly layer = GitHubCli.layerNoDeps.pipe(
    Layer.provide(NodeServices.layer),
  )

  /**
   * Answers only the given commands, keyed by their arguments joined with
   * spaces, such as `api repos/o/r`, and starts no process.
   */
  static readonly layerTest = (
    responses: Readonly<Record<string, GitHubCliTestResponse>>,
  ) => GitHubCli.layerNoDeps.pipe(Layer.provide(testSpawner('gh', responses)))
}
