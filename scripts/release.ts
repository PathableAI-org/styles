/**
 * The release gate.
 *
 *   node scripts/release.ts publish|attach|reattach
 *
 * `publish` runs the accessibility claims check on the commit being released,
 * refuses to publish unless its report is complete and clean, and only then
 * runs `changeset publish`. `attach` uploads that report to the
 * `@pathableai/styles` GitHub release and checks the entry point's link
 * resolves to it. `reattach` gates and attaches for an already published
 * version, and never publishes.
 *
 * Exit codes: 0 done; 1 refused or failed (`publish` otherwise exits with the
 * status of `changeset publish`); 2 usage error.
 */
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { NodeRuntime, NodeServices } from '@effect/platform-node'
import { GitHubCli } from '@pathableai/tooling/github-cli'
import {
  Cause,
  Config,
  Console,
  Context,
  Duration,
  Effect,
  FileSystem,
  Layer,
  Logger,
  Option,
  Predicate,
  Ref,
  Runtime,
  Schedule,
  Schema,
  Stdio,
  Stream,
} from 'effect'
import { Argument, CliConfig, Command } from 'effect/cli'
import { ChildProcess, ChildProcessSpawner } from 'effect/process'

interface ComponentPages {
  readonly REPORT_ASSET_NAME: string
  readonly isStaticPublic: (page: Page, pkg: 'styles') => boolean
  readonly readPages: (dir?: string) => ReadonlyArray<Page>
  readonly releaseLinks: (version: string) => {
    readonly tag: string
    readonly reportUrl: string
  }
}

interface Page {
  readonly slug: string
}

const load = createRequire(import.meta.url)

// The package is TypeScript; this types only what the program uses.
const { REPORT_ASSET_NAME, isStaticPublic, readPages, releaseLinks } = load(
  '@pathableai/component-pages',
) as ComponentPages

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const DEFAULT_REPORT_PATH = join(
  root,
  'harness/.cache/release',
  REPORT_ASSET_NAME,
)

const USAGE = 'usage: node scripts/release.ts publish|attach|reattach'

const PASSING: ReadonlySet<unknown> = new Set(['pass', 'not-applicable'])

const ATTEMPTS = 3

/** A release step was refused or failed; the message says why. */
export class ReleaseError extends Schema.TaggedError<ReleaseError>()(
  'ReleaseError',
  { message: Schema.String },
) {}

/** One upload of the report, or the check of its link, failed. */
class AttachAttemptError extends Schema.TaggedError<AttachAttemptError>()(
  'AttachAttemptError',
  { message: Schema.String },
) {}

/** Ends the program with a code after its output is written. */
export class ExitStatus extends Schema.TaggedError<ExitStatus>()('ExitStatus', {
  code: Schema.Number,
}) {
  readonly [Runtime.errorReported] = false
  get [Runtime.errorExitCode](): number {
    return this.code
  }
}

/**
 * The slugs of the component pages that are static and public in styles, read
 * from `componentsDir` or, when none is given, from the component pages
 * workspace.
 */
export function staticSlugs(componentsDir?: string): ReadonlyArray<string> {
  return readPages(componentsDir)
    .filter((page) => isStaticPublic(page, 'styles'))
    .map((page) => page.slug)
}

const PackageVersion = Schema.fromJsonString(
  Schema.Struct({ version: Schema.String }),
)

interface CheckoutPaths {
  readonly componentsDir?: string
  readonly stylesPackagePath?: string
}

/** What the release reads from the checked-out repository. */
export class Checkout extends Context.Service<
  Checkout,
  {
    /** The `version` in the `@pathableai/styles` manifest. */
    readonly stylesVersion: Effect.Effect<string, ReleaseError>
    /** What `staticSlugs` returns. */
    readonly staticSlugs: Effect.Effect<ReadonlyArray<string>>
  }
>()('scripts/release/Checkout') {
  private static readonly layerFrom = (paths: CheckoutPaths) =>
    Layer.effect(
      Checkout,
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem
        const stylesVersion = Effect.gen(function* () {
          const path =
            paths.stylesPackagePath ??
            load.resolve('@pathableai/styles/package.json')
          const text = yield* fs.readFileString(path)
          const manifest =
            yield* Schema.decodeUnknownEffect(PackageVersion)(text)
          return manifest.version
        }).pipe(
          Effect.mapError(
            (error) =>
              new ReleaseError({
                message: `Cannot read the version of the checked-out @pathableai/styles: ${error.message}`,
              }),
          ),
        )
        return Checkout.of({
          stylesVersion,
          staticSlugs: Effect.sync(() => staticSlugs(paths.componentsDir)),
        })
      }),
    )

  static readonly layer = Checkout.layerFrom({})

  /** Reads scratch copies of the pages and the styles manifest. */
  static readonly layerTest = (paths: Required<CheckoutPaths>) =>
    Checkout.layerFrom(paths)
}

