#!/usr/bin/env node
/**
 * Generates the React component inventory in packages/react/README.md, and
 * checks that the committed inventory is current.
 *
 *   node scripts/react-inventory.ts           write the README
 *   node scripts/react-inventory.ts --check   exit 1 when it is stale
 *
 * The inventory is read statically from the TypeScript source of
 * packages/react/src and from the front matter of components/pages/*.md. It lists
 * each public component (a PascalCase value export of src/index.ts; one
 * defined outside src/components/ has no component page) and each internal
 * component part (a PascalCase value export of a src/internal/ module reached
 * from a public component, or one in a `.tsx` module that no public component
 * reaches, listed as not yet used by a public component; a part built ahead of
 * its component), with the
 * component pages and fixture folders it realises (more than one when pages
 * are realised through its props, slugs sorted) or the public components that
 * use it, and the @pathableai/styles CSS files its own module imports. The
 * table sits between the react-inventory markers; the rest of the README is
 * hand-written. Discovery errors exit 1 in both modes.
 */

import { realpathSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { NodeRuntime, NodeServices } from '@effect/platform-node'
import { type Page, readPages } from '@pathableai/component-pages'
import {
  Cause,
  Console,
  Context,
  Effect,
  FileSystem,
  Layer,
  Logger,
  Option,
  Runtime,
  Schema,
  SchemaTransformation,
} from 'effect'
import { CliConfig, Command, Flag } from 'effect/cli'
import prettier from 'prettier'
import ts from 'typescript'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const START_MARKER = '<!-- react-inventory:start -->'
const END_MARKER = '<!-- react-inventory:end -->'
const README = 'packages/react/README.md'
const STYLES_PREFIX = '@pathableai/styles/'
const COMPONENT_NAME = /^[A-Z][A-Za-z0-9]*$/u

const reasonOf = (cause: unknown) =>
  cause instanceof Error ? cause.message : String(cause)

/** A TypeScript module, or the folder of the internal ones, cannot be read. */
export class SourceUnreadable extends Schema.TaggedError<SourceUnreadable>()(
  'SourceUnreadable',
  { path: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    return `cannot read ${this.path}: ${reasonOf(this.cause)}`
  }
  get lines(): ReadonlyArray<string> {
    return [this.message]
  }
}

/** The component pages cannot be read. */
export class PagesUnreadable extends Schema.TaggedError<PagesUnreadable>()(
  'PagesUnreadable',
  { root: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    return `cannot read the component pages of ${this.root}: ${reasonOf(this.cause)}`
  }
  get lines(): ReadonlyArray<string> {
    return [this.message]
  }
}

/** The React README cannot be read or written. */
export class ReadmeUnavailable extends Schema.TaggedError<ReadmeUnavailable>()(
  'ReadmeUnavailable',
  { operation: Schema.Literals(['read', 'write']), cause: Schema.Defect() },
) {
  override get message(): string {
    return `cannot ${this.operation} ${README}: ${reasonOf(this.cause)}`
  }
  get lines(): ReadonlyArray<string> {
    return [this.message]
  }
}

/** Prettier cannot format the README. */
export class ReadmeFormatFailed extends Schema.TaggedError<ReadmeFormatFailed>()(
  'ReadmeFormatFailed',
  { cause: Schema.Defect() },
) {
  override get message(): string {
    return `cannot format ${README}: ${reasonOf(this.cause)}`
  }
  get lines(): ReadonlyArray<string> {
    return [this.message]
  }
}

/** The source, the pages or the README markers do not give an inventory. */
export class InventoryProblems extends Schema.TaggedError<InventoryProblems>()(
  'InventoryProblems',
  { problems: Schema.Array(Schema.String) },
) {
  override get message(): string {
    return this.problems.join('\n')
  }
  get lines(): ReadonlyArray<string> {
    return this.problems
  }
}

/** The committed inventory differs from the generated one. */
export class InventoryStale extends Schema.TaggedError<InventoryStale>()(
  'InventoryStale',
  {},
) {
  override get message(): string {
    return `${README}: the React component inventory is stale; run pnpm inventory:react`
  }
  get lines(): ReadonlyArray<string> {
    return [this.message]
  }
}

const parseSource = (file: string, text: string) =>
  ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )

/** The syntax trees of TypeScript modules, from the compiler API. */
export class TypeScriptSyntax extends Context.Service<
  TypeScriptSyntax,
  {
    readonly parse: (
      file: string,
    ) => Effect.Effect<ts.SourceFile, SourceUnreadable>
  }
