/**
 * The token lint: every `var(--*)` reference in the SCSS and story sources of
 * the styles package names a custom property that is defined. A reference
 * resolves when the token source files define it, when any SCSS source file
 * declares it, or when it carries a fallback value. References inside comments
 * are checked too, so a comment that names a token must name a real one;
 * declarations inside comments do not count.
 */

import { Console, Effect, FileSystem, Path, Runtime, Schema } from 'effect'

import { readText, StylesPackage } from './styles-package.ts'
import {
  colorTokenProblems,
  definedTokensIn,
  extractDeclaredTokens,
  findUndefinedReferences,
} from './tokens.ts'

/** `--pathable-color-*` is declared where it may not be; the problems are printed. */
export class ColorTokensNotConsolidated extends Schema.TaggedError<ColorTokensNotConsolidated>()(
  'ColorTokensNotConsolidated',
  { count: Schema.Number },
) {
  readonly [Runtime.errorReported] = false
}

/** Some references name no token; they are printed. */
export class UndefinedTokenReferences extends Schema.TaggedError<UndefinedTokenReferences>()(
  'UndefinedTokenReferences',
  { count: Schema.Number },
) {
  readonly [Runtime.errorReported] = false
}

const TOKEN_SOURCES = [
  '_colors.scss',
  '_semantic.scss',
  '_typography.scss',
  '_elevation.scss',
]

const sourceFolder = Effect.gen(function* () {
  const { directory } = yield* StylesPackage
  const path = yield* Path.Path
  return path.join(directory, 'src')
})

/**
 * The files under `folder` that `accepts` takes by name. A folder that cannot
 * be listed, and an entry that cannot be inspected, are skipped.
 */
const walk = Effect.fnUntraced(function* (
  folder: string,
  accepts: (name: string) => boolean,
) {
  const fs = yield* FileSystem.FileSystem
  const path = yield* Path.Path
  const results: Array<string> = []
  const stack = [folder]
  let current = stack.pop()
  while (current !== undefined) {
    const names = yield* fs
      .readDirectory(current)
      .pipe(Effect.orElseSucceed((): Array<string> => []))
    for (const name of names) {
      const full = path.join(current, name)
      const info = yield* Effect.option(fs.stat(full))
      if (info._tag === 'None') continue
      if (info.value.type === 'Directory') {
        stack.push(full)
      } else if (info.value.type === 'File' && accepts(name)) {
        results.push(full)
      }
    }
    current = stack.pop()
  }
  return results
})

const isScss = (name: string) => name.endsWith('.scss')

/** The tokens the token source files declare, sorted. */
export const readDefinedTokens = Effect.gen(function* () {
  const src = yield* sourceFolder
  const path = yield* Path.Path
  const contents = yield* Effect.forEach(TOKEN_SOURCES, (file) =>
    readText(path.join(src, file)),
  )
  return definedTokensIn(contents)
})

/**
 * The files the lint scans: every SCSS source file, and every JavaScript or
 * TypeScript file under `src/stories` (story files and their helpers).
 */
export const listScannedFiles = Effect.gen(function* () {
  const src = yield* sourceFolder
  const path = yield* Path.Path
  return {
    scssFiles: yield* walk(src, isScss),
    storyFiles: yield* walk(path.join(src, 'stories'), (name) =>
      /\.(js|ts)$/.test(name),
    ),
  }
})

const readSources = (files: ReadonlyArray<string>) =>
  Effect.forEach(files, (file) =>
    Effect.map(readText(file), (content) => ({ file, content })),
  )

const checkColorTokens = Effect.gen(function* () {
  const { directory } = yield* StylesPackage
  const path = yield* Path.Path
  const src = yield* sourceFolder
  const files = yield* readSources(yield* walk(src, isScss))
  const semantic = yield* readText(path.join(src, '_semantic.scss'))
  return colorTokenProblems(
    files.map(({ file, content }) => ({
      file: path.relative(directory, file),
      content,
    })),
    semantic,
  )
})

/** Runs the lint and prints its result, all of it on standard output. */
export const lintTokens = Effect.gen(function* () {
  const { directory } = yield* StylesPackage
  const path = yield* Path.Path

  const problems = yield* checkColorTokens
  if (problems.length > 0) {
    yield* Console.log('--pathable-color-* :root consolidation check failed:\n')
    for (const problem of problems) {
      yield* Console.log(`  ${problem}`)
    }
    return yield* new ColorTokensNotConsolidated({ count: problems.length })
  }

  const definedTokens = yield* readDefinedTokens
  yield* Console.log(`Defined tokens: ${definedTokens.length}\n`)

  const { scssFiles, storyFiles } = yield* listScannedFiles
  const scss = yield* readSources(scssFiles)
  const declared = new Set(
    scss.flatMap(({ content }) => [...extractDeclaredTokens(content)]),
  )
  const issues = findUndefinedReferences(
    yield* readSources([...scssFiles, ...storyFiles]),
    definedTokens,
    declared,
  )

  if (issues.length === 0) {
    yield* Console.log('All var(--*) references resolve to defined tokens.')
    return
  }

  yield* Console.log(`Undefined token references: ${issues.length}\n`)
  for (const issue of issues) {
    const file = path.relative(directory, issue.file)
    yield* Console.log(
      `${file}:${issue.line}: undefined token "${issue.token}"`,
    )
    if (issue.suggestions.length > 0) {
      yield* Console.log(`  Did you mean: ${issue.suggestions.join(', ')}?`)
    }
  }
  return yield* new UndefinedTokenReferences({ count: issues.length })
})
