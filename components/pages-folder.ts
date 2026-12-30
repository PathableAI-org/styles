/**
 * The pages folder as the check program reads it: a service, so that a test
 * can give the program its files.
 */

import { basename, join } from 'node:path'

import { NodeFileSystem } from '@effect/platform-node'
import { Context, Effect, FileSystem, Layer, Schema } from 'effect'

import { pagesDir } from './index.ts'

/** The pages folder, or a page in it, cannot be read. */
export class PagesFolderUnreadable extends Schema.TaggedError<PagesFolderUnreadable>()(
  'PagesFolderUnreadable',
  { dir: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    const reason =
      this.cause instanceof Error ? this.cause.message : String(this.cause)
    return `cannot read the pages folder ${this.dir}: ${reason}`
  }
}

/** What the pages folder holds. */
export interface PagesFolderContents {
  /** The name of every entry of the folder. */
  readonly fileNames: ReadonlyArray<string>
  /** [file name, text] of every Markdown file, sorted by file name, as `readPages` reads them. */
  readonly markdown: ReadonlyArray<readonly [string, string]>
}

// `readFileString` drops a byte order mark, which the page rules must see.
const decoder = new TextDecoder('utf-8', { ignoreBOM: true })

/** Reads the workspace's pages folder. */
export class PagesFolder extends Context.Service<
  PagesFolder,
  {
    readonly read: Effect.Effect<PagesFolderContents, PagesFolderUnreadable>
  }
>()('@pathableai/component-pages/PagesFolder') {
  /** Reads through whichever `FileSystem` the caller provides. */
  static readonly layerNoDeps = Layer.effect(
    PagesFolder,
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const read = Effect.gen(function* () {
        const fileNames = yield* fs.readDirectory(pagesDir)
        const markdown = yield* Effect.forEach(
          fileNames.filter((file) => file.endsWith('.md')).sort(),
          (file) =>
            fs
              .readFile(join(pagesDir, file))
              .pipe(
                Effect.map((bytes) => [file, decoder.decode(bytes)] as const),
              ),
        )
        return { fileNames, markdown }
      }).pipe(
        Effect.mapError(
          (cause) => new PagesFolderUnreadable({ dir: pagesDir, cause }),
        ),
      )
      return PagesFolder.of({ read })
    }),
  )

  /** Reads the folder on disk. */
  static readonly layer = PagesFolder.layerNoDeps.pipe(
    Layer.provide(NodeFileSystem.layer),
  )

  /** A folder that holds the files of `files` (file name to text) and no others. */
  static readonly layerTest = (files: Readonly<Record<string, string>>) =>
    PagesFolder.layerNoDeps.pipe(
      Layer.provide(
        FileSystem.layerNoop({
          readDirectory: () => Effect.succeed(Object.keys(files)),
          readFile: (path) =>
            Effect.succeed(
              new TextEncoder().encode(files[basename(path)] ?? ''),
            ),
        }),
      ),
    )
}