>()('@pathable/root/react-inventory/TypeScriptSyntax') {
  /** Reads through whichever `FileSystem` the caller provides. */
  static readonly layerNoDeps = Layer.effect(
    TypeScriptSyntax,
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      return TypeScriptSyntax.of({
        parse: (file) =>
          fs.readFileString(file).pipe(
            Effect.map((text) => parseSource(file, text)),
            Effect.mapError(
              (cause) => new SourceUnreadable({ path: file, cause }),
            ),
          ),
      })
    }),
  )

  /** Parses the modules of `files` (path to text); any other is unreadable. */
  static readonly layerTest = (files: Readonly<Record<string, string>>) =>
    Layer.succeed(
      TypeScriptSyntax,
      TypeScriptSyntax.of({
        parse: (file) => {
          const text = files[file]
          return text === undefined
            ? Effect.fail(
                new SourceUnreadable({ path: file, cause: 'no such module' }),
              )
            : Effect.succeed(parseSource(file, text))
        },
      }),
    )
}

/** The component pages of a repository. */
export class ComponentPages extends Context.Service<
  ComponentPages,
  {
    readonly read: (
      root: string,
    ) => Effect.Effect<ReadonlyArray<Page>, PagesUnreadable>
  }
>()('@pathable/root/react-inventory/ComponentPages') {
  /** Reads with `readPages`; asks `FileSystem` whether another root has pages. */
  static readonly layerNoDeps = Layer.effect(
    ComponentPages,
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const readFrom = (root: string, dir?: string) =>
        Effect.try({
          try: () => readPages(dir),
          catch: (cause) => new PagesUnreadable({ root, cause }),
        })
      return ComponentPages.of({
        read: Effect.fnUntraced(function* (root) {
          // This repository's pages are read through the reader, with no path
          // into the workspace; a root other than this repository (the tests'
          // scratch copies) is read from its own components/pages folder.
          if (resolve(root) === repoRoot) return yield* readFrom(root)
          const dir = join(root, 'components', 'pages')
          const exists = yield* fs
            .exists(dir)
            .pipe(Effect.orElseSucceed(() => false))
          return exists ? yield* readFrom(root, dir) : []
        }),
      })
    }),
  )

  /** Gives `pages` for every root. */
  static readonly layerTest = (pages: ReadonlyArray<Page>) =>
    Layer.succeed(
      ComponentPages,
      ComponentPages.of({ read: () => Effect.succeed(pages) }),
    )
}

/** Parses a module once for the inventory being collected. */
type Read = (file: string) => Effect.Effect<ts.SourceFile, SourceUnreadable>

const exists = Effect.fnUntraced(function* (path: string) {
  const fs = yield* FileSystem.FileSystem
  return yield* fs.exists(path).pipe(Effect.orElseSucceed(() => false))
})

/** Resolves a relative specifier to a TypeScript file, or undefined. */
const resolveModule = Effect.fnUntraced(function* (
  from: string,
  specifier: string,
) {
  if (!specifier.startsWith('.')) return undefined
  const base = resolve(dirname(from), specifier.replace(/\.js$/u, ''))
  for (const file of [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')]) {
    if (yield* exists(file)) return file
  }
  return undefined
})

const specifierOf = (node: ts.ImportDeclaration | ts.ExportDeclaration) =>
  node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)
    ? node.moduleSpecifier.text
    : undefined

const isExported = (node: ts.Node) =>
  ts.canHaveModifiers(node) &&
  (ts
    .getModifiers(node)
    ?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword) ??
    false)

/** Names of the value (non type-only) exports a module declares itself. */
const ownValueExports = (source: ts.SourceFile) => {
  const names: Array<string> = []
  for (const node of source.statements) {
    if (ts.isExportDeclaration(node)) {
      if (
        node.isTypeOnly ||
        node.moduleSpecifier ||
        !node.exportClause ||
        !ts.isNamedExports(node.exportClause)
      ) {
        continue
      }
      for (const element of node.exportClause.elements) {
        if (!element.isTypeOnly) names.push(element.name.text)
      }
    } else if (isExported(node)) {
      if (ts.isVariableStatement(node)) {
        for (const declaration of node.declarationList.declarations) {
          if (ts.isIdentifier(declaration.name)) {
            names.push(declaration.name.text)
          }
        }
      } else if (
        (ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) &&
        node.name
      ) {
        names.push(node.name.text)
      }
    }
  }
  return names
}

