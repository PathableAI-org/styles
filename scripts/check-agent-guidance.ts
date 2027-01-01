#!/usr/bin/env node
/**
 * Checks the guidance in the packed @pathableai/react and @pathableai/styles
 * tarballs.
 *
 *   node scripts/check-agent-guidance.ts
 *
 * Both packages must already be built (`pnpm --filter @pathableai/styles build`
 * then `pnpm --filter @pathableai/react build`). The check packs both, extracts
 * them into a temporary folder, and prints every problem it finds.
 *
 * `checkPackedGuidance` is the check itself: extracted package roots plus the
 * expected inputs in, a list of problem strings out.
 */

import { realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve, sep } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { NodeRuntime, NodeServices } from '@effect/platform-node'
import { coverageOf } from '@pathableai/component-docs/sources'
import {
  escapeRegExp,
  internalClassesBySlug,
  reactOnlyOutputProblems,
} from '@pathableai/component-docs/react-only'
import { gatherTarget } from '@pathableai/component-docs/write'
import {
  implementationOf,
  isReactOnly,
  notesReactBehaviour,
  type Page,
  readEntryPoint,
  readPages,
  renderTarget,
} from '@pathableai/component-pages'
import { readFixtures } from '@pathableai/fixtures'
import { ALLOWED_CLIENT_MODULES } from '@pathableai/harness/client-modules'
import { Git } from '@pathableai/tooling/git'
import { PackedPackage } from '@pathableai/tooling/packed-package'
import {
  Cause,
  Console,
  Context,
  Effect,
  FileSystem,
  Layer,
  PlatformError,
  Predicate,
  Runtime,
  Schema,
} from 'effect'
import { Command } from 'effect/cli'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const guidanceDir = 'agent-guidance'
const skillRelativePath = 'agent-guidance/pathable-react/SKILL.md'
const componentPagesRelativePath =
  'agent-guidance/pathable-react/references/components'
const stylesGuidanceDir = 'components'
const stylesInternalDir = 'dist/internal'
const maxEntryPointBytes = 8 * 1024
const generatedFolders = [
  'packages/react/agent-guidance/',
  'packages/styles/components/',
]

const reasonOf = (cause: unknown) =>
  cause instanceof Error ? cause.message : String(cause)

/** A React package that has not been built, so it holds no guidance. */
class GuidanceNotBuilt extends Schema.TaggedError<GuidanceNotBuilt>()(
  'GuidanceNotBuilt',
  {},
) {
  override get message(): string {
    return `${skillRelativePath} is generated at build time and is missing: run \`pnpm --filter @pathableai/styles build\` then \`pnpm --filter @pathableai/react build\` first`
  }
}

/** A file or folder the check needs cannot be read or created. */
class FileUnavailable extends Schema.TaggedError<FileUnavailable>()(
  'FileUnavailable',
  { path: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    return `cannot use ${this.path}: ${reasonOf(this.cause)}`
  }
}

/** The shared sources cannot be read, or the generator fails on them. */
export class SourcesFailed extends Schema.TaggedError<SourcesFailed>()(
  'SourcesFailed',
  { cause: Schema.Defect() },
) {
  override get message(): string {
    return reasonOf(this.cause)
  }
}

/** The packed packages have problems. */
class GuidanceProblems extends Schema.TaggedError<GuidanceProblems>()(
  'GuidanceProblems',
  { problems: Schema.Array(Schema.String) },
) {
  override get message(): string {
    return this.problems.join('\n')
  }
}

/** What the check reads of a component page. */
type SourcePage = Pick<Page, 'slug' | 'data'> & {
  readonly markdown?: string
}

/** The fixtures of one component folder, by state name. */
interface SourceFixtures {
  readonly folder: string
  readonly fixtures: ReadonlyMap<string, { readonly source: string }>
}

/** The shared sources the packed guidance is held to. */
interface Shared {
  /** Slugs of the covered components. */
  readonly coverage: ReadonlyArray<string>
  /** What the generator writes for React: package-relative path to contents. */
  readonly generated: ReadonlyMap<string, string>
  readonly pages: ReadonlyArray<SourcePage>
  readonly fixtures: ReadonlyArray<SourceFixtures>
}

