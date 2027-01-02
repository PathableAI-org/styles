#!/usr/bin/env node
/**
 * The `styles-build` bin: the programs that build `@pathableai/styles` and
 * check its source, as subcommands. It works on the folder it runs in.
 *
 *   styles-build <build|lint-tokens|check-deviations>
 *
 * Arguments after the subcommand are ignored. README.md says what each prints.
 */

import { realpathSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { NodeRuntime, NodeServices } from '@effect/platform-node'
import { Cause, Console, Effect, Layer, Logger, Runtime, Schema } from 'effect'
import { CliConfig, CliError, CliOutput, Command } from 'effect/cli'

import { UnsafeAssetPath } from './assets.ts'
import {
  build,
  BundleCompileFailed,
  MissingFonts,
  MissingImages,
  MissingModuleImage,
  NoInternalStylesheet,
  RelativeUrlsLeft,
  SegmentIdsMismatch,
  StylesheetNotFound,
  UnexpectedModuleUrl,
} from './build.ts'
import {
  checkDeviations,
  ManifestInvalid,
  NoRegisterFile,
} from './check-deviations.ts'
import {
  CoverageMismatch,
  DuplicateModule,
  EmptySegment,
  ManifestRejected,
  NotForwarded,
  RulesBeforeMarker,
  SegmentsDiffer,
  SharedRulesInvalid,
} from './css-modules.ts'
import { lintTokens } from './lint-tokens.ts'
import { Sass, SassFailed, SassNotRun, SassStringFailed } from './sass.ts'
import {
  FileOperationFailed,
  FileUnreadable,
  StylesPackage,
} from './styles-package.ts'
import { SpecificityChanged } from './usa-selectors.ts'

const subcommands = [
  Command.make('build', {}, () => build),
  Command.make('lint-tokens', {}, () => lintTokens),
  Command.make('check-deviations', {}, () => checkDeviations),
] as const

const Subcommand = Schema.Literals(subcommands.map(({ name }) => name))

/** The arguments name no subcommand. */
export class UsageError extends Schema.TaggedError<UsageError>()('UsageError', {
  argv: Schema.Array(Schema.String),
}) {
  override get message(): string {
    return `usage: styles-build <${Subcommand.literals.join('|')}>; received "${this.argv.join(' ')}"`
  }
}

const command = Command.make('styles-build').pipe(
  Command.withSubcommands(subcommands),
)

// No built-in flags: `--help` would exit 0 without doing anything. The
// parser prints nothing, since `main` turns its errors into `UsageError`.
const parsing = Layer.mergeAll(
  CliConfig.layer({ builtIns: [] }),
  CliOutput.layerPresenter({ present: () => Effect.void }),
)

/**
 * The program on the arguments `argv`, before its services. Fails with
 * `UsageError`, having run nothing, unless the first one is a subcommand.
 */
export const main = (argv: ReadonlyArray<string>) => {
  const usage = new UsageError({ argv })
  const run = Command.runWith(command, {
    version: '0.0.0',
    renderErrors: false,
  })
  return Schema.decodeUnknownEffect(Subcommand)(argv[0]).pipe(
    Effect.mapError(() => usage),
    // The parser sees the subcommand alone: the programs ignore any other
    // argument, so that a script's extra one never stops the program.
    Effect.flatMap((name) => run([name])),
    Effect.catchIf(CliError.isCliError, () => Effect.fail(usage)),
    Effect.provide(parsing),
  )
}

/** The services of `main` as run from the command line. */
export const layer = Sass.layer.pipe(
  Layer.provideMerge(Layer.mergeAll(StylesPackage.layer, NodeServices.layer)),
)

const isExpected = Schema.is(
  Schema.Union([
    UsageError,
    FileUnreadable,
    FileOperationFailed,
    ManifestInvalid,
    NoRegisterFile,
    // `BundleCompileFailed` is not printed: `sass` has said why.
    BundleCompileFailed,
    SassFailed,
    SassNotRun,
    SassStringFailed,
    StylesheetNotFound,
    UnsafeAssetPath,
    MissingImages,
    MissingFonts,
    SpecificityChanged,
    NoInternalStylesheet,
    RelativeUrlsLeft,
    NotForwarded,
    RulesBeforeMarker,
    SegmentIdsMismatch,
    SegmentsDiffer,
    SharedRulesInvalid,
    DuplicateModule,
    EmptySegment,
    CoverageMismatch,
    MissingModuleImage,
    UnexpectedModuleUrl,
    ManifestRejected,
  ]),
)

/**
 * Writes a failure that nothing has printed to standard error: an expected one
 * as its message alone, any other as its cause.
 */
export const report = (cause: Cause.Cause<unknown>) => {
  const error = Cause.squash(cause)
  if (!Runtime.getErrorReported(error) || Cause.hasInterruptsOnly(cause)) {
    return Effect.void
  }
  return isExpected(error)
    ? Console.error(error.message)
    : Effect.logError(cause)
}

// Not `import.meta.main`: the root's engines allow Node 24.0 and 24.1, which
// lack it, and there the program would check nothing and exit 0.
// `argv[1]` keeps a symlink that `import.meta.url` resolves.
if (
  process.argv[1] !== undefined &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main(process.argv.slice(2)).pipe(
    Effect.tapCause(report),
    Effect.provideService(Logger.LogToStderr, true),
    Effect.provide(layer),
    NodeRuntime.runMain({ disableErrorReporting: true }),
  )
}
