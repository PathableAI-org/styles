#!/usr/bin/env node
/**
 * Runs new or changed test and fixture paths against a base commit's code in
 * a throwaway worktree, and reports whether the check is red there.
 *
 *   node scripts/red-on-base.ts --base <rev> [--build <cmd>]... --check <cmd>
 *     [--expect red|green] [--] <path>...
 *
 * Exit codes: 0 expected result (red, green); 1 unexpected result
 * (passes-on-base, fails-on-base); 2 error, usage error or worktree failure;
 * 130 and 143 when SIGINT or SIGTERM stopped it. The worktree and its
 * temporary directory are removed in every case.
 *
 * A build or check that did not complete is an error, never red: one that
 * could not start (shell status 126 or 127), was killed (a signal, or shell
 * status above 128) or overflowed its output buffer.
 */
import { cpSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import { NodeRuntime, NodeServices } from '@effect/platform-node'
import { Git, type GitError } from '@pathableai/tooling/git'
import {
  Cause,
  Console,
  Context,
  Effect,
  FileSystem,
  Layer,
  Logger,
  Option,
  Path,
  Runtime,
  Schema,
  Stdio,
  Stream,
} from 'effect'
import { Argument, CliConfig, Command } from 'effect/cli'
import { ChildProcess, ChildProcessSpawner } from 'effect/process'

const TAIL_LINES = 20

// How long a stopped command may take to end before it is killed.
const FORCE_KILL_AFTER = '5 seconds'

/** The most one build or check command may write to either stream. */
export const OutputLimit = Context.Reference<number>(
  'scripts/red-on-base/OutputLimit',
  { defaultValue: () => 256 * 1024 * 1024 },
)

/** The command line is not one the program accepts. */
export class UsageError extends Schema.TaggedError<UsageError>()('UsageError', {
  message: Schema.String,
}) {}

/** The base revision does not name a commit. */
export class NotACommitError extends Schema.TaggedError<NotACommitError>()(
  'NotACommitError',
  { base: Schema.String },
) {
  override get message(): string {
    return `${this.base} is not a commit`
  }
}

/** A build failed, or a build or the check did not complete. */
export class BaseRunError extends Schema.TaggedError<BaseRunError>()(
  'BaseRunError',
  {
    /** What the command wrote. */
    output: Schema.String,
    message: Schema.String,
  },
) {}

/** A file could not be copied into the worktree. */
export class CopyError extends Schema.TaggedError<CopyError>()('CopyError', {
  message: Schema.String,
}) {}

/** A build command was empty, so no shell could run it. */
export class EmptyCommandError extends Schema.TaggedError<EmptyCommandError>()(
  'EmptyCommandError',
  {},
) {
  // The words `spawnSync` rejects an empty command with.
  override get message(): string {
    return "The argument 'file' cannot be empty. Received ''"
  }
}

/** How a build or check command ended. */
export interface ShellResult {
  /** Why the command did not complete, or null when it did. */
  readonly incomplete: string | null
  /** True when it completed with status 0. */
  readonly ok: boolean
  /** Its stdout followed by its stderr. */
  readonly output: string
}

const Environment = Schema.Record(Schema.String, Schema.String)

const SystemCause = Schema.Struct({
  reason: Schema.Struct({
    cause: Schema.Struct({ code: Schema.String }),
  }),
})

const FileCause = Schema.Struct({
  reason: Schema.Struct({
    cause: Schema.Struct({ message: Schema.String }),
  }),
})

const spawnCode = (error: unknown): string =>
  Option.match(Schema.decodeUnknownOption(SystemCause)(error), {
    onNone: () => (error instanceof Error ? error.message : String(error)),
    onSome: ({ reason }) => reason.cause.code,
  })

const fileMessage = (error: Error): string =>
  Option.match(Schema.decodeUnknownOption(FileCause)(error), {
    onNone: () => error.message,
    onSome: ({ reason }) => reason.cause.message,
  })

class OutputOverflow extends Schema.TaggedError<OutputOverflow>()(
  'OutputOverflow',
  {},
) {}

const incompleteStatus = (
  status: ChildProcessSpawner.ExitStatus,
): string | null => {
  if (status._tag === 'Signaled') return `signal ${status.signal}`
  // 126 and 127: the shell could not run the command. Above 128: the shell
  // forked the command and it was killed by signal status - 128.
  const code = Number(status.code)
  return code === 126 || code === 127 || code > 128
    ? `exit status ${code}`
    : null
}

/** Runs the build and check commands. */
export class Shell extends Context.Service<
  Shell,
  {
    /**
     * Runs `command` in a shell in `cwd`. It fails only for an empty
     * command: a command that did not complete says why in `incomplete`.
     */
    readonly run: (
      command: string,
      cwd: string,
    ) => Effect.Effect<ShellResult, EmptyCommandError>
  }
>()('scripts/red-on-base/Shell') {
  static readonly layer = Layer.effect(
    Shell,
    Effect.gen(function* () {
      const spawner = yield* ChildProcessSpawner.ChildProcessSpawner

      const run = Effect.fn('Shell.run')(function* (
        command: string,
        cwd: string,
      ) {
        if (command === '') return yield* new EmptyCommandError()
        const limit = yield* OutputLimit
        // A check that runs `node --test` must not join an outer test run.
        const { NODE_TEST_CONTEXT: _context, ...env } =
          yield* Schema.decodeUnknownEffect(Environment)({
            ...process.env,
          }).pipe(Effect.orDie)
        const stdout: Array<Uint8Array> = []
        const stderr: Array<Uint8Array> = []
        const collect = <E>(
          stream: Stream.Stream<Uint8Array, E>,
          into: Array<Uint8Array>,
        ) => {
          let size = 0
          return Stream.runForEach(stream, (chunk) => {
            into.push(chunk)
            size += chunk.length
            return size > limit
              ? Effect.fail(new OutputOverflow())
              : Effect.void
          })
        }
        const ending = yield* Effect.gen(function* () {
          const handle = yield* spawner.spawn(
            ChildProcess.make(command, [], {
              cwd,
              env,
              extendEnv: false,
              forceKillAfter: FORCE_KILL_AFTER,
              shell: true,
              stdin: Stream.empty,
            }),
          )
          const [, , status] = yield* Effect.all(
            [
              collect(handle.stdout, stdout),
              collect(handle.stderr, stderr),
              handle.exitStatus,
            ],
            { concurrency: 'unbounded' },
          )
          return status
        }).pipe(
          Effect.scoped,
          Effect.match({
            onFailure: (error) =>
              error._tag === 'OutputOverflow'
                ? { incomplete: 'spawnSync ENOBUFS', ok: false }
                : { incomplete: `spawnSync ${spawnCode(error)}`, ok: false },
            onSuccess: (status) => {
              const why = incompleteStatus(status)
              return {
                incomplete: why,
                ok:
                  why === null &&
                  status._tag === 'Exited' &&
                  Number(status.code) === 0,
              }
            },
          }),
        )
        const text = (chunks: ReadonlyArray<Uint8Array>) =>
          Buffer.concat(chunks).toString('utf8')
        return {
          ...ending,
          output: `${text(stdout)}${text(stderr)}`,
        }
      })

      return Shell.of({ run })
    }),
  )

  /** Answers each command from `results` and starts no process. */
  static readonly layerTest = (
    results: Readonly<Record<string, ShellResult>>,
  ) =>
    Layer.succeed(
      Shell,
      Shell.of({
        run: (command) => {
          const result = results[command]
          return result === undefined
            ? Effect.die(new Error(`no test result for \`${command}\``))
            : Effect.succeed(result)
        },
      }),
    )
}

/** Copies working-tree paths into the worktree. */
export class TreeCopy extends Context.Service<
  TreeCopy,
  {
    /** Copies the file or directory `from` to `to`, replacing files. */
    readonly copy: (from: string, to: string) => Effect.Effect<void, CopyError>
  }
>()('scripts/red-on-base/TreeCopy') {
  // Not `FileSystem.copy`: it keeps a relative symbolic link verbatim, where
  // `cpSync` points the copy at the working tree's file.
  static readonly layer = Layer.succeed(
    TreeCopy,
    TreeCopy.of({
      copy: (from, to) =>
        Effect.try({
          try: () => {
            mkdirSync(dirname(to), { recursive: true })
            cpSync(from, to, { recursive: true })
          },
          catch: (cause) =>
            new CopyError({
              message: cause instanceof Error ? cause.message : String(cause),
            }),
        }),
    }),
  )

  static readonly layerTest = (
    copy: (from: string, to: string) => Effect.Effect<void, CopyError>,
  ) => Layer.succeed(TreeCopy, TreeCopy.of({ copy }))
}

const tail = (text: string) =>
  text.trimEnd().split('\n').slice(-TAIL_LINES).join('\n')

const Options = Schema.Struct({
  base: Schema.String,
  build: Schema.Array(Schema.String),
  check: Schema.String,
  expect: Schema.Literals(['red', 'green']),
  paths: Schema.Array(Schema.String),
})

/** A parsed command line. */
export type Options = typeof Options.Type

/**
 * Parses the command line. `--base`, `--build`, `--check` and `--expect` each
 * take the next argument, whatever it looks like. Every path must exist inside
 * `root`, the repository root.
 */
export const parseArgs = Effect.fnUntraced(function* (
  argv: ReadonlyArray<string>,
  root: string,
) {
  const fs = yield* FileSystem.FileSystem
  const path = yield* Path.Path
  const options = {
    base: '',
    build: [] as Array<string>,
    check: '',
    expect: 'red',
    paths: [] as Array<string>,
  }
  const rest = [...argv]
  while (rest.length > 0) {
    const arg = rest.shift() ?? ''
    if (arg === '--') {
      options.paths.push(...rest.splice(0))
    } else if (
      arg === '--base' ||
      arg === '--build' ||
      arg === '--check' ||
      arg === '--expect'
    ) {
      const next = rest.shift()
      if (next === undefined) {
        return yield* new UsageError({ message: `${arg} needs a value` })
      }
      if (arg === '--build') options.build.push(next)
      else if (arg === '--base') options.base = next
      else if (arg === '--check') options.check = next
      else options.expect = next
    } else if (arg.startsWith('--')) {
      return yield* new UsageError({ message: `Unknown option ${arg}` })
    } else {
      options.paths.push(arg)
    }
  }
  if (!options.base) {
    return yield* new UsageError({ message: '--base is required' })
  }
  if (!options.check) {
    return yield* new UsageError({ message: '--check is required' })
  }
  const parsed = yield* Schema.decodeUnknownEffect(Options)(options).pipe(
    Effect.mapError(
      () => new UsageError({ message: '--expect must be red or green' }),
    ),
  )
  for (const given of parsed.paths) {
    const full = path.resolve(root, given)
    const inside = path.relative(root, full)
    if (inside.startsWith('..') || path.isAbsolute(inside)) {
      return yield* new UsageError({
        message: `Path ${given} is outside the repository`,
      })
    }
    if (!(yield* fs.exists(full).pipe(Effect.orElseSucceed(() => false)))) {
      return yield* new UsageError({
        message: `Path ${given} does not exist in the working tree`,
      })
    }
  }
  return parsed
})

/** The verdict of one run, its exit code and the report to print. */
export interface Result {
  readonly verdict:
    'red' | 'green' | 'passes-on-base' | 'fails-on-base' | 'error'
  readonly code: 0 | 1 | 2
  readonly output: string
}

const failed = (output: string): Result => ({
  code: 2,
  output,
  verdict: 'error',
})

/** The text of a failure, as it follows `Error: `. */
const failureText = (
  error:
    | GitError
    | UsageError
    | CopyError
    | NotACommitError
    | EmptyCommandError
    | Error,
) => {
  if ('_tag' in error) {
    // These two keep the wording of `execFileSync`.
    if (error._tag === 'GitCommandError') {
      return `Command failed: git ${error.args.join(' ')}${error.stderr === '' ? '' : `\n${error.stderr}`}`
    }
    if (error._tag === 'GitProcessError') {
      return `spawnSync git ${spawnCode(error.cause)}`
    }
  }
  return fileMessage(error)
}

const defectText = (defect: unknown) =>
  defect instanceof Error ? defect.message : String(defect)

/** Runs `git` in `cwd` and returns its stdout without surrounding space. */
const gitText = Effect.fnUntraced(function* (
  cwd: string,
  args: ReadonlyArray<string>,
) {
  const git = yield* Git
  return yield* Schema.decodeEffect(Schema.Trim)(
    yield* git.run(cwd, args),
  ).pipe(Effect.orDie)
})

/**
 * Makes a temporary directory with a detached worktree of `sha` in it, for the
 * life of the scope. Returns the worktree's path.
 */
const baseWorktree = Effect.fnUntraced(function* (root: string, sha: string) {
  const fs = yield* FileSystem.FileSystem
  const path = yield* Path.Path
  const temp = yield* Effect.acquireRelease(
    fs.makeTempDirectory({ prefix: 'red-on-base-' }),
    (directory) =>
      fs
        .remove(directory, { force: true, recursive: true })
        .pipe(
          Effect.orDie,
          Effect.ensuring(Effect.ignore(Git.pruneWorktrees(root))),
        ),
  )
  const worktree = path.join(yield* fs.realPath(temp), 'base')
  yield* Effect.acquireRelease(
    Git.addWorktree(root, worktree, sha, { detach: true }),
    () =>
      // A worktree that stays registered is pruned above.
      Effect.ignore(Git.removeWorktree(root, worktree, { force: true })),
  )
  return worktree
})

/** What to run, and where. */
export interface Run {
  readonly root: string
  readonly base: string
  readonly paths: ReadonlyArray<string>
  readonly build?: ReadonlyArray<string>
  readonly check: string
  readonly expect?: 'red' | 'green'
}

const checkOnBase = Effect.fnUntraced(function* (
  { root, paths, build = [], check, expect = 'red' }: Run,
  sha: string,
) {
  const path = yield* Path.Path
  const shell = yield* Shell
  const tree = yield* TreeCopy
  const worktree = yield* baseWorktree(root, sha)
  for (const given of paths) {
    // A copy cannot be stopped part way, so clean-up waits for it.
    yield* Effect.uninterruptible(
      tree.copy(path.join(root, given), path.join(worktree, given)),
    )
  }
  for (const command of build) {
    const built = yield* shell.run(command, worktree)
    if (!built.ok) {
      return yield* new BaseRunError({
        output: built.output,
        message: built.incomplete
          ? `base build did not complete (${built.incomplete}): ${command}`
          : `base build failed: ${command}`,
      })
    }
  }
  const checked = yield* shell.run(check, worktree)
  if (checked.incomplete) {
    return yield* new BaseRunError({
      output: checked.output,
      message: `check did not complete (${checked.incomplete})`,
    })
  }
  const [verdict, explanation, code] =
    expect === 'red'
      ? checked.ok
        ? ([
            'passes-on-base',
            'check passes on base, so it proves nothing',
            1,
          ] as const)
        : (['red', 'check fails on base', 0] as const)
      : checked.ok
        ? (['green', 'check passes on base', 0] as const)
        : (['fails-on-base', 'check fails on base', 1] as const)
  return {
    code,
    output: `${tail(checked.output)}\nVerdict: ${verdict}: ${explanation}`,
    verdict,
  } satisfies Result
})

/**
 * Runs the check on the base commit. Every failure and defect is an `error`
 * result; only an interruption ends the effect otherwise.
 */
export const redOnBase = (options: Run) =>
  gitText(options.root, [
    'rev-parse',
    '--verify',
    `${options.base}^{commit}`,
  ]).pipe(
    Effect.mapError(() => new NotACommitError({ base: options.base })),
    Effect.flatMap((sha) => Effect.scoped(checkOnBase(options, sha))),
    Effect.catch((error) =>
      Effect.succeed(
        failed(
          error._tag === 'BaseRunError'
            ? `${tail(error.output)}\nVerdict: error: ${error.message}`
            : `Error: ${failureText(error)}`,
        ),
      ),
    ),
    Effect.catchDefect((defect) =>
      Effect.succeed(failed(`Error: ${defectText(defect)}`)),
    ),
  )

/** Ends the program with a code after its output is written. */
class ExitStatus extends Schema.TaggedError<ExitStatus>()('ExitStatus', {
  code: Schema.Literals([1, 2]),
}) {
  readonly [Runtime.errorReported] = false
  get [Runtime.errorExitCode](): number {
    return this.code
  }
}

const run = Effect.fnUntraced(function* (argv: ReadonlyArray<string>) {
  const path = yield* Path.Path
  const root = yield* gitText(path.resolve('.'), [
    'rev-parse',
    '--show-toplevel',
  ])
  return { root, ...(yield* parseArgs(argv, root)) }
})

// The operands are taken whole and read by `parseArgs`: `Flag` definitions
// would accept forms such as `--base=x` and word the errors differently.
const command = Command.make(
  'red-on-base',
  { argv: Argument.String('argument').pipe(Argument.variadic()) },
  ({ argv }) =>
    Effect.gen(function* () {
      // A command line that cannot be run is reported on standard error, and
      // the result of a run on standard output.
      const options = yield* run(argv).pipe(
        Effect.catchDefect((defect) =>
          Effect.fail(new UsageError({ message: defectText(defect) })),
        ),
        Effect.catch((error) =>
          Console.error(`Error: ${failureText(error)}`).pipe(
            Effect.andThen(Effect.fail(new ExitStatus({ code: 2 }))),
          ),
        ),
      )
      const result = yield* redOnBase(options)
      yield* Console.log(result.output)
      if (result.code !== 0) {
        return yield* new ExitStatus({ code: result.code })
      }
    }),
)

// After `--` every argument is an operand, so `effect/cli` reads none as a flag.
const program = Effect.gen(function* () {
  const stdio = yield* Stdio.Stdio
  const argv = yield* stdio.args
  yield* Command.runWith(command, { version: '1.0.0' })(['--', ...argv])
}).pipe(Effect.provide(CliConfig.layer({ builtIns: [] })))

// Errors that are not already reported go to standard error.
const main = program.pipe(
  Effect.tapCause((cause) =>
    Runtime.getErrorReported(Cause.squash(cause))
      ? Effect.logError(cause)
      : Effect.void,
  ),
  Effect.provideService(Logger.LogToStderr, true),
)

const layer = Layer.mergeAll(Shell.layer, TreeCopy.layer, Git.layer).pipe(
  Layer.provideMerge(NodeServices.layer),
)

// Not `import.meta.main`: the root's engines allow Node 24.0 and 24.1, which
// lack it, and there the program would print nothing and exit 0.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // The runner interrupts the program on either signal, and its own teardown
  // would exit 130 for both.
  let signalled: number | undefined
  process.once('SIGINT', () => {
    signalled ??= 130
  })
  process.once('SIGTERM', () => {
    signalled ??= 143
  })
  main.pipe(
    Effect.provide(layer),
    NodeRuntime.runMain({
      disableErrorReporting: true,
      teardown: (result, onExit) => {
        if (signalled === undefined) Runtime.defaultTeardown(result, onExit)
        else onExit(signalled)
      },
    }),
  )
}
