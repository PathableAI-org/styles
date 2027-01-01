/**
 * The deviations check: reads the registers, the SCSS and the installed USWDS
 * version of the styles package and reports what `findProblems` finds.
 */

import { FAMILIES } from '@pathableai/component-pages'
import {
  Console,
  Effect,
  FileSystem,
  Path,
  type PlatformError,
  Runtime,
  Schema,
} from 'effect'

import { type Entry, findProblems, parseRegister } from './deviations.ts'
import { FileUnreadable, readText, StylesPackage } from './styles-package.ts'

/** There is no register to check. */
export class NoRegisterFile extends Schema.TaggedError<NoRegisterFile>()(
  'NoRegisterFile',
  {},
) {
  override get message(): string {
    return 'packages/styles/deviations/ has no register file'
  }
}

/** The styles package.json does not give the installed USWDS version. */
export class ManifestInvalid extends Schema.TaggedError<ManifestInvalid>()(
  'ManifestInvalid',
  { path: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    const reason =
      this.cause instanceof Error ? this.cause.message : String(this.cause)
    return `cannot read the USWDS version in ${this.path}: ${reason}`
  }
}

/** The registers and the SCSS disagree; the problems are printed. */
export class DeviationProblems extends Schema.TaggedError<DeviationProblems>()(
  'DeviationProblems',
  { problems: Schema.Array(Schema.String) },
) {
  readonly [Runtime.errorReported] = false
}

const decodeManifest = Schema.decodeUnknownEffect(
  Schema.fromJsonString(
    Schema.Struct({
      dependencies: Schema.Struct({ '@uswds/uswds': Schema.String }),
    }),
  ),
)

const unreadable = (path: string) => (cause: PlatformError.PlatformError) =>
  new FileUnreadable({ path, cause })

/** The names of the register files; none when the folder is missing. */
const registerNames = Effect.fnUntraced(function* (folder: string) {
  const fs = yield* FileSystem.FileSystem
  const names = yield* fs.readDirectory(folder).pipe(
    Effect.catchIf(
      (error) => error.reason._tag === 'NotFound',
      () => Effect.succeed<Array<string>>([]),
    ),
    Effect.mapError(unreadable(folder)),
  )
  return names
    .filter((name) => name.endsWith('.md') && name !== 'README.md')
    .sort()
})

const scssFiles: (
  folder: string,
) => Effect.Effect<
  Array<string>,
  FileUnreadable,
  FileSystem.FileSystem | Path.Path
> = Effect.fnUntraced(function* (folder: string) {
  const fs = yield* FileSystem.FileSystem
  const path = yield* Path.Path
  const items = yield* fs
    .readDirectoryEntries(folder)
    .pipe(Effect.mapError(unreadable(folder)))
  const found = yield* Effect.forEach(items, (item) => {
    const full = path.join(folder, item.name)
    if (item.type === 'Directory') return scssFiles(full)
    return Effect.succeed(item.name.endsWith('.scss') ? [full] : [])
  })
  return found.flat()
})

/** Runs the check: problems on standard error, the summary on standard output. */
export const checkDeviations = Effect.gen(function* () {
  const { directory } = yield* StylesPackage
  const path = yield* Path.Path
  const registerFolder = path.join(directory, 'deviations')
  const names = yield* registerNames(registerFolder)
  if (names.length === 0) return yield* new NoRegisterFile()

  const repositoryPath = (file: string) =>
    `packages/styles/${path.relative(directory, file).split('\\').join('/')}`
  const scss = yield* Effect.forEach(
    yield* scssFiles(path.join(directory, 'src')),
    (file) =>
      Effect.map(
        readText(file),
        (text) => [repositoryPath(file), text] as const,
      ),
  )
  const manifestPath = path.join(directory, 'package.json')
  const manifest = yield* decodeManifest(yield* readText(manifestPath)).pipe(
    Effect.mapError(
      (cause) => new ManifestInvalid({ path: manifestPath, cause }),
    ),
  )
  const registers: Record<string, ReadonlyArray<Entry>> = {}
  for (const name of names) {
    const file = path.join(registerFolder, name)
    registers[repositoryPath(file)] = yield* parseRegister(
      yield* readText(file),
    )
  }

  const problems = findProblems({
    registers,
    scss: Object.fromEntries(scss),
    familyIds: FAMILIES.map((family) => family.id),
    installedVersion: manifest.dependencies['@uswds/uswds'],
  })
  if (problems.length > 0) {
    for (const problem of problems) yield* Console.error(problem)
    return yield* new DeviationProblems({ problems })
  }
  const count = Object.values(registers).flat().length
  yield* Console.log(
    `check-deviations: ${count} deviation(s) registered and cited`,
  )
})