/** The value `export { Name } from` elements of a module, with their source. */
const reExports = (source: ts.SourceFile) =>
  source.statements.filter(ts.isExportDeclaration).flatMap((node) => {
    const specifier = specifierOf(node)
    if (
      node.isTypeOnly ||
      specifier === undefined ||
      !node.exportClause ||
      !ts.isNamedExports(node.exportClause)
    ) {
      return []
    }
    return node.exportClause.elements
      .filter((element) => !element.isTypeOnly)
      .map((element) => ({
        name: element.name.text,
        imported: (element.propertyName ?? element.name).text,
        specifier,
      }))
  })

/** Follows `export { Name } from` re-exports to the module defining Name. */
const definingModule = (
  read: Read,
  file: string,
  name: string,
): Effect.Effect<string | undefined, SourceUnreadable, FileSystem.FileSystem> =>
  Effect.gen(function* () {
    const found = reExports(yield* read(file)).find(
      (element) => element.name === name,
    )
    if (!found) return file
    const target = yield* resolveModule(file, found.specifier)
    return target
      ? yield* definingModule(read, target, found.imported)
      : undefined
  })

/** Relative modules a module imports or re-exports, type-only ones excluded. */
const relativeDependencies = Effect.fnUntraced(function* (
  read: Read,
  file: string,
) {
  const dependencies: Array<string> = []
  for (const node of (yield* read(file)).statements) {
    if (!ts.isImportDeclaration(node) && !ts.isExportDeclaration(node)) continue
    const specifier = specifierOf(node)
    const typeOnly = ts.isImportDeclaration(node)
      ? node.importClause?.isTypeOnly
      : node.isTypeOnly
    if (specifier === undefined || typeOnly) continue
    const target = yield* resolveModule(file, specifier)
    if (target) dependencies.push(target)
  }
  return dependencies
})

/** Styles CSS files a module imports for their side effects, sorted. */
const cssImports = (source: ts.SourceFile) =>
  source.statements
    .filter(ts.isImportDeclaration)
    .flatMap((node) => {
      const specifier = node.importClause ? undefined : specifierOf(node)
      return specifier?.startsWith(STYLES_PREFIX) && specifier.endsWith('.css')
        ? [specifier.slice(STYLES_PREFIX.length)]
        : []
    })
    .sort()

const reachable = Effect.fnUntraced(function* (read: Read, start: string) {
  const seen = new Set<string>()
  const visit = (
    file: string,
  ): Effect.Effect<void, SourceUnreadable, FileSystem.FileSystem> =>
    Effect.gen(function* () {
      if (seen.has(file)) return
      seen.add(file)
      for (const dependency of yield* relativeDependencies(read, file)) {
        yield* visit(dependency)
      }
    })
  yield* visit(start)
  return seen
})

/** Every TypeScript module under a directory, recursively. */
const internalModules = Effect.fnUntraced(
  function* (dir: string) {
    const fs = yield* FileSystem.FileSystem
    if (!(yield* exists(dir))) return []
    const candidates = (yield* fs.readDirectory(dir, { recursive: true }))
      .map((entry) => join(dir, entry))
      .filter(
        (file) => /\.tsx?$/u.test(file) && !/\.(test|d)\.tsx?$/u.test(file),
      )
    const files: Array<string> = []
    for (const file of candidates) {
      const info = yield* fs.stat(file)
      if (info.type === 'File' && !file.includes('__tests__')) files.push(file)
    }
    return files.sort()
  },
  (effect, dir) =>
    effect.pipe(
      Effect.mapError((cause) => new SourceUnreadable({ path: dir, cause })),
    ),
)

const decodeExport = Schema.decodeUnknownOption(
  Schema.Struct({ export: Schema.String }),
)

const decodeAdditionalExports = Schema.decodeUnknownOption(
  Schema.Struct({ 'additional-exports': Schema.Array(Schema.Unknown) }),
)

/** The React exports a page's `react` front matter declares. */
const declaredExports = (react: unknown) =>
  [
    react,
    ...Option.match(decodeAdditionalExports(react), {
      onNone: () => [],
      onSome: (declared) => declared['additional-exports'],
    }),
  ].flatMap((entry) =>
    Option.match(decodeExport(entry), {
      onNone: () => [],
      onSome: (declared) => [declared.export],
    }),
  )

/**
 * Component pages by declared React export: Map(name -> sorted slugs). More
 * than one page may declare an export, when a page is realised through the
 * props of another page's component.
 */
const pageExports = (pages: ReadonlyArray<Page>) => {
  const exportsBySlug = new Map<string, Array<string>>()
  for (const { slug, data } of pages) {
    for (const name of declaredExports(data['react'])) {
      const slugs = exportsBySlug.get(name) ?? []
      if (!slugs.includes(slug)) slugs.push(slug)
      exportsBySlug.set(name, slugs.sort())
    }
  }
  return exportsBySlug
}

