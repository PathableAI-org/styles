#!/usr/bin/env node
/**
 * Target-aware Storybook test runner.
 *
 * Owns, per registered target, the build → serve → ready → test → cleanup
 * lifecycle. `styles` is registered first as the Styles-first owner of shared
 * component-behavior contracts (`@pathable/storybook-contracts`). Unknown
 * targets, occupied ports, missing build output, missing stories and test
 * failures are hard failures, never silently skipped.
 *
 *   node scripts/test-storybook.ts              # run all targets sequentially
 *   node scripts/test-storybook.ts styles       # run only the styles target
 *   node scripts/test-storybook.ts styles --filter <registered-prefix> # narrow to tagged stories
 *
 * Exit codes: 0 every target passed; 1 usage error or a failed target; 130 and
 * 143 when SIGINT or SIGTERM stopped it.
 */
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { NodeRuntime, NodeServices } from '@effect/platform-node'
import {
  Cause,
  Console,
  Context,
  Effect,
  FileSystem,
  Layer,
  Logger,
  Option,
  Runtime,
  Schedule,
  Schema,
  Scope,
  Stdio,
} from 'effect'
import { Argument, CliConfig, Command } from 'effect/cli'
import { ChildProcess, ChildProcessSpawner } from 'effect/process'

// The package ships no type declarations.
const serveHandler = createRequire(import.meta.url)('serve-handler') as (
  request: IncomingMessage,
  response: ServerResponse,
  options: { readonly public: string },
) => Promise<void>

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// How long a stopped command may take to end before it is killed.
const FORCE_KILL_AFTER = '5 seconds'

/** What the runner needs to know to build, serve and test one Storybook. */
export interface Target {
  readonly name: string
  readonly storybookWorkspace: string
  readonly buildCommands: ReadonlyArray<ReadonlyArray<string>>
  readonly staticDirectory: string
  readonly port: number
  readonly capabilities: ReadonlyArray<string>
  /** Story IDs that must exist in the built catalog, by name. */
  readonly fixtures: Readonly<Record<string, string>>
  /** The story tag for each story-id prefix that `--filter` accepts. */
  readonly filters: Readonly<Record<string, string>>
  readonly sharedContracts: boolean
}

/**
 * The registered targets, in the order a run without target names takes them.
 * The `styles` target is first (Styles-first ownership).
 */
export const targets: Readonly<Record<string, Target>> = {
  styles: {
    name: 'styles',
    storybookWorkspace: '@pathable/storybook',
    buildCommands: [
      ['pnpm', '--filter', '@pathable/storybook-contracts', 'build'],
      ['pnpm', '--filter', '@pathableai/styles', 'build'],
      ['pnpm', '--filter', '@pathable/storybook', 'build-storybook'],
    ],
    staticDirectory: 'apps/storybook/storybook-static',
    port: 6006,
    // The styles Storybook now shows only the generated component pages and
    // fixture stories, which carry no shared behavior contracts.
    capabilities: [],
    fixtures: {},
    filters: {},
    sharedContracts: false,
  },
}

/** The targets a run chooses from. */
export const Targets = Context.Reference<Readonly<Record<string, Target>>>(
  'scripts/test-storybook/Targets',
  { defaultValue: () => targets },
)

/** The command line is not one the program accepts. */
export class UsageError extends Schema.TaggedError<UsageError>()('UsageError', {
  message: Schema.String,
}) {}

/** A target is unknown or its registration is incomplete. */
export class TargetError extends Schema.TaggedError<TargetError>()(
  'TargetError',
  { message: Schema.String },
) {}

/** A build or test command did not start or did not succeed. */
export class CommandError extends Schema.TaggedError<CommandError>()(
  'CommandError',
  { message: Schema.String },
) {}

/** The built Storybook lacks something the target registers or asks for. */
export class CatalogError extends Schema.TaggedError<CatalogError>()(
  'CatalogError',
  { message: Schema.String },
) {}

/** A file's text is not JSON; the message is the parser's. */
class JsonSyntaxError extends Schema.TaggedError<JsonSyntaxError>()(
  'JsonSyntaxError',
  { message: Schema.String },
) {}

/** The static server did not start or did not become ready. */
export class ServerError extends Schema.TaggedError<ServerError>()(
  'ServerError',
  { message: Schema.String },
) {}

const SystemCause = Schema.Struct({
  reason: Schema.Struct({
    cause: Schema.Struct({ message: Schema.String }),
  }),
})

/** The message of the Node error under a platform error, if there is one. */
const systemMessage = (error: Error): string =>
  Option.match(Schema.decodeUnknownOption(SystemCause)(error), {
    onNone: () => error.message,
    onSome: ({ reason }) => reason.cause.message,
  })

