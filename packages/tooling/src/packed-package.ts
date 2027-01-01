/** Packs a workspace package with pnpm and reads what the tarball holds. */

import { dirname, join } from 'node:path'
import { gunzipSync } from 'node:zlib'

import { NodeServices } from '@effect/platform-node'
import {
  Context,
  Effect,
  FileSystem,
  Layer,
  PlatformError,
  Schema,
} from 'effect'
import { ChildProcess, ChildProcessSpawner } from 'effect/process'

import { runToExit, testSpawner, type TestResponse } from './process.ts'

/** `pnpm` could not be started, or ended without an exit code. */
export class PackProcessError extends Schema.TaggedError<PackProcessError>()(
  'PackProcessError',
  { packageName: Schema.String, cwd: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    return `Could not run pnpm to pack ${this.packageName} in ${this.cwd}: ${String(this.cause)}`
  }
}

/** `pnpm pack` exited with a code other than 0. */
export class PackCommandError extends Schema.TaggedError<PackCommandError>()(
  'PackCommandError',
  {
    packageName: Schema.String,
    cwd: Schema.String,
    exitCode: Schema.Number,
    stdout: Schema.String,
    stderr: Schema.String,
  },
) {
  override get message(): string {
    // pnpm reports some of its errors on stdout.
    const output = [this.stderr.trim(), this.stdout.trim()]
      .filter((text) => text !== '')
      .join('\n')
    return `Packing ${this.packageName} in ${this.cwd} exited with code ${this.exitCode}: ${output}`
  }
}

/** The destination folder could not be listed for the tarball. */
export class PackDestinationError extends Schema.TaggedError<PackDestinationError>()(
  'PackDestinationError',
  { destination: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    return `Could not list ${this.destination}: ${String(this.cause)}`
  }
}

/** The destination does not hold exactly one tarball of the package. */
export class PackTarballCount extends Schema.TaggedError<PackTarballCount>()(
  'PackTarballCount',
  { packageName: Schema.String, matches: Schema.Array(Schema.String) },
) {
  override get message(): string {
    return `Expected one ${this.packageName} tarball, found: ${this.matches.join(', ')}`
  }
}

/** An archive entry names a path that could leave the destination. */
export class UnsafeArchivePath extends Schema.TaggedError<UnsafeArchivePath>()(
  'UnsafeArchivePath',
  { path: Schema.String },
) {
  override get message(): string {
    return `Unsafe path in package archive: ${this.path}`
  }
}

/** The tarball could not be read or unzipped, or an entry not written. */
export class ExtractError extends Schema.TaggedError<ExtractError>()(
  'ExtractError',
  { tarball: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    return `Could not extract ${this.tarball}: ${String(this.cause)}`
  }
}

/** The package's `package.json` could not be read. */
export class ManifestReadError extends Schema.TaggedError<ManifestReadError>()(
  'ManifestReadError',
  { path: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    return `Could not read ${this.path}: ${String(this.cause)}`
  }
}

/** The package's `package.json` is not valid JSON. */
export class ManifestInvalidJson extends Schema.TaggedError<ManifestInvalidJson>()(
  'ManifestInvalidJson',
  { path: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    return `${this.path} is not JSON: ${String(this.cause)}`
  }
}

/** The manifest does not match the caller's schema. */
export class ManifestDecodeError extends Schema.TaggedError<ManifestDecodeError>()(
  'ManifestDecodeError',
  { path: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    return `${this.path} does not match the schema: ${String(this.cause)}`
  }
}

/** Every way `pack` can fail. */
export type PackError =
  PackProcessError | PackCommandError | PackDestinationError | PackTarballCount

/** Every way `readManifest` can fail. */
export type ManifestError =
  ManifestReadError | ManifestInvalidJson | ManifestDecodeError

const BLOCK = 512

// `readFileString` drops a byte order mark, which `readManifest` must keep.
const decoder = new TextDecoder('utf-8', { ignoreBOM: true })

/** The files and folders a test layer holds in memory. */
export class PackedPackageFiles extends Context.Service<
  PackedPackageFiles,
  {
    /** Every file, seeded or written, by path. */
    readonly files: Effect.Effect<ReadonlyMap<string, Uint8Array>>
    /** Every folder asked for with `makeDirectory`. */
    readonly directories: Effect.Effect<ReadonlyArray<string>>
  }
