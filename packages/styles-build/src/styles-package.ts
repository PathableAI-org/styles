/** The styles package the programs check. */

import process from 'node:process'

import { Context, Effect, FileSystem, Layer, Schema } from 'effect'

/** A file or folder the program needs cannot be read. */
export class FileUnreadable extends Schema.TaggedError<FileUnreadable>()(
  'FileUnreadable',
  { path: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    const reason =
      this.cause instanceof Error ? this.cause.message : String(this.cause)
    return `cannot read ${this.path}: ${reason}`
  }
}

/** The text of the file at `path`. */
export const readText = Effect.fnUntraced(function* (path: string) {
  const fs = yield* FileSystem.FileSystem
  return yield* fs
    .readFileString(path)
    .pipe(Effect.mapError((cause) => new FileUnreadable({ path, cause })))
})

/** Where the styles package is. */
export class StylesPackage extends Context.Service<
  StylesPackage,
  { readonly directory: string }
>()('@pathableai/styles-build/StylesPackage') {
  /**
   * The folder the program runs in, since this workspace may not depend on
   * `@pathableai/styles`.
   */
  static readonly layer = Layer.sync(StylesPackage, () =>
    StylesPackage.of({ directory: process.cwd() }),
  )

  /** A styles package in the folder `directory`. */
  static readonly layerTest = (directory: string) =>
    Layer.succeed(StylesPackage, StylesPackage.of({ directory }))
}