interface ServeOptions {
  /** The target's name, for messages. */
  readonly name: string
  readonly port: number
  readonly directory: string
}

/** The static server of a built Storybook, and the request that probes it. */
export class StaticServer extends Context.Service<
  StaticServer,
  {
    /** Serves `directory` on 127.0.0.1 until the scope closes. */
    readonly serve: (
      options: ServeOptions,
    ) => Effect.Effect<void, ServerError, Scope.Scope>
    /**
     * True when `url`, following redirects, ends in a success response or in a
     * 301 that names no location.
     */
    readonly probe: (url: string) => Effect.Effect<boolean>
  }
>()('scripts/test-storybook/StaticServer') {
  static readonly layer = Layer.succeed(
    StaticServer,
    StaticServer.of({
      serve: ({ name, port, directory }) =>
        Effect.acquireRelease(
          Effect.callback<ReturnType<typeof createServer>, ServerError>(
            (resume) => {
              const server = createServer((request, response) => {
                void serveHandler(request, response, {
                  public: directory,
                }).catch((error: Error) => {
                  console.error(
                    `Target "${name}" static server request failed: ${error.message}`,
                  )
                  if (!response.headersSent) response.writeHead(500)
                  response.end('Internal Server Error')
                })
              })
              server.once('error', (error: NodeJS.ErrnoException) => {
                resume(
                  Effect.fail(
                    new ServerError({
                      message:
                        error.code === 'EADDRINUSE'
                          ? `Target "${name}" port ${port} is already in use. Stop the existing process or choose another port.`
                          : `Target "${name}" static server failed to start: ${error.message}`,
                    }),
                  ),
                )
              })
              server.listen(port, '127.0.0.1', () =>
                resume(Effect.succeed(server)),
              )
            },
          ),
          (server) =>
            Effect.callback<void>((resume) => {
              server.close((error) =>
                resume(error ? Effect.die(error) : Effect.void),
              )
              server.closeAllConnections()
            }),
        ).pipe(Effect.asVoid),
      probe: (url) =>
        Effect.tryPromise((signal) => fetch(url, { signal })).pipe(
          Effect.map((response) => response.ok || response.status === 301),
          // Still starting.
          Effect.orElseSucceed(() => false),
        ),
    }),
  )
}

/** Fails unless the target has complete, explicit metadata. */
export const validateTarget = Effect.fnUntraced(function* (target: Target) {
  const missing = (
    ['storybookWorkspace', 'staticDirectory', 'port'] as const
  ).filter((key) => !target[key])
  if (missing.length > 0) {
    return yield* new TargetError({
      message: `Target "${target.name}" is missing required metadata: ${missing.join(', ')}`,
    })
  }
  if (target.sharedContracts && target.capabilities.length === 0) {
    return yield* new TargetError({
      message: `Target "${target.name}" declares no shared capabilities.`,
    })
  }
})

const getTarget = Effect.fnUntraced(function* (name: string) {
  const registered = yield* Targets
  const target = Object.hasOwn(registered, name) ? registered[name] : undefined
  if (target === undefined) {
    return yield* new TargetError({
      message: `Unknown Storybook target "${name}". Expected one of: ${Object.keys(registered).join(', ')}`,
    })
  }
  return target
})

/** Runs a command from the repository root with this process's streams. */
const runCommand = Effect.fn('runCommand')(function* (
  command: string,
  args: ReadonlyArray<string>,
  env: Readonly<Record<string, string>> = {},
) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner
  const label = `${command} ${args.join(' ')}`
  const options = {
    cwd: repositoryRoot,
    // The command stays in this process group, so a terminal's Ctrl-C reaches it.
    detached: false,
    env,
    extendEnv: true,
    forceKillAfter: FORCE_KILL_AFTER,
    stdin: 'inherit',
    stdout: 'inherit',
    stderr: 'inherit',
  } as const
  // Windows finds `pnpm` only through a shell, which takes one whole line.
  const child =
    process.platform === 'win32'
      ? ChildProcess.make(label, [], { ...options, shell: true })
      : ChildProcess.make(command, args, options)
  const status = yield* spawner.spawn(child).pipe(
    Effect.flatMap((handle) => handle.exitStatus),
    Effect.scoped,
    Effect.mapError(
      (error) =>
        new CommandError({
          message: `Unable to start ${label}: ${systemMessage(error)}`,
        }),
    ),
  )
  if (status._tag === 'Signaled') {
    return yield* new CommandError({
      message: `${label} failed with signal ${status.signal}`,
    })
  }
  if (Number(status.code) !== 0) {
    return yield* new CommandError({
      message: `${label} failed with exit code ${status.code}`,
    })
  }
})