>()('@pathableai/tooling/PackedPackageFiles') {}

/** What a test layer starts with. */
export interface PackedPackageTestOptions {
  /** The files that exist before the test runs, by path. */
  readonly files?: Readonly<Record<string, Uint8Array | string>>
  /** What `pnpm` answers, keyed by its arguments joined with spaces. */
  readonly pnpm?: Readonly<Record<string, TestResponse>>
}

const memoryFileSystem = (
  seed: Readonly<Record<string, Uint8Array | string>>,
) =>
  Layer.effectContext(
    Effect.sync(() => {
      const files = new Map<string, Uint8Array>(
        Object.entries(seed).map(([path, content]) => [
          path,
          typeof content === 'string'
            ? new TextEncoder().encode(content)
            : content,
        ]),
      )
      const directories: Array<string> = []

      const read = (method: string, path: string) => {
        const content = files.get(path)
        return content === undefined
          ? Effect.fail(
              PlatformError.systemError({
                _tag: 'NotFound',
                module: 'FileSystem',
                method,
                pathOrDescriptor: path,
              }),
            )
          : Effect.succeed(content)
      }

      const fs = FileSystem.makeNoop({
        readFile: (path) => read('readFile', path),
        readFileString: (path) =>
          Effect.map(read('readFileString', path), (content) =>
            new TextDecoder().decode(content),
          ),
        readDirectory: (path) =>
          Effect.sync(() =>
            [...files.keys()]
              .filter((file) => dirname(file) === path)
              .map((file) => file.slice(join(path, '/').length)),
          ),
        makeDirectory: (path) =>
          Effect.sync(() => {
            directories.push(path)
          }),
        writeFile: (path, data) =>
          Effect.sync(() => {
            files.set(path, data.slice())
          }),
      })

      return Context.make(FileSystem.FileSystem, fs).pipe(
        Context.add(PackedPackageFiles, {
          files: Effect.sync(() => new Map(files)),
          directories: Effect.sync(() => [...directories]),
        }),
      )
    }),
  )

/**
 * Packs a workspace package with `pnpm pack`, extracts the tarball and reads
 * the extracted manifest, so checks can inspect what a package would publish.
 */
export class PackedPackage extends Context.Service<
  PackedPackage,
  {
    /**
     * Runs `pnpm pack` in `cwd` for the workspace package and returns the path
     * of its one tarball in `destination`.
     */
    readonly pack: (
      cwd: string,
      packageName: string,
      destination: string,
    ) => Effect.Effect<string, PackError>
    /**
     * Unpacks a gzipped ustar archive into `destination` and returns
     * `<destination>/package`. Only files and folders are written. An entry
     * with an absolute path or a `..` segment fails before it is written;
     * earlier entries stay.
     */
    readonly extract: (
      tarball: string,
      destination: string,
    ) => Effect.Effect<string, UnsafeArchivePath | ExtractError>
    /**
     * Reads `<packageDir>/package.json` and decodes it with `schema`. A leading
     * byte order mark is kept, so a manifest that starts with one fails as not
     * JSON.
     */
    readonly readManifest: <A>(
      packageDir: string,
      schema: Schema.Decoder<A>,
    ) => Effect.Effect<A, ManifestError>
  }