/** The checkout's @pathableai/react package folder, found by package resolution. */
const resolveReactRoot = () =>
  dirname(
    createRequire(import.meta.url).resolve('@pathableai/react/package.json'),
  )

/**
 * Reads the sources and runs the generator in-process the way
 * scripts/component-docs/cli.ts does for its `react` target. It renders the
 * className page's examples through a cache under the React package's
 * `.cache` folder, which it writes and removes; the guidance itself is not
 * written to disk.
 */
async function readShared(): Promise<Shared> {
  const pages = readPages()
  const coverage = coverageOf()
  const reactRoot = resolveReactRoot()
  const toPackagePath = (path: string) =>
    relative(reactRoot, path).split(sep).join('/')

  const files = renderTarget(
    'react',
    await gatherTarget('react', {
      pages,
      coverage,
      entryPoint: readEntryPoint(),
      classNamePage: true,
      packageDir: reactRoot,
      manifest: '@pathableai/styles/css/manifest.json',
      cache: join(reactRoot, '.cache', 'component-docs'),
    }),
  )
  const generated = new Map<string, string>()
  for (const [file, contents] of files) {
    generated.set(
      toPackagePath(join(reactRoot, componentPagesRelativePath, file)),
      contents,
    )
  }
  return {
    coverage: [...coverage.keys()],
    generated,
    pages,
    fixtures: readFixtures(),
  }
}

/** The checkout's React package and the shared sources. */
export class SharedSources extends Context.Service<
  SharedSources,
  {
    readonly reactPackageRoot: Effect.Effect<string, SourcesFailed>
    readonly read: Effect.Effect<Shared, SourcesFailed>
  }
>()('@pathable/root/check-agent-guidance/SharedSources') {
  /** Reads this checkout and runs its generator. */
  static readonly layer = Layer.succeed(
    SharedSources,
    SharedSources.of({
      reactPackageRoot: Effect.try({
        try: resolveReactRoot,
        catch: (cause) => new SourcesFailed({ cause }),
      }),
      read: Effect.tryPromise({
        try: readShared,
        catch: (cause) => new SourcesFailed({ cause }),
      }),
    }),
  )

  /** Gives `shared`, with the React package at `reactPackageRoot`. */
  static readonly layerTest = (reactPackageRoot: string, shared: Shared) =>
    Layer.succeed(
      SharedSources,
      SharedSources.of({
        reactPackageRoot: Effect.succeed(reactPackageRoot),
        read: Effect.succeed(shared),
      }),
    )
}

// `readFileString` drops a byte order mark, which the check must see.
const decoder = new TextDecoder('utf-8', { ignoreBOM: true })

const readText = Effect.fnUntraced(function* (path: string) {
  const fs = yield* FileSystem.FileSystem
  const bytes = yield* fs
    .readFile(path)
    .pipe(Effect.mapError((cause) => new FileUnavailable({ path, cause })))
  return decoder.decode(bytes)
})

const isNotFound = (error: PlatformError.PlatformError) =>
  error.reason._tag === 'NotFound'

/** Whether a parent of the path is a file, so nothing can be below it. */
const isBelowFile = (error: PlatformError.PlatformError) =>
  Predicate.hasProperty(error.reason.cause, 'code') &&
  error.reason.cause.code === 'ENOTDIR'

/** The files under `root`/`directory`, sorted; none when it is missing. */
const walk = (
  root: string,
  directory: string,
): Effect.Effect<Array<string>, FileUnavailable, FileSystem.FileSystem> =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const folder = resolve(root, directory)
    const failed = (cause: unknown) =>
      new FileUnavailable({ path: folder, cause })
    const names = yield* fs.readDirectory(folder).pipe(
      Effect.catchIf(isNotFound, () => Effect.succeed<Array<string>>([])),
      Effect.mapError(failed),
    )
    const files: Array<string> = []
    for (const name of names) {
      const path = `${directory}/${name}`
      const info = yield* fs
        .stat(resolve(root, path))
        .pipe(Effect.mapError(failed))
      if (info.type === 'Directory') files.push(...(yield* walk(root, path)))
      else files.push(path)
    }
    return files.sort()
  })