/** Runs every child process from the repository root. */
const rootedSpawner = Layer.effect(
  ChildProcessSpawner.ChildProcessSpawner,
  Effect.gen(function* () {
    const spawner = yield* ChildProcessSpawner.ChildProcessSpawner
    return ChildProcessSpawner.make((command) =>
      spawner.spawn(ChildProcess.setCwd(command, root)),
    )
  }),
)

/** The program's services, over the platform's process spawner and files. */
export const releaseLayer = <E, R>(checkout: Layer.Layer<Checkout, E, R>) =>
  Layer.mergeAll(GitHubCli.layerNoDeps, checkout).pipe(
    Layer.provideMerge(rootedSpawner),
  )

/**
 * Runs a command, passing its output through, and returns its exit code: 1
 * when a signal ended it, or when it could not start, which it reports.
 */
const runCommand = Effect.fn('runCommand')(
  function* (
    command: string,
    args: ReadonlyArray<string>,
    env?: Readonly<Record<string, string>>,
  ) {
    const spawner = yield* ChildProcessSpawner.ChildProcessSpawner
    const stdio = yield* Stdio.Stdio
    const handle = yield* spawner.spawn(
      ChildProcess.make(command, args, {
        ...(env === undefined ? {} : { env, extendEnv: true }),
        stdin: 'inherit',
        stderr: 'inherit',
      }),
    )
    // Passed on as it arrives, so the command's output shows in the job log.
    const [, status] = yield* Effect.all(
      [
        Stream.run(handle.stdout, stdio.stdout({ endOnDone: false })),
        handle.exitStatus,
      ],
      { concurrency: 'unbounded' },
    )
    return status._tag === 'Exited' ? Number(status.code) : 1
  },
  Effect.scoped,
  (effect, command) =>
    Effect.catchTag(effect, 'PlatformError', (error) =>
      Console.error(`${command} could not run: ${error.message}`).pipe(
        Effect.as(1),
      ),
    ),
)

const field = (value: unknown, key: string): unknown =>
  Predicate.hasProperty(value, key) ? value[key] : undefined

const decodeJson = Schema.decodeUnknownEffect(
  Schema.fromJsonString(Schema.Unknown),
)

const decodeJsonOption = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Unknown),
)

/**
 * The reasons the release must not publish; empty when the evidence is good.
 * `report` is the text of the report file, or undefined when there is none.
 */
export function reportProblems({
  exitCode,
  reportPath,
  report,
  slugs,
}: {
  readonly exitCode: number
  readonly reportPath: string
  readonly report: string | undefined
  readonly slugs: ReadonlyArray<string>
}): ReadonlyArray<string> {
  const problems: Array<string> = []
  if (exitCode !== 0) {
    problems.push(`the claims check exited with status ${exitCode}`)
  }
  if (report === undefined) {
    problems.push(`the claims check wrote no report at ${reportPath}`)
    return problems
  }
  const decoded = decodeJsonOption(report)
  if (Option.isNone(decoded)) {
    problems.push(`the report at ${reportPath} is not valid JSON`)
    return problems
  }
  const results = field(decoded.value, 'results')
  if (!Array.isArray(results) || results.length === 0) {
    problems.push('the report has no results')
    return problems
  }
  for (const key of ['declarationErrors', 'removed']) {
    const list = field(decoded.value, key)
    if (!Array.isArray(list) || list.length > 0) {
      problems.push(`the report lists ${key}, or lacks the list`)
    }
  }
  const rows: ReadonlyArray<unknown> = results
  for (const row of rows) {
    if (!PASSING.has(field(row, 'result'))) {
      problems.push(
        `result "${String(field(row, 'result'))}" for ${String(field(row, 'component'))}/${String(field(row, 'fixture'))} (${String(field(row, 'family'))}, ${String(field(row, 'condition'))})`,
      )
    }
  }
  const components = new Set(rows.map((row) => field(row, 'component')))
  for (const slug of slugs) {
    if (!components.has(slug)) {
      problems.push(`static component "${slug}" is missing from the results`)
    }
  }
  for (const slug of components) {
    const found = rows
      .filter((row) => field(row, 'component') === slug)
      .map((row) => field(row, 'result'))
    if (
      found.includes('not-enrolled') &&
      found.some((result) => result !== 'not-enrolled')
    ) {
      problems.push(
        `component "${String(slug)}" is both not enrolled and checked`,
      )
    }
  }
  return problems
}