/** One row of the inventory table. */
export interface Row {
  readonly name: string
  readonly visibility: 'public' | 'internal'
  readonly realises: string
  readonly css: ReadonlyArray<string>
}

/** Reads the inventory of the repository at `root`, with its discovery errors. */
export const collectInventory = Effect.fn('react-inventory.collect')(function* (
  root: string,
) {
  const syntax = yield* TypeScriptSyntax
  const sources = new Map<string, ts.SourceFile>()
  const read: Read = Effect.fnUntraced(function* (file) {
    const source = sources.get(file) ?? (yield* syntax.parse(file))
    sources.set(file, source)
    return source
  })
  const errors: Array<string> = []
  const src = join(root, 'packages/react/src')
  const componentsDir = `${join(src, 'components')}/`
  const internalDir = `${join(src, 'internal')}/`
  const index = join(src, 'index.ts')
  const componentPages = yield* ComponentPages
  const pages = pageExports(yield* componentPages.read(root))

  const indexSource = yield* read(index)
  const publics: Array<{ name: string; file: string }> = []
  for (const name of ownValueExports(indexSource).concat(
    reExports(indexSource).map((element) => element.name),
  )) {
    const file = yield* definingModule(read, index, name)
    if (file && COMPONENT_NAME.test(name)) publics.push({ name, file })
  }

  const rows: Array<Row> = []
  const parts = new Map<
    string,
    { name: string; css: Array<string>; usedBy: Set<string> }
  >()
  for (const { name, file } of publics) {
    const slugs = pages.get(name)
    if (slugs) {
      rows.push({
        name,
        visibility: 'public',
        realises: slugs
          .map(
            (slug) =>
              `page \`components/pages/${slug}.md\`, fixtures \`fixtures/${slug}/\``,
          )
          .join('; '),
        css: cssImports(yield* read(file)),
      })
    } else if (file.startsWith(componentsDir)) {
      errors.push(
        `Public component ${name} has no component page declaring the React export ${name} (react.export or react.additional-exports).`,
      )
    }
    if (!slugs && !file.startsWith(componentsDir)) {
      rows.push({
        name,
        visibility: 'public',
        realises: 'no component page',
        css: cssImports(yield* read(file)),
      })
    }
    for (const dependency of yield* reachable(read, file)) {
      if (!dependency.startsWith(internalDir)) continue
      const source = yield* read(dependency)
      for (const part of ownValueExports(source)) {
        if (!COMPONENT_NAME.test(part)) continue
        const key = `${dependency}#${part}`
        const entry = parts.get(key) ?? {
          name: part,
          css: cssImports(source),
          usedBy: new Set<string>(),
        }
        entry.usedBy.add(name)
        parts.set(key, entry)
      }
    }
  }
  const reached = new Set([...parts.keys()].map((key) => key.split('#')[0]))
  for (const file of yield* internalModules(internalDir)) {
    if (reached.has(file) || !file.endsWith('.tsx')) continue
    const source = yield* read(file)
    const css = cssImports(source)
    for (const part of ownValueExports(source)) {
      if (!COMPONENT_NAME.test(part)) continue
      rows.push({
        name: part,
        visibility: 'internal',
        realises: 'not yet used by a public component',
        css,
      })
    }
  }
  for (const part of parts.values()) {
    rows.push({
      name: part.name,
      visibility: 'internal',
      realises: `used by ${[...part.usedBy]
        .sort()
        .map((user) => `\`${user}\``)
        .join(', ')}`,
      css: part.css,
    })
  }
  const order = (row: Row) =>
    `${row.visibility === 'public' ? 0 : 1}${row.name}`
  rows.sort((a, b) => order(a).localeCompare(order(b)))
  return { rows, errors }
})

/** Renders the inventory rows as a Markdown table. */
const renderTable = (rows: ReadonlyArray<Row>) =>
  [
    '| Component | Visibility | Realises or used by | CSS it imports |',
    '| --- | --- | --- | --- |',
    ...rows.map(
      (row) =>
        `| \`${row.name}\` | ${row.visibility} | ${row.realises} | ${
          row.css.length
            ? row.css.map((css) => `\`${css}\``).join(', ')
            : 'none'
        } |`,
    ),
  ].join('\n')

// `readFileString` drops a byte order mark, which a rewrite must keep.
const decoder = new TextDecoder('utf-8', { ignoreBOM: true })

/** The README as committed and as it is with a current inventory. */
const generateReadme = Effect.fnUntraced(function* (root: string) {
  const fs = yield* FileSystem.FileSystem
  const file = join(root, README)
  const current = yield* fs.readFile(file).pipe(
    Effect.map((bytes) => decoder.decode(bytes)),
    Effect.mapError(
      (cause) => new ReadmeUnavailable({ operation: 'read', cause }),
    ),
  )
  const { rows, errors } = yield* collectInventory(root)
  const start = current.indexOf(START_MARKER)
  const end = current.indexOf(END_MARKER)
  if (start === -1 || end < start) {
    return yield* new InventoryProblems({
      problems: [
        ...errors,
        `${README}: the react-inventory markers are missing.`,
      ],
    })
  }
  if (errors.length > 0) {
    return yield* new InventoryProblems({ problems: errors })
  }
  const merged = `${current.slice(0, start + START_MARKER.length)}\n\n${renderTable(rows)}\n\n${current.slice(end)}`
  const text = yield* Effect.tryPromise({
    try: async () => {
      const options = (await prettier.resolveConfig(file)) ?? {}
      return prettier.format(merged, { ...options, filepath: file })
    },
    catch: (cause) => new ReadmeFormatFailed({ cause }),
  })
  return { file, text, current }
})

/** Whether the program writes the inventory or only checks it. */
export type Mode = 'check' | 'write'

/** Writes or checks the inventory, and succeeds with the line that says so. */
export const run = Effect.fn('react-inventory')(function* (
  root: string,
  mode: Mode,
) {
  const fs = yield* FileSystem.FileSystem
  const { file, text, current } = yield* generateReadme(root)
  if (mode === 'check') {
    if (text !== current) return yield* new InventoryStale()
    return 'The React component inventory is current.'
  }
  if (text !== current) {
    yield* fs
      .writeFileString(file, text)
      .pipe(
        Effect.mapError(
          (cause) => new ReadmeUnavailable({ operation: 'write', cause }),
        ),
      )
  }
  return `${README}: inventory written.`
})

const CheckFlag = Schema.Boolean.pipe(
  Schema.decodeTo(
    Schema.Literals(['check', 'write']),
    SchemaTransformation.transform({
      decode: (check) => (check ? 'check' : 'write'),
      encode: (mode) => mode === 'check',
    }),
  ),
)

const command = (root: string) =>
  Command.make(
    'react-inventory',
    {
      mode: Flag.Boolean('check').pipe(
        Flag.withDefault(false),
        Flag.withSchema(CheckFlag),
      ),
    },
    ({ mode }) =>
      run(root, mode).pipe(Effect.flatMap((line) => Console.log(line))),
  )

// No built-in flags: `--help` would exit 0 without reading the inventory.
const cli = CliConfig.layer({ builtIns: [] })

const isExpected = Schema.is(
  Schema.Union([
    SourceUnreadable,
    PagesUnreadable,
    ReadmeUnavailable,
    ReadmeFormatFailed,
    InventoryProblems,
    InventoryStale,
  ]),
)

/** Writes a failure to standard error: an expected one as its lines alone. */
const report = (cause: Cause.Cause<unknown>) => {
  const error = Cause.squash(cause)
  if (!Runtime.getErrorReported(error)) return Effect.void
  return isExpected(error)
    ? Effect.forEach(error.lines, (line) => Console.error(line), {
        discard: true,
      })
    : Effect.logError(cause)
}

/**
 * The program on the arguments `argv` for the repository at `root`, before its
 * services.
 */
export const main = (argv: ReadonlyArray<string>, root: string = repoRoot) =>
  // Only an exact `--check` selects check mode, and every other argument is
  // ignored, so the parser sees none of them.
  Command.runWith(command(root), { version: '0.0.0' })(
    argv.includes('--check') ? ['--check'] : [],
  ).pipe(
    Effect.provide(cli),
    Effect.tapCause(report),
    Effect.provideService(Logger.LogToStderr, true),
  )

/** The services of `main` as run from the command line. */
export const layer = Layer.mergeAll(
  TypeScriptSyntax.layerNoDeps,
  ComponentPages.layerNoDeps,
).pipe(Layer.provideMerge(NodeServices.layer))

// Not `import.meta.main`: the root's engines allow Node 24.0 and 24.1, which
// lack it, and there the program would check nothing and exit 0.
// `argv[1]` keeps a symlink that `import.meta.url` resolves.
if (
  process.argv[1] !== undefined &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main(process.argv.slice(2)).pipe(
    Effect.provide(layer),
    NodeRuntime.runMain({ disableErrorReporting: true }),
  )
}