const isFile = Effect.fnUntraced(function* (path: string) {
  const fs = yield* FileSystem.FileSystem
  return yield* fs.stat(path).pipe(
    Effect.map((info) => info.type === 'File'),
    Effect.catchIf(
      (error) => isNotFound(error) || isBelowFile(error),
      () => Effect.succeed(false),
    ),
    Effect.mapError((cause) => new FileUnavailable({ path, cause })),
  )
})

function insideRoot(root: string, path: string) {
  const relativePath = relative(root, path)
  return relativePath !== '..' && !relativePath.startsWith(`..${sep}`)
}

/** Returns the problem with the entry point's front matter, or undefined. */
export function frontmatterProblem(markdown: string): string | undefined {
  const match = markdown
    .replace(/\r\n?/gu, '\n')
    .match(/^---\n([\s\S]*?)\n---\n/u)
  if (!match) return 'must start with YAML front matter'
  const fields: Record<string, string> = {}
  for (const line of String(match[1]).split('\n')) {
    const separator = line.indexOf(':')
    if (separator <= 0) return `has an invalid front matter line: ${line}`
    fields[line.slice(0, separator).trim()] = line.slice(separator + 1).trim()
  }
  if (fields['name'] !== 'pathable-react') {
    return `has the front matter name "${fields['name']}", not "pathable-react"`
  }
  if (!fields['description']) return 'has an empty front matter description'
  const keys = Object.keys(fields).sort()
  if (keys.join() !== 'description,name') {
    return `front matter may contain only name and description; found ${keys.join(', ')}`
  }
  return undefined
}

/** A plain string export target; conditional targets are not resolved. */
const conditionTarget = (target: unknown) =>
  typeof target === 'string' ? target : undefined

/**
 * Maps a `@pathableai/styles/<subpath>` reference through the package
 * `exports` map the way Node does: an exact key first, then the longest
 * matching `*` pattern key. Returns the mapped target, or undefined when no
 * key matches or the target is not a plain string (the styles package
 * exports only plain strings, so a conditional target is reported rather
 * than guessed).
 */
function exportTarget(exportsMap: unknown, subpath: string) {
  if (!Predicate.isObject(exportsMap)) return undefined
  const key = `./${subpath}`
  if (Object.hasOwn(exportsMap, key) && !key.includes('*')) {
    return conditionTarget(exportsMap[key])
  }
  let best: { pattern: string; head: string; match: string } | undefined
  for (const pattern of Object.keys(exportsMap)) {
    const star = pattern.indexOf('*')
    if (star === -1) continue
    const head = pattern.slice(0, star)
    const tail = pattern.slice(star + 1)
    if (
      key.length >= pattern.length &&
      key.startsWith(head) &&
      key.endsWith(tail) &&
      (best === undefined || head.length > best.head.length)
    ) {
      best = {
        pattern,
        head,
        match: key.slice(head.length, key.length - tail.length),
      }
    }
  }
  if (!best) return undefined
  return conditionTarget(exportsMap[best.pattern])?.replaceAll('*', best.match)
}

function relativeMarkdownLinks(markdown: string) {
  const links: Array<string> = []
  for (const match of markdown.matchAll(/(?<!!)\[[^\]]+\]\(([^)]+)\)/gu)) {
    const target = String(match[1])
      .trim()
      .replace(/^<|>$/gu, '')
      .split('#', 1)
      .join('')
    if (target === '' || /^[a-z][a-z\d+.-]*:/iu.test(target)) continue
    links.push(target)
  }
  return links
}

