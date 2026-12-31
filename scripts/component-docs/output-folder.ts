/**
 * The folder the CLI writes into: a service, so that a test can see what would
 * be written.
 */

import { Context, Effect, Layer } from 'effect'

import { GenerationFailed } from './errors.ts'
import { writeFiles } from './write.ts'

/** One write of a target's files. */
export interface FolderWrite {
  readonly dir: string
  readonly files: ReadonlyMap<string, string>
  /** The files the target owns in `dir`; a stale one is removed. */
  readonly pattern: RegExp
}

/** Writes a target's files. */
export class OutputFolder extends Context.Service<
  OutputFolder,
  {
    readonly write: (
      write: FolderWrite,
    ) => Effect.Effect<void, GenerationFailed>
  }
>()('@pathableai/component-docs/OutputFolder') {
  /** Writes to disk, with `writeFiles`. */
  static readonly layer = Layer.succeed(OutputFolder, {
    write: ({ dir, files, pattern }) =>
      Effect.try({
        try: () => writeFiles(dir, files, pattern),
        catch: (cause) => new GenerationFailed({ cause }),
      }),
  })

  /** Adds each write to `writes` and touches no disk. */
  static readonly layerTest = (writes: Array<FolderWrite>) =>
    Layer.succeed(OutputFolder, {
      write: (write) => Effect.sync(() => void writes.push(write)),
    })
}