const Entries = Schema.Record(
  Schema.String,
  Schema.Struct({ tags: Schema.optional(Schema.Array(Schema.String)) }),
)

const CatalogIndex = Schema.Struct({
  entries: Schema.optional(Schema.NullOr(Entries)),
  stories: Schema.optional(Schema.NullOr(Entries)),
})

// Not `Schema.fromJsonString`: its message leaves out where the syntax is wrong.
const parseJson = (text: string) =>
  Effect.try({
    try: (): unknown => JSON.parse(text),
    catch: (cause) =>
      new JsonSyntaxError({
        message: cause instanceof Error ? cause.message : String(cause),
      }),
  })

const getFilterTag = Effect.fnUntraced(function* (
  target: Target,
  prefix: string,
) {
  const tag = target.filters[prefix]
  if (!tag) {
    return yield* new CatalogError({
      message: `Target "${target.name}" has no registered filter for story-id prefix "${prefix}". Known filters: ${Object.keys(target.filters).join(', ') || '(none)'}`,
    })
  }
  return tag
})

/**
 * Fails unless every registered fixture story, and the filter if one is given,
 * is in the built Storybook index.
 */
const validateCatalog = Effect.fnUntraced(function* (
  target: Target,
  prefix: string | undefined,
) {
  const fs = yield* FileSystem.FileSystem
  const indexPath = resolve(
    repositoryRoot,
    target.staticDirectory,
    'index.json',
  )
  const index = yield* fs.readFileString(indexPath).pipe(
    Effect.flatMap(parseJson),
    Effect.flatMap((parsed) =>
      Schema.decodeUnknownEffect(CatalogIndex)(parsed),
    ),
    Effect.mapError(
      (error) =>
        new CatalogError({
          message: `Target "${target.name}" has no readable built Storybook index at ${indexPath}: ${systemMessage(error)}`,
        }),
    ),
  )
  const entries = index.entries ?? index.stories ?? {}
  const fixtureIds = Object.values(target.fixtures)
  const missing = fixtureIds.filter((id) => !entries[id])
  if (missing.length > 0) {
    return yield* new CatalogError({
      message: `Target "${target.name}" registers fixtures whose story IDs are missing from the built catalog: ${missing.join(', ')}`,
    })
  }
  if (prefix === undefined) return
  const tag = yield* getFilterTag(target, prefix)
  const matching = fixtureIds.filter((id) => id.startsWith(prefix))
  if (matching.length === 0) {
    return yield* new CatalogError({
      message: `Target "${target.name}" filter "${prefix}" does not match any registered fixture story ID.`,
    })
  }
  const untagged = matching.filter((id) => !entries[id]?.tags?.includes(tag))
  if (untagged.length > 0) {
    return yield* new CatalogError({
      message: `Target "${target.name}" filter "${prefix}" maps to tag "${tag}", but these registered fixtures do not carry it: ${untagged.join(', ')}`,
    })
  }
})

/** Probes the server every 250 ms, for at most 30 seconds. */
const waitForReady = Effect.fnUntraced(function* (target: Target) {
  const server = yield* StaticServer
  const url = `http://127.0.0.1:${target.port}`
  yield* server.probe(`${url}/index.html`).pipe(
    Effect.timeoutOrElse({
      duration: '1 second',
      orElse: () => Effect.succeed(false),
    }),
    Effect.repeat({
      schedule: Schedule.spaced('250 millis'),
      until: (ready) => ready,
    }),
    Effect.timeoutOrElse({
      duration: '30 seconds',
      orElse: () =>
        Effect.fail(
          new ServerError({
            message: `Target "${target.name}" catalog was not ready within 30 seconds at ${url}.`,
          }),
        ),
    }),
  )
  return url
})

const runTest = Effect.fnUntraced(function* (
  target: Target,
  url: string,
  prefix: string | undefined,
) {
  const tags =
    prefix === undefined
      ? []
      : ['--includeTags', yield* getFilterTag(target, prefix)]
  yield* runCommand(
    'pnpm',
    [
      '--filter',
      target.storybookWorkspace,
      'exec',
      'test-storybook',
      '--url',
      url,
      '--index-json',
      ...tags,
    ],
    { STORYBOOK_TARGET: target.name, STORYBOOK_URL: url },
  )
})

