/** Running Sass, as the command line and as the JavaScript API. */

import { Context, Effect, FileSystem, Layer, Path, Schema } from 'effect'
import { ChildProcess, ChildProcessSpawner } from 'effect/process'
import * as sass from 'sass'

import { FileOperationFailed, StylesPackage } from './styles-package.ts'

/** The `sass` command ended with an exit code other than 0. */
export class SassFailed extends Schema.TaggedError<SassFailed>()('SassFailed', {
  input: Schema.String,
  exitCode: Schema.Number,
}) {
  override get message(): string {
    return `sass exited with code ${this.exitCode} compiling ${this.input}`
  }
}

/** The `sass` command did not start, or ended without an exit code. */
export class SassNotRun extends Schema.TaggedError<SassNotRun>()('SassNotRun', {
  input: Schema.String,
  cause: Schema.Defect(),
}) {
  override get message(): string {
    const reason =
      this.cause instanceof Error ? this.cause.message : String(this.cause)
    return `cannot run sass on ${this.input}: ${reason}`
  }
}

/** The Sass API threw while compiling a source string. */
export class SassStringFailed extends Schema.TaggedError<SassStringFailed>()(
  'SassStringFailed',
  { cause: Schema.Defect() },
) {
  override get message(): string {
    return this.cause instanceof Error ? this.cause.message : String(this.cause)
  }
}

/** What a caller chooses for `compileString`; the rest is fixed. */
export type StringOptions = Pick<
  sass.StringOptions<'sync'>,
  'importers' | 'loadPaths'
>

/** The Sass compiles of the styles build. */
export class Sass extends Context.Service<
  Sass,
  {
    /** Writes the CSS of the file `input` to `output`, both relative to the styles package. */
    readonly compileFile: (
      input: string,
      output: string,
    ) => Effect.Effect<void, SassFailed | SassNotRun | FileOperationFailed>
    /** The CSS of the SCSS text `source`. */
    readonly compileString: (
      source: string,
      options: StringOptions,
    ) => Effect.Effect<string, SassStringFailed>
  }
>()('@pathableai/styles-build/Sass') {
  /** The `sass` on `PATH`, run in the styles package, and the installed Sass API. */
  static readonly layer = Layer.effect(
    Sass,
    Effect.gen(function* () {
      const spawner = yield* ChildProcessSpawner.ChildProcessSpawner
      const { directory } = yield* StylesPackage
      return Sass.of({
        compileFile: Effect.fn('Sass.compileFile')(function* (input, output) {
          const command = ChildProcess.make(
            'sass',
            [
              '--quiet-deps',
              '--load-path=node_modules/@uswds/uswds/packages',
              input,
              output,
            ],
            { cwd: directory, stdout: 'inherit', stderr: 'inherit' },
          )
          const exitCode = yield* spawner
            .exitCode(command)
            .pipe(Effect.mapError((cause) => new SassNotRun({ input, cause })))
          if (exitCode !== 0) {
            return yield* new SassFailed({ input, exitCode })
          }
        }),
        compileString: (source, options) =>
          Effect.try({
            try: () =>
              sass.compileString(source, {
                ...options,
                quietDeps: true,
                logger: sass.Logger.silent,
                style: 'expanded',
                sourceMap: false,
              }).css,
            catch: (cause) => new SassStringFailed({ cause }),
          }),
      })
    }),
  )

  /**
   * Compiles nothing: `compileFile` writes the CSS that `files` has for its
   * input, and fails as `sass` does on a compile error when it has none.
   * `compileString` answers `string`.
   */
  static readonly layerTest = (canned: {
    readonly files: Readonly<Record<string, string>>
    readonly string?: string
  }) =>
    Layer.effect(
      Sass,
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem
        const path = yield* Path.Path
        const { directory } = yield* StylesPackage
        return Sass.of({
          compileFile: Effect.fnUntraced(function* (input, output) {
            const css = canned.files[input]
            if (css === undefined) {
              return yield* new SassFailed({ input, exitCode: 65 })
            }
            const file = path.join(directory, output)
            yield* fs
              .makeDirectory(path.dirname(file), { recursive: true })
              .pipe(
                Effect.andThen(fs.writeFileString(file, css)),
                Effect.mapError(
                  (cause) =>
                    new FileOperationFailed({
                      operation: 'write',
                      path: file,
                      cause,
                    }),
                ),
              )
          }),
          compileString: () => Effect.succeed(canned.string ?? ''),
        })
      }),
    )
}
