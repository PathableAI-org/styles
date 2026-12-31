/**
 * copy-icons.ts
 *
 * Copies USWDS SVG icons from the compiled @pathableai/styles package
 * into the Storybook static output so CSS background-image references
 * like url("../img/usa-icons/navigate_next.svg") resolve correctly.
 *
 * The compiled CSS references icons at ../img/usa-icons/*.svg relative
 * to the CSS file, which in the storybook-static output means they
 * need to be at storybook-static/img/usa-icons/.
 */

import { realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { NodeRuntime, NodeServices } from '@effect/platform-node'
import {
  Cause,
  Console,
  Effect,
  FileSystem,
  Layer,
  Logger,
  Runtime,
  Schema,
} from 'effect'
import { CliConfig, CliOutput, Command } from 'effect/cli'

/** The icons could not be copied. */
export class IconCopyFailed extends Schema.TaggedError<IconCopyFailed>()(
  'IconCopyFailed',
  { cause: Schema.Defect() },
) {
  override get message(): string {
    const reason =
      this.cause instanceof Error ? this.cause.message : String(this.cause)
    return `[copy-icons] cannot copy the icons: ${reason}`
  }
}

/**
 * Copies every `.svg` file of `sourceDir` into `destDir`, through whichever
 * `FileSystem` the caller provides. A missing `sourceDir` is only a warning.
 */
export const copyIcons = Effect.fn('copy-icons')(
  function* (sourceDir: string, destDir: string) {
    const fs = yield* FileSystem.FileSystem
    if (!(yield* fs.exists(sourceDir))) {
      yield* Console.warn(
        `[copy-icons] WARNING: source directory not found: ${sourceDir}`,
      )
      yield* Console.warn(
        '[copy-icons] Make sure @pathableai/styles has been built first.',
      )
      return
    }

    yield* fs.makeDirectory(destDir, { recursive: true })

    const icons = (yield* fs.readDirectory(sourceDir)).filter((f) =>
      f.endsWith('.svg'),
    )
    yield* Effect.forEach(icons, (icon) =>
      fs.copyFile(join(sourceDir, icon), join(destDir, icon)),
    )

    yield* Console.log(
      `[copy-icons] Copied ${icons.length} icon file(s) to ${destDir}`,
    )
  },
  Effect.mapError((cause) => new IconCopyFailed({ cause })),
)

const command = Command.make('copy-icons', {}, () =>
  Effect.suspend(() => {
    const appRoot = join(import.meta.dirname, '..')

    // Source: icons built by @pathableai/styles into img/usa-icons/
    const sourceDir = join(
      dirname(
        createRequire(import.meta.url).resolve(
          '@pathableai/styles/package.json',
        ),
      ),
      'img',
      'usa-icons',
    )

    // Dest: storybook-static/img/usa-icons/ (relative to CSS at ../img/...)
    const destDir = join(appRoot, 'storybook-static', 'img', 'usa-icons')

    return copyIcons(sourceDir, destDir)
  }),
)

// The command takes no arguments, so it has no built-in flags such as
// `--help` either: they would exit 0 without copying an icon.
const cli = Layer.mergeAll(
  CliConfig.layer({ builtIns: [] }),
  CliOutput.layerPresenter({
    present: (event) =>
      event._tag === 'InvalidInvocation'
        ? Console.error(event.errors.map((error) => error.message).join('\n'))
        : CliOutput.defaultPresenter.present(event),
  }),
)

const isIconCopyFailed = Schema.is(IconCopyFailed)

/**
 * The program as run from the command line, before its services. A failed copy
 * goes to standard error as its message alone, and any other failure that
 * nothing has reported as its cause.
 */
export const main = Command.run(command, { version: '0.0.0' }).pipe(
  Effect.provide(cli),
  Effect.tapCause((cause) => {
    const error = Cause.squash(cause)
    if (!Runtime.getErrorReported(error)) return Effect.void
    return isIconCopyFailed(error)
      ? Console.error(error.message)
      : Effect.logError(cause)
  }),
  Effect.provideService(Logger.LogToStderr, true),
)

// Not `import.meta.main`: the root's engines allow Node 24.0 and 24.1, which
// lack it, and there the program would copy nothing and exit 0.
// `argv[1]` keeps a symlink that `import.meta.url` resolves.
if (
  process.argv[1] !== undefined &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main.pipe(
    Effect.provide(NodeServices.layer),
    NodeRuntime.runMain({ disableErrorReporting: true }),
  )
}