const runTarget = Effect.fn('runTarget')(function* (
  name: string,
  prefix: string | undefined,
) {
  const fs = yield* FileSystem.FileSystem
  const server = yield* StaticServer
  const target = yield* getTarget(name)
  yield* validateTarget(target)

  yield* Console.log(`\n=== Storybook target: ${target.name} ===`)

  for (const [command = '', ...args] of target.buildCommands) {
    yield* runCommand(command, args)
  }

  const directory = resolve(repositoryRoot, target.staticDirectory)
  yield* fs.access(directory).pipe(
    Effect.mapError(
      (error) =>
        new CatalogError({
          message: `Target "${target.name}" static directory "${target.staticDirectory}" is unavailable: ${systemMessage(error)}`,
        }),
    ),
  )
  yield* validateCatalog(target, prefix)

  yield* Effect.gen(function* () {
    yield* server.serve({ name: target.name, port: target.port, directory })
    const url = yield* waitForReady(target)
    yield* runTest(target, url, prefix)
    yield* Console.log(`✓ Target "${target.name}" passed.`)
  }).pipe(Effect.scoped)
})

/**
 * Parses the command line: target names, and `--filter <prefix>` or
 * `--filter=<prefix>`. Every other argument is a target name.
 */
const parseArgs = Effect.fnUntraced(function* (argv: ReadonlyArray<string>) {
  const names: Array<string> = []
  let filter: string | undefined
  const rest = [...argv]
  while (rest.length > 0) {
    const arg = rest.shift() ?? ''
    let value: string | undefined
    if (arg === '--filter') {
      const next = rest.shift()
      value = next?.startsWith('-') ? '' : (next ?? '')
    } else if (arg.startsWith('--filter=')) {
      value = arg.slice('--filter='.length)
    } else {
      names.push(arg)
      continue
    }
    if (value === '') {
      return yield* new UsageError({
        message: 'Error: --filter requires a registered story-id prefix.',
      })
    }
    filter = value
  }
  return { names, filter }
})

/** Ends the program with exit code 1 after its output is written. */
export class ExitStatus extends Schema.TaggedError<ExitStatus>()(
  'ExitStatus',
  {},
) {
  readonly [Runtime.errorReported] = false
}

const reportFailure = (message: string) =>
  Console.error(`\nStorybook target failed: ${message}`).pipe(Effect.as(false))

/** Runs the targets in turn and stops at the first that fails. */
const runTargets = Effect.fnUntraced(function* (argv: ReadonlyArray<string>) {
  const { names, filter } = yield* parseArgs(argv)
  const chosen = names.length > 0 ? names : Object.keys(yield* Targets)
  let passed = 0
  for (const name of chosen) {
    const succeeded = yield* runTarget(name, filter).pipe(
      Effect.as(true),
      Effect.catch((error) => reportFailure(error.message)),
      Effect.catchDefect((defect) =>
        reportFailure(
          defect instanceof Error ? defect.message : String(defect),
        ),
      ),
    )
    if (!succeeded) break
    passed += 1
  }
  if (chosen.length > 1) {
    yield* Console.log(
      `\n✓ ${passed}/${chosen.length} Storybook targets passed.`,
    )
  }
  if (passed < chosen.length) return yield* new ExitStatus()
})

// The operands are taken whole and read by `parseArgs`: `Flag` definitions
// would accept other forms and word the errors differently.
const command = Command.make(
  'test-storybook',
  { argv: Argument.String('argument').pipe(Argument.variadic()) },
  ({ argv }) =>
    runTargets(argv).pipe(
      Effect.catchTag('UsageError', (error) =>
        Console.error(error.message).pipe(
          Effect.andThen(Effect.fail(new ExitStatus())),
        ),
      ),
    ),
)

/** Runs the targets that the process arguments name. */
export const program = Effect.gen(function* () {
  const stdio = yield* Stdio.Stdio
  const argv = yield* stdio.args
  // After `--` every argument is an operand, so `effect/cli` reads none as a flag.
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

const layer = StaticServer.layer.pipe(Layer.provideMerge(NodeServices.layer))

// Not `import.meta.main`: the root's engines allow Node 24.0 and 24.1, which
// lack it, and there the program would do nothing and exit 0.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // The runner interrupts the program on either signal, and its own teardown
  // would exit 130 for both.
  let signalled: number | undefined
  const note = (signal: 'SIGINT' | 'SIGTERM', code: number) => () => {
    if (signalled !== undefined) return
    signalled = code
    console.error(`\nReceived ${signal}; stopping Storybook processes.`)
  }
  process.once('SIGINT', note('SIGINT', 130))
  process.once('SIGTERM', note('SIGTERM', 143))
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