function stylesReferences(markdown: string) {
  const paths: Array<string> = []
  for (const match of markdown.matchAll(
    /@pathableai\/styles\/([^\s'"`()[\]<>#,;]+)/gu,
  )) {
    paths.push(String(match[1]).replace(/[.:]+$/u, ''))
  }
  return paths
}

const linkProblems = Effect.fnUntraced(function* (
  root: string,
  files: ReadonlyArray<string>,
) {
  const problems: Array<string> = []
  for (const file of files.filter((name) => name.endsWith('.md'))) {
    const source = resolve(root, file)
    const markdown = yield* readText(source)
    for (const target of relativeMarkdownLinks(markdown)) {
      const resolved = resolve(dirname(source), target)
      if (!insideRoot(root, resolved)) {
        problems.push(`${file} has a link that leaves the package: ${target}`)
      } else if (!(yield* isFile(resolved))) {
        problems.push(`${file} has a broken relative link to ${target}`)
      }
    }
  }
  return problems
})

/** Whether the module text opens with a `'use client'` directive. */
function hasUseClient(text: string) {
  let rest = text
  for (;;) {
    rest = rest.replace(/^(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)+/u, '')
    const directive = /^(["'])([^"'\n]*)\1\s*;?/u.exec(rest)
    if (!directive) return false
    if (directive[2] === 'use client') return true
    rest = rest.slice(directive[0].length)
  }
}

/** Problems with the packed React dist: its `'use client'` modules are exactly the allowed ones. */
const distDirectiveProblems = Effect.fnUntraced(function* (reactRoot: string) {
  const found: Array<string> = []
  for (const file of (yield* walk(reactRoot, 'dist')).filter((name) =>
    /\.m?js$/u.test(name),
  )) {
    if (hasUseClient(yield* readText(resolve(reactRoot, file)))) {
      found.push(file)
    }
  }
  const problems: Array<string> = []
  for (const file of found.filter(
    (name) => !ALLOWED_CLIENT_MODULES.includes(name),
  )) {
    problems.push(
      `The packed React package has a 'use client' directive in ${file}, which is not one of the allowed client modules`,
    )
  }
  for (const file of ALLOWED_CLIENT_MODULES.filter(
    (name) => !found.includes(name),
  )) {
    problems.push(
      `The packed React package has no 'use client' directive in ${file}, which is an allowed client module`,
    )
  }
  return problems
})

// Lenient: a missing or null field is for the rules below to report, and
// `exports` may hold any shape. Any other wrong type fails to decode.
const Ranges = Schema.optional(
  Schema.NullOr(Schema.Record(Schema.String, Schema.String)),
)

const ReactManifest = Schema.Struct({
  files: Schema.optional(Schema.NullOr(Schema.Array(Schema.Unknown))),
  dependencies: Ranges,
  peerDependencies: Ranges,
  optionalDependencies: Ranges,
  devDependencies: Ranges,
})

const StylesManifest = Schema.Struct({
  version: Schema.optional(Schema.NullOr(Schema.String)),
  exports: Schema.optional(Schema.Unknown),
})

/** The `@pathableai/styles` ranges the packed React manifest names, other than the exact packed version. */
function stylesRangeProblems(
  manifest: typeof ReactManifest.Type,
  stylesVersion: string | null | undefined,
) {
  const problems: Array<string> = []
  if (manifest.dependencies?.['@pathableai/styles'] === undefined) {
    problems.push(
      'The packed React manifest must depend on @pathableai/styles in dependencies',
    )
  }
  for (const section of [
    'dependencies',
    'peerDependencies',
    'optionalDependencies',
    'devDependencies',
  ] as const) {
    const range = manifest[section]?.['@pathableai/styles']
    if (range !== undefined && range !== stylesVersion) {
      problems.push(
        `The packed React manifest names @pathableai/styles ${range} in ${section}; it must name exactly the packed version ${stylesVersion}`,
      )
    }
  }
  return problems
}

const manifestProblems = Effect.fnUntraced(function* (
  reactRoot: string,
  manifest: typeof ReactManifest.Type,
  stylesVersion: string | null | undefined,
) {
  const problems = stylesRangeProblems(manifest, stylesVersion)
  problems.push(...(yield* distDirectiveProblems(reactRoot)))
  if (!manifest.files?.includes(guidanceDir)) {
    problems.push('The React package manifest must publish agent-guidance')
  }
  if (manifest.files?.includes('AGENTS.md')) {
    problems.push(
      'The React package must not publish the contributor-scoped AGENTS.md name',
    )
  }
  const readme = yield* readText(resolve(reactRoot, 'README.md'))
  if (!readme.includes(skillRelativePath)) {
    problems.push(
      `The React README must point consumers to ${skillRelativePath}`,
    )
  }
  return problems
})

/**
 * The class names each internal stylesheet of the packed styles package
 * (`dist/internal/<slug>.css`) defines, by page slug, as the shared
 * `internalClassesBySlug` computes them against every other CSS file of the
 * package. Empty when the package ships no internal folder.
 */
const packedInternalClasses = Effect.fnUntraced(function* (stylesRoot: string) {
  const all = (yield* walk(stylesRoot, '.')).filter((name) =>
    name.endsWith('.css'),
  )
  const inInternal = (name: string) =>
    name.startsWith(`./${stylesInternalDir}/`)
  const internalCss: Array<[string, string]> = []
  for (const file of all.filter(inInternal)) {
    internalCss.push([
      file.slice(`./${stylesInternalDir}/`.length).replace(/\.css$/u, ''),
      yield* readText(resolve(stylesRoot, file)),
    ])
  }
  const publicCss: Array<string> = []
  for (const file of all.filter((name) => !inInternal(name))) {
    publicCss.push(yield* readText(resolve(stylesRoot, file)))
  }
  return internalClassesBySlug(internalCss, publicCss)
})

const namesClass = (text: string, name: string) =>
  new RegExp(`(?<![\\w-])${escapeRegExp(name)}(?![\\w-])`, 'u').test(text)

/** One problem for each internal class `files` of `root` name. */
const internalClassProblems = Effect.fnUntraced(function* (
  root: string,
  files: ReadonlyArray<string>,
  classes: ReadonlySet<string>,
) {
  const problems: Array<string> = []
  if (classes.size === 0) return problems
  for (const file of files.filter((name) => name.endsWith('.md'))) {
    const markdown = yield* readText(resolve(root, file))
    for (const name of [...classes].sort()) {
      if (namesClass(markdown, name)) {
        problems.push(
          `${file} names the internal class ${name}, which is not public API: internal classes stay out of guidance`,
        )
      }
    }
  }
  return problems
})

/**
 * The problems of the source fixtures and source pages that name an internal
 * class they may not. An internal class belongs to the component whose slug
 * names the internal stylesheet that defines it, and only when that
 * component's page declares `implementations.styles.visibility:
 * internal`. A fixture or a page of any other component, or of that component
 * without the declaration, must not name it.
 */
function sourceInternalClassProblems(
  bySlug: ReadonlyMap<string, ReadonlySet<string>>,
  pages: ReadonlyArray<SourcePage>,
  fixtures: ReadonlyArray<SourceFixtures>,
) {
  const declares = new Set(
    pages
      .filter(
        (page) => implementationOf(page, 'styles')?.visibility === 'internal',
      )
      .map((page) => page.slug),
  )
  const problems: Array<string> = []
  const scan = (label: string, owner: string, text: string) => {
    for (const [slug, classes] of bySlug) {
      if (owner === slug && declares.has(slug)) continue
      for (const name of [...classes].sort()) {
        if (namesClass(text, name)) {
          problems.push(
            `${label} names the internal class ${name}, which the internal styles of "${slug}" define: only the "${slug}" component may use it, and only when its page declares implementations.styles: internal`,
          )
        }
      }
    }
  }
  for (const page of pages) {
    scan(`components/pages/${page.slug}.md`, page.slug, page.markdown ?? '')
  }
  for (const { folder, fixtures: states } of fixtures) {
    for (const [state, { source }] of states) {
      scan(`fixtures/${folder}/${state}.html`, folder, source)
    }
  }
  return problems
}

/** What `checkPackedGuidance` checks. */
export interface PackedGuidance {
  /** Extracted @pathableai/react package root. */
  readonly reactRoot: string
  /** Extracted @pathableai/styles package root. */
  readonly stylesRoot: string
  /** Slugs of the covered components. */
  readonly coverage: Iterable<string>
  /** What the generator writes for React: package-relative path to contents. */
  readonly generated: ReadonlyMap<string, string>
  /** Paths git tracks under the generated folders. */
  readonly tracked?: ReadonlyArray<string>
  /** The source pages and fixtures; when given, they are checked too. */
  readonly sources?:
    | {
        readonly pages: ReadonlyArray<SourcePage>
        readonly fixtures: ReadonlyArray<SourceFixtures>
      }
    | undefined
}

/** Checks the extracted packages and returns every problem found. */
export const checkPackedGuidance = Effect.fn('checkPackedGuidance')(function* ({
  reactRoot,
  stylesRoot,
  coverage,
  generated,
  tracked = [],
  sources,
}: PackedGuidance) {
  const packed = yield* PackedPackage
  const problems: Array<string> = []
  for (const path of tracked) {
    problems.push(`${path} is generated guidance and must not be committed`)
  }

  const reactManifest = yield* packed.readManifest(reactRoot, ReactManifest)
  const stylesManifest = yield* packed.readManifest(stylesRoot, StylesManifest)
  problems.push(
    ...(yield* manifestProblems(
      reactRoot,
      reactManifest,
      stylesManifest.version,
    )),
  )

  const reactFiles = yield* walk(reactRoot, guidanceDir)
  const stylesFiles = yield* walk(stylesRoot, stylesGuidanceDir)

  const skillPath = resolve(reactRoot, skillRelativePath)
  if (!(yield* isFile(skillPath))) {
    problems.push(
      `${skillRelativePath} is missing from the packed React package`,
    )
  } else {
    const skill = yield* readText(skillPath)
    const problem = frontmatterProblem(skill)
    if (problem) problems.push(`${skillRelativePath} ${problem}`)
    const bytes = Buffer.byteLength(skill)
    if (bytes >= maxEntryPointBytes) {
      problems.push(
        `${skillRelativePath} must stay below 8 KiB; it is ${bytes} bytes`,
      )
    }
  }

  const bySlug = yield* packedInternalClasses(stylesRoot)
  if (sources) {
    problems.push(
      ...sourceInternalClassProblems(bySlug, sources.pages, sources.fixtures),
    )
  }
  const internal = new Set([...bySlug.values()].flatMap((names) => [...names]))
  problems.push(
    ...(yield* internalClassProblems(reactRoot, reactFiles, internal)),
  )
  problems.push(
    ...(yield* internalClassProblems(stylesRoot, stylesFiles, internal)),
  )

  problems.push(...(yield* linkProblems(reactRoot, reactFiles)))
  problems.push(...(yield* linkProblems(stylesRoot, stylesFiles)))

  for (const file of reactFiles.filter((name) => name.endsWith('.md'))) {
    const markdown = yield* readText(resolve(reactRoot, file))
    for (const path of new Set(stylesReferences(markdown))) {
      const target = exportTarget(stylesManifest.exports, path)
      if (target === undefined) {
        problems.push(
          `${file} references @pathableai/styles/${path}, which is not exported by the packed styles package`,
        )
        continue
      }
      const resolved = resolve(stylesRoot, target)
      if (!insideRoot(stylesRoot, resolved) || !(yield* isFile(resolved))) {
        problems.push(
          `${file} references @pathableai/styles/${path}, whose export target ${target} is not a file in the packed styles package`,
        )
      }
    }
  }

  const prefix = `${componentPagesRelativePath}/`
  const packedSlugs = new Set(
    reactFiles
      .filter((name) => name.startsWith(prefix) && name.endsWith('.md'))
      .map((name) => name.slice(prefix.length, -'.md'.length)),
  )
  // A React-only page's packed React page prints no Class column. Its code
  // panels naming no internal class is the internalClassProblems rule above,
  // over every packed React page.
  const reactOnlySlugs = new Set(
    (sources?.pages ?? []).filter(isReactOnly).map((page) => page.slug),
  )
  for (const file of reactFiles.filter((name) => name.startsWith(prefix))) {
    const slug = file.slice(prefix.length, -'.md'.length)
    if (!file.endsWith('.md') || !reactOnlySlugs.has(slug)) continue
    problems.push(
      ...reactOnlyOutputProblems({
        file,
        slug,
        text: yield* readText(resolve(reactRoot, file)),
        internalClasses: [],
      }),
    )
  }
  // A page static in styles and interactive in React shows its behaviour only
  // on its React page, so the packed page must have the generated section.
  for (const page of sources?.pages ?? []) {
    const { slug } = page
    if (!packedSlugs.has(slug) || !notesReactBehaviour(page)) {
      continue
    }
    const file = `${prefix}${slug}.md`
    const text = yield* readText(resolve(reactRoot, file))
    if (!/^### Behaviour$/mu.test(text)) {
      problems.push(
        `${file} has no "### Behaviour" section, but "${slug}" is interactive in React`,
      )
    }
  }
  const covered = new Set(coverage)
  for (const slug of [...covered].sort()) {
    if (!packedSlugs.has(slug)) {
      problems.push(`The packed React component pages are missing ${slug}`)
    }
  }
  for (const slug of [...packedSlugs].sort()) {
    if (!covered.has(slug)) {
      problems.push(
        `The packed React component pages include uncovered ${slug}`,
      )
    }
  }

  for (const file of reactFiles) {
    if (!generated.has(file)) {
      problems.push(
        `${file} is not written by the generator from the shared sources`,
      )
    } else if (
      (yield* readText(resolve(reactRoot, file))) !== generated.get(file)
    ) {
      problems.push(`${file} differs from what the generator writes`)
    }
  }
  for (const file of generated.keys()) {
    if (!reactFiles.includes(file)) {
      problems.push(`${file} is written by the generator but not packed`)
    }
  }

  return problems
})

const packAndExtract = Effect.fnUntraced(function* (
  packageName: string,
  destination: string,
) {
  const packed = yield* PackedPackage
  const tarball = yield* packed.pack(repoRoot, packageName, destination)
  const slug = packageName.replace('@', '').replace('/', '-')
  return yield* packed.extract(tarball, join(destination, `${slug}-extracted`))
})

/** Checks this checkout's packages, and succeeds with the line that says so. */
const run = Effect.fn('check-agent-guidance')(function* () {
  const fs = yield* FileSystem.FileSystem
  const git = yield* Git
  const shared = yield* SharedSources
  const reactPackageRoot = yield* shared.reactPackageRoot
  const skill = resolve(reactPackageRoot, skillRelativePath)
  if (!(yield* fs.exists(skill).pipe(Effect.orElseSucceed(() => false)))) {
    return yield* new GuidanceNotBuilt()
  }
  const temporaryRoot = yield* fs
    .makeTempDirectoryScoped({ prefix: 'pathable-guidance-' })
    .pipe(
      Effect.mapError(
        (cause) => new FileUnavailable({ path: 'a temporary folder', cause }),
      ),
    )
  const stylesRoot = yield* packAndExtract('@pathableai/styles', temporaryRoot)
  const reactRoot = yield* packAndExtract('@pathableai/react', temporaryRoot)
  const { coverage, generated, pages, fixtures } = yield* shared.read
  const tracked = yield* git.lines(repoRoot, [
    'ls-files',
    '--',
    ...generatedFolders,
  ])
  const problems = yield* checkPackedGuidance({
    reactRoot,
    stylesRoot,
    coverage,
    generated,
    tracked: tracked.filter(Boolean),
    sources: { pages, fixtures },
  })
  if (problems.length > 0) {
    return yield* new GuidanceProblems({ problems })
  }
  return `[agent-guidance] Packed guidance passed: ${generated.size} React files, ${coverage.length} components`
}, Effect.scoped)

const command = Command.make('check-agent-guidance', {}, () =>
  run().pipe(Effect.flatMap((line) => Console.log(line))),
)

const isProblems = Schema.is(GuidanceProblems)

/** Writes a failure to standard error, one line for each problem. */
const report = (cause: Cause.Cause<unknown>) => {
  const error = Cause.squash(cause)
  if (!Runtime.getErrorReported(error)) return Effect.void
  const messages = isProblems(error) ? error.problems : [reasonOf(error)]
  return Effect.forEach(
    messages,
    (message) => Console.error(`[agent-guidance] ${message}`),
    { discard: true },
  )
}

/** The program, before its services. */
export const main =
  // Every argument is ignored, so the parser sees none of them.
  Command.runWith(command, { version: '0.0.0' })([]).pipe(
    Effect.tapCause(report),
  )

/** The services of `main` as run from the command line. */
const layer = Layer.mergeAll(
  SharedSources.layer,
  PackedPackage.layer,
  Git.layer,
).pipe(Layer.provideMerge(NodeServices.layer))

// Not `import.meta.main`: the root's engines allow Node 24.0 and 24.1, which
// lack it, and there the program would check nothing and exit 0.
// `argv[1]` keeps a symlink that `import.meta.url` resolves.
if (
  process.argv[1] !== undefined &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main.pipe(
    Effect.provide(layer),
    NodeRuntime.runMain({ disableErrorReporting: true }),
  )
}
