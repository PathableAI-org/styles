/**
 * Checks every component page against the rules that need only the pages:
 * `pageProblems`, the behaviour file rule and `linkProblems` (README.md,
 * "Checking pages"). It reads no stylesheet, fixture or build output, so it
 * runs on a fresh checkout.
 *
 *   pnpm --filter @pathableai/component-pages check
 */

import { realpathSync } from 'node:fs'
import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'

import { NodeRuntime, NodeServices } from '@effect/platform-node'
import {
  Cause,
  Console,
  Effect,
  Layer,
  Logger,
  Result,
  Runtime,
  Schema,
} from 'effect'
import { CliConfig, CliOutput, Command } from 'effect/cli'

import { missingBehaviourFiles } from '../behaviour-file.ts'
import { toPages } from '../front-matter.ts'
import { linkProblems, pageProblems, pagesDir } from '../index.ts'
import { PagesFolder, PagesFolderUnreadable } from '../pages-folder.ts'

/** Some pages have front matter that cannot be read. */
export class FrontMatterUnreadable extends Schema.TaggedError<FrontMatterUnreadable>()(
  'FrontMatterUnreadable',
  { message: Schema.String },
) {}

/** The link check did not finish. */
export class LinkCheckFailed extends Schema.TaggedError<LinkCheckFailed>()(
  'LinkCheckFailed',
  { cause: Schema.Defect() },
) {
  override get message(): string {
    const reason =
      this.cause instanceof Error ? this.cause.message : String(this.cause)
    return `the link check failed: ${reason}`
  }
}

/** The pages have problems, which the program has already printed. */
export class PagesHaveProblems extends Schema.TaggedError<PagesHaveProblems>()(
  'PagesHaveProblems',
  { count: Schema.Number },
) {
  readonly [Runtime.errorReported] = false
}

const command = Command.make('component-pages-check', {}, () =>
  Effect.gen(function* () {
    const folder = yield* PagesFolder
    const { fileNames, markdown } = yield* folder.read
    const pages = yield* Result.match(toPages(markdown), {
      onSuccess: (read) => Effect.succeed(read),
      onFailure: (message) =>
        Effect.fail(new FrontMatterUnreadable({ message })),
    })
    const names = new Set(fileNames)
    const problems = [
      ...pageProblems(pages),
      ...missingBehaviourFiles(pages, pagesDir, (path) =>
        names.has(basename(path)),
      ),
      ...(yield* Effect.tryPromise({
        try: () => linkProblems(pages),
        catch: (cause) => new LinkCheckFailed({ cause }),
      })),
    ]
    for (const { file, message } of problems) {
      yield* Console.error(`${file}: ${message}`)
    }
    yield* Console.log(
      `[component-pages] ${pages.length} page(s) checked, ${problems.length} problem(s)`,
    )
    if (problems.length > 0) {
      return yield* new PagesHaveProblems({ count: problems.length })
    }
  }),
)

// The command takes no arguments, so it has no built-in flags such as
// `--help` either: they would exit 0 without checking a page.
const cli = Layer.mergeAll(
  CliConfig.layer({ builtIns: [] }),
  CliOutput.layerPresenter({
    present: (event) =>
      event._tag === 'InvalidInvocation'
        ? Console.error(event.errors.map((error) => error.message).join('\n'))
        : CliOutput.defaultPresenter.present(event),
  }),
)

/** The command run on the process arguments, before its services. */
export const program = Command.run(command, { version: '0.0.0' }).pipe(
  Effect.provide(cli),
)

const isExpected = Schema.is(
  Schema.Union([PagesFolderUnreadable, FrontMatterUnreadable, LinkCheckFailed]),
)

/**
 * The program as run from the command line, before its services. An expected
 * failure goes to standard error as its message alone, and any other that
 * nothing has reported as its cause.
 */
export const main = program.pipe(
  Effect.tapCause((cause) => {
    const error = Cause.squash(cause)
    if (!Runtime.getErrorReported(error)) return Effect.void
    return isExpected(error)
      ? Console.error(error.message)
      : Effect.logError(cause)
  }),
  Effect.provideService(Logger.LogToStderr, true),
)

// Not `import.meta.main`: the root's engines allow Node 24.0 and 24.1, which
// lack it, and there the program would check nothing and exit 0.
// `argv[1]` keeps a symlink that `import.meta.url` resolves.
if (
  process.argv[1] !== undefined &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main.pipe(
    Effect.provide(Layer.mergeAll(PagesFolder.layer, NodeServices.layer)),
    NodeRuntime.runMain({ disableErrorReporting: true }),
  )
}