const reportPathConfig = Config.String('RELEASE_REPORT_PATH').pipe(
  Config.withDefault(DEFAULT_REPORT_PATH),
)

/** Runs the claims check, and fails with `refusal` if its report is not good. */
const gate = Effect.fn('gate')(function* (refusal: string) {
  const fs = yield* FileSystem.FileSystem
  const checkout = yield* Checkout
  const reportPath = yield* reportPathConfig
  // A report left by an earlier run must count as missing.
  yield* fs.remove(reportPath, { force: true })
  const exitCode = yield* runCommand(
    'pnpm',
    ['--filter', '@pathableai/harness', 'check:claims'],
    { FIXTURES_CLAIMS_REPORT: reportPath },
  )
  const report = (yield* fs.exists(reportPath))
    ? // A report that cannot be read is refused as one that is not JSON.
      yield* fs.readFileString(reportPath).pipe(Effect.orElseSucceed(() => ''))
    : undefined
  const problems = reportProblems({
    exitCode,
    reportPath,
    report,
    slugs: yield* checkout.staticSlugs,
  })
  if (problems.length > 0) {
    return yield* new ReleaseError({
      message: [refusal, ...problems.map((problem) => `- ${problem}`)].join(
        '\n',
      ),
    })
  }
})

const publish = Effect.gen(function* () {
  yield* gate('Release refused: no package was published.')
  const code = yield* runCommand('pnpm', ['exec', 'changeset', 'publish'])
  if (code !== 0) return yield* new ExitStatus({ code })
})

const ReleaseAssets = Schema.Struct({
  assets: Schema.optional(
    Schema.Array(
      Schema.Struct({
        name: Schema.String,
        browser_download_url: Schema.optional(Schema.String),
      }),
    ),
  ),
})

/** The report's download URL on the release of `tag`, if the lookup gives one. */
const assetUrl = Effect.fn('assetUrl')(function* (tag: string) {
  const gh = yield* GitHubCli
  return yield* gh
    .api(
      `repos/PathableAI-org/styles/releases/tags/${encodeURIComponent(tag)}`,
      ReleaseAssets,
    )
    .pipe(
      Effect.map(
        (release) =>
          release.assets?.find((asset) => asset.name === REPORT_ASSET_NAME)
            ?.browser_download_url,
      ),
      Effect.catchTag('GitHubCliCommandError', (error) =>
        Console.error(error.stderr.trimEnd()).pipe(Effect.as(undefined)),
      ),
      Effect.catch((error) =>
        Console.error(error.message).pipe(Effect.as(undefined)),
      ),
    )
})

const attachOnce = Effect.fn('attachOnce')(function* (
  tag: string,
  reportUrl: string,
  reportPath: string,
) {
  const uploaded = yield* runCommand('gh', [
    'release',
    'upload',
    tag,
    reportPath,
    '--clobber',
  ])
  if (uploaded !== 0) {
    return yield* new AttachAttemptError({
      message: `Uploading the report to ${tag} failed`,
    })
  }
  const actual = yield* assetUrl(tag)
  if (
    actual === undefined ||
    decodeURIComponent(actual) !== decodeURIComponent(reportUrl)
  ) {
    return yield* new AttachAttemptError({
      message: `The report's download URL is ${actual ?? 'missing'}, not ${reportUrl}, the URL the entry point links to`,
    })
  }
})

// Waits 10 seconds after the first attempt and 20 after the second.
const retries = Schedule.recurs(ATTEMPTS - 1).pipe(
  Schedule.modifyDelay(({ attempt }) =>
    Effect.succeed(Duration.seconds(10 * attempt)),
  ),
)

