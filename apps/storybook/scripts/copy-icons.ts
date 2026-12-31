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

import { NodeFileSystem, NodeRuntime } from '@effect/platform-node'
import { Console, Effect, FileSystem, Schema } from 'effect'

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

/** The copy as run from the command line, before its services. */
export const main = Effect.suspend(() => {
  const appRoot = join(import.meta.dirname, '..')

  // Source: icons built by @pathableai/styles into img/usa-icons/
  const sourceDir = join(
    dirname(
      createRequire(import.meta.url).resolve('@pathableai/styles/package.json'),
    ),
    'img',
    'usa-icons',
  )

  // Dest: storybook-static/img/usa-icons/ (relative to CSS at ../img/...)
  const destDir = join(appRoot, 'storybook-static', 'img', 'usa-icons')

  return copyIcons(sourceDir, destDir)
})

// Not `import.meta.main`: the root's engines allow Node 24.0 and 24.1, which
// lack it, and there the program would copy nothing and exit 0.
// `argv[1]` keeps a symlink that `import.meta.url` resolves.
if (
  process.argv[1] !== undefined &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main.pipe(Effect.provide(NodeFileSystem.layer), NodeRuntime.runMain)
}
