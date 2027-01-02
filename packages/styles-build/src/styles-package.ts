/** The styles package the programs check and build. */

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

/** A file or folder the program changes or lists cannot be. */
export class FileOperationFailed extends Schema.TaggedError<FileOperationFailed>()(
  'FileOperationFailed',
  {
    operation: Schema.Literals(['write', 'copy', 'list', 'remove']),
    path: Schema.String,
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    const reason =
      this.cause instanceof Error ? this.cause.message : String(this.cause)
    return `cannot ${this.operation} ${this.path}: ${reason}`
  }
}

// `readFileString` drops a byte order mark, which `readText` must keep.
const decoder = new TextDecoder('utf-8', { ignoreBOM: true })

/**
 * The text of the file at `path`. A leading byte order mark is kept, so a
 * manifest that starts with one is not JSON and a register's first line that
 * starts with one is not a heading.
 */
export const readText = Effect.fnUntraced(function* (path: string) {
  const fs = yield* FileSystem.FileSystem
  const bytes = yield* fs
    .readFile(path)
    .pipe(Effect.mapError((cause) => new FileUnreadable({ path, cause })))
  return decoder.decode(bytes)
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