/** Attaches the report to one styles version's release, retrying on failure. */
const attachVersion = Effect.fn('attachVersion')(function* (version: string) {
  const fs = yield* FileSystem.FileSystem
  const reportPath = yield* reportPathConfig
  const { tag, reportUrl } = releaseLinks(version)
  if (!(yield* fs.exists(reportPath))) {
    return yield* new ReleaseError({
      message: `No report at ${reportPath} to attach to ${tag}`,
    })
  }
  const attempts = yield* Ref.make(0)
  yield* Ref.update(attempts, (count) => count + 1).pipe(
    Effect.andThen(attachOnce(tag, reportUrl, reportPath)),
    Effect.tapError((error) =>
      Ref.get(attempts).pipe(
        Effect.flatMap((attempt) =>
          Console.error(`${error.message} (attempt ${attempt} of ${ATTEMPTS})`),
        ),
      ),
    ),
    Effect.retry(retries),
    Effect.mapError(
      () =>
        new ReleaseError({
          message: `The report was not attached to ${tag}. Repair it by running the Release workflow by hand (workflow_dispatch) with version ${version}.`,
        }),
    ),
  )
  yield* Console.log(`Attached the accessibility report to ${tag}.`)
})

const PublishedPackages = Schema.Array(
  Schema.Struct({ name: Schema.String, version: Schema.String }),
)

const attach = Effect.gen(function* () {
  const published = yield* Config.String('PUBLISHED_PACKAGES').pipe(
    Config.withDefault('[]'),
  )
  const json = yield* decodeJson(published).pipe(
    Effect.mapError(
      () =>
        new ReleaseError({ message: 'PUBLISHED_PACKAGES is not valid JSON' }),
    ),
  )
  const packages = yield* Schema.decodeUnknownEffect(PublishedPackages)(
    json,
  ).pipe(
    Effect.mapError(
      () =>
        new ReleaseError({
          message:
            'PUBLISHED_PACKAGES is not a list of packages, each with a name and a version',
        }),
    ),
  )
  const styles = packages.find((item) => item.name === '@pathableai/styles')
  if (!styles) {
    yield* Console.log(
      '@pathableai/styles was not published; nothing to attach.',
    )
    return
  }
  yield* attachVersion(styles.version)
})

const PlainSemver = Schema.String.check(Schema.isPattern(/^\d+\.\d+\.\d+$/u))

const reattach = Effect.gen(function* () {
  const checkout = yield* Checkout
  const version = yield* Config.String('STYLES_VERSION').pipe(
    Config.withDefault(''),
  )
  if (Option.isNone(Schema.decodeOption(PlainSemver)(version))) {
    return yield* new ReleaseError({
      message: `STYLES_VERSION "${version}" is not a plain semver version`,
    })
  }
  const checkedOut = yield* checkout.stylesVersion
  if (checkedOut !== version) {
    return yield* new ReleaseError({
      message: `STYLES_VERSION ${version} differs from the checked-out @pathableai/styles ${checkedOut}`,
    })
  }
  yield* gate('Reattach refused: nothing was attached.')
  yield* attachVersion(version)
})

type ReleaseCommand = Effect.Effect<
  void,
  Effect.Error<typeof publish> | Effect.Error<typeof reattach>,
  | Effect.Services<typeof publish>
  | Effect.Services<typeof attach>
  | Effect.Services<typeof reattach>
>

const commands = new Map<string, ReleaseCommand>([
  ['publish', publish],
  ['attach', attach],
  ['reattach', reattach],
])

// The operands are taken whole, so that extra arguments are ignored and every
// other command line gets the one usage message.
const command = Command.make(
  'release',
  { argv: Argument.String('argument').pipe(Argument.variadic()) },
  ({ argv }) =>
    Effect.gen(function* () {
      const chosen = commands.get(argv[0] ?? '')
      if (chosen === undefined) {
        yield* Console.error(USAGE)
        return yield* new ExitStatus({ code: 2 })
      }
      yield* chosen.pipe(
        Effect.catchTag('ReleaseError', (error) =>
          Console.error(error.message).pipe(
            Effect.andThen(Effect.fail(new ExitStatus({ code: 1 }))),
          ),
        ),
      )
    }),
)

/** Runs the command that the process arguments name. */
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

const layer = releaseLayer(Checkout.layer).pipe(
  Layer.provideMerge(NodeServices.layer),
)

// Not `import.meta.main`: the root's engines allow Node 24.0 and 24.1, which
// lack it, and there the program would do nothing and exit 0.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main.pipe(
    Effect.provide(layer),
    NodeRuntime.runMain({ disableErrorReporting: true }),
  )
}