>()('@pathableai/tooling/PackedPackage') {
  /** Uses the `ChildProcessSpawner` and `FileSystem` the caller provides. */
  static readonly layerNoDeps = Layer.effect(
    PackedPackage,
    Effect.gen(function* () {
      const spawner = yield* ChildProcessSpawner.ChildProcessSpawner
      const fs = yield* FileSystem.FileSystem

      const pack = Effect.fn('PackedPackage.pack')(function* (
        cwd: string,
        packageName: string,
        destination: string,
      ) {
        const { stdout, stderr, exitCode } = yield* runToExit(
          spawner,
          ChildProcess.make(
            'pnpm',
            [
              '--filter',
              packageName,
              'pack',
              '--pack-destination',
              destination,
            ],
            { cwd },
          ),
        ).pipe(
          Effect.mapError(
            (cause) => new PackProcessError({ packageName, cwd, cause }),
          ),
        )
        if (exitCode !== 0) {
          return yield* new PackCommandError({
            packageName,
            cwd,
            exitCode,
            stdout,
            stderr,
          })
        }
        const slug = packageName.replace('@', '').replace('/', '-')
        const names = yield* fs
          .readDirectory(destination)
          .pipe(
            Effect.mapError(
              (cause) => new PackDestinationError({ destination, cause }),
            ),
          )
        const matches = names.filter(
          (name) => name.startsWith(`${slug}-`) && name.endsWith('.tgz'),
        )
        const [match, ...others] = matches
        if (match === undefined || others.length > 0) {
          return yield* new PackTarballCount({ packageName, matches })
        }
        return join(destination, match)
      })

      const extract = Effect.fn('PackedPackage.extract')(function* (
        tarball: string,
        destination: string,
      ) {
        const failed = (cause: unknown) => new ExtractError({ tarball, cause })
        const makeDirectory = (path: string) =>
          fs
            .makeDirectory(path, { recursive: true })
            .pipe(Effect.mapError(failed))

        yield* makeDirectory(destination)
        const compressed = yield* fs
          .readFile(tarball)
          .pipe(Effect.mapError(failed))
        const archive = yield* Effect.try({
          try: () => gunzipSync(compressed),
          catch: failed,
        })

        for (let offset = 0; offset + BLOCK <= archive.length;) {
          const header = archive.subarray(offset, offset + BLOCK)
          if (header.every((byte) => byte === 0)) break

          const readField = (start: number, end: number) =>
            header
              .subarray(start, end)
              .toString('utf8')
              .split('\0', 1)
              .join('')
              .trim()
          const name = readField(0, 100)
          const prefix = readField(345, 500)
          const path = prefix ? `${prefix}/${name}` : name
          const size = Number.parseInt(readField(124, 136) || '0', 8)
          const type = String.fromCharCode(header[156] || 48)
          if (path.startsWith('/') || path.split('/').includes('..')) {
            return yield* new UnsafeArchivePath({ path })
          }

          const output = join(destination, ...path.split('/'))
          if (type === '5') {
            yield* makeDirectory(output)
          } else if (type === '0') {
            yield* makeDirectory(dirname(output))
            yield* fs
              .writeFile(
                output,
                archive.subarray(offset + BLOCK, offset + BLOCK + size),
              )
              .pipe(Effect.mapError(failed))
          }
          offset += BLOCK + Math.ceil(size / BLOCK) * BLOCK
        }
        return join(destination, 'package')
      })

      const readManifest = Effect.fn('PackedPackage.readManifest')(function* <
        A,
      >(packageDir: string, schema: Schema.Decoder<A>) {
        const path = join(packageDir, 'package.json')
        const bytes = yield* fs
          .readFile(path)
          .pipe(
            Effect.mapError((cause) => new ManifestReadError({ path, cause })),
          )
        const text = decoder.decode(bytes)
        const json = yield* Effect.try({
          try: (): unknown => JSON.parse(text),
          catch: (cause) => new ManifestInvalidJson({ path, cause }),
        })
        return yield* Schema.decodeUnknownEffect(schema)(json).pipe(
          Effect.mapError((cause) => new ManifestDecodeError({ path, cause })),
        )
      })

      return PackedPackage.of({ pack, extract, readManifest })
    }),
  )

  /** Runs the installed `pnpm` and reads and writes the disk. */
  static readonly layer = PackedPackage.layerNoDeps.pipe(
    Layer.provide(NodeServices.layer),
  )

  /**
   * Starts no process and never touches the disk: files are held in memory,
   * which `PackedPackageFiles` shows, and `pnpm` answers only the given
   * commands. A `pnpm` answer creates no file, so seed the tarball.
   */
  static readonly layerTest = (options: PackedPackageTestOptions = {}) =>
    PackedPackage.layerNoDeps.pipe(
      Layer.provideMerge(memoryFileSystem(options.files ?? {})),
      Layer.provide(testSpawner('pnpm', options.pnpm ?? {})),
    )
}
