/**
 * The generator's gathering and writing. It reads the sources a target renders
 * from (fixtures, React examples, the CSS manifest, the React guidance
 * sources), runs the rules that need the fixtures, hands plain data to
 * renderTarget of @pathableai/component-pages and writes what comes back. Each
 * writer removes output files it no longer produces, so a page or fixture
 * folder that is deleted or renamed leaves nothing behind. Nothing here builds
 * Markdown or MDX.
 */

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

import { behaviourOf } from '@pathableai/behaviour-specification'
import {
  behaviourSpecificationPaths,
  clientOnlyStates,
  isStaticPublic,
  needsReactExamples,
  pagesDir as sourcePagesDir,
  readEntryPoint,
  readPages,
  readReactSources,
  renderTarget as renderTargetFiles,
  showsReactBehaviour,
  storybookOnly,
  type Page,
} from '@pathableai/component-pages'

import {
  checkClientOnly,
  checkOfficialFolder,
  checkReactCoverage,
} from '@pathableai/fixtures'
import { Schema } from 'effect'

import { buildRenderedExamples } from './class-name-page.ts'
import { modulesFor } from './css-modules.ts'
import { coverageOf, examplesOf, fixturesOf } from './sources.ts'
import { thrownMessage } from './thrown.ts'

/** An output target of the generator. */
export type Target = Parameters<typeof renderTargetFiles>[0]

/** The inputs of renderTarget, open to being built up. */
type Inputs = {
  -readonly [K in keyof Parameters<typeof renderTargetFiles>[1]]: Parameters<
    typeof renderTargetFiles
  >[1][K]
}

/** The CSS manifest that the styles build writes. */
const StylesManifest = Schema.Struct({
  modules: Schema.Array(
    Schema.Struct({
      name: Schema.String,
      file: Schema.String,
      classes: Schema.Array(Schema.String),
      requires: Schema.Array(Schema.String),
    }),
  ),
})

/** The parsed CSS manifest. */
export type StylesManifest = typeof StylesManifest.Type

/** What the generator reads of the caller's package.json. */
const PackageFields = Schema.Struct({
  version: Schema.optional(Schema.String),
  peerDependencies: Schema.optional(
    Schema.NullOr(Schema.Record(Schema.String, Schema.String)),
  ),
})

const isStylesManifest = Schema.is(StylesManifest)
const isPackageFields = Schema.is(PackageFields)

/**
 * The fields read of `packageDir`'s package.json, as parsed; throws, naming the
 * file, when one has the wrong shape.
 */
function readPackageFields(packageDir: string) {
  const path = join(packageDir, 'package.json')
  const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'))
  if (!isPackageFields(parsed)) {
    throw new Error(`${path}: version or peerDependencies has the wrong shape`)
  }
  return parsed
}

/**
 * The parsed dist/css/manifest.json of @pathableai/styles, resolved from the
 * package folder `packageDir`; throws if the styles package is unbuilt.
 */
export function readStylesManifest(
  packageDir = process.cwd(),
  specifier = '@pathableai/styles/css/manifest.json',
): StylesManifest {
  const hint =
    'dist/css/manifest.json is missing: run `pnpm --filter @pathableai/styles build` first'
  const require = createRequire(join(packageDir, 'package.json'))
  let path: string
  try {
    path = require.resolve(specifier)
  } catch (error) {
    // Unbuilt: the package resolves but its manifest file is missing. Any
    // other resolution error keeps its own message.
    const [scope = '', name] = specifier.split('/')
    const packageName = scope.startsWith('@') ? `${scope}/${name}` : scope
    if ((error as NodeJS.ErrnoException).code === 'MODULE_NOT_FOUND') {
      try {
        require.resolve(`${packageName}/package.json`)
      } catch {
        throw new Error(`${specifier}: ${thrownMessage(error)}`, {
          cause: error,
        })
      }
      throw new Error(hint, { cause: error })
    }
    throw new Error(`${specifier}: ${thrownMessage(error)}`, { cause: error })
  }
  if (!existsSync(path)) throw new Error(hint)
  const manifest: unknown = JSON.parse(readFileSync(path, 'utf8'))
  if (!isStylesManifest(manifest)) {
    throw new Error(`${specifier}: not a CSS module manifest`)
  }
  return manifest
}

/**
 * The CSS module files a page's fixtures need together: the union of
 * modulesFor over every fixture, in manifest order. Empty with no fixture.
 */
export function cssFilesFor(
  fixtures: ReadonlyMap<string, { readonly html: string }>,
  manifest: StylesManifest,
): Array<string> {
  const needed = new Set<string>()
  for (const { html } of fixtures.values()) {
    for (const name of modulesFor(html, manifest)) needed.add(name)
  }
  return manifest.modules
    .filter((module) => needed.has(module.name))
    .map((module) => module.file)
}

/**
 * The text of a React guidance source, react/<file>. Throws, naming the file,
 * when it is missing, so a renderer never silently drops its section.
 */
export function readReactSource(file: string): string {
  const text = readReactSources()[file]
  if (text === undefined) {
    throw new Error(`components/react/${file}: React guidance source not found`)
  }
  return text
}

/** The module the Storybook pages import their docs blocks from. */
export const STORYBOOK_BLOCKS = '../.storybook/component-docs-blocks'

/**
 * The problems the gathering rules find on one page, to join that page's
 * render problems: the React coverage rule (a folder with any React example
 * needs one for every fixture the page does not declare client-only), the
 * declared client-only states' own rule and, for a page with no example, the
 * official-folder rule (a page static and public in styles with a public
 * React implementation needs one).
 */
export function reactRuleProblems(
  page: Pick<Page, 'slug' | 'data'>,
  fixtures: ReadonlyMap<string, unknown>,
  examples: ReadonlyMap<string, unknown> | undefined,
): Array<string> {
  const folder = `fixtures/${page.slug}`
  const htmlFiles = [...fixtures.keys()].map((state) => `${state}.html`)
  const exampleFiles = [...(examples?.keys() ?? [])].map(
    (state) => `${state}.jsx`,
  )
  const clientOnly = clientOnlyStates(page)
  return [
    ...checkReactCoverage(folder, htmlFiles, exampleFiles, clientOnly),
    ...checkClientOnly(folder, htmlFiles, exampleFiles, clientOnly),
    ...(examples
      ? []
      : checkOfficialFolder(page.slug, needsReactExamples(page), [])),
  ]
}

type GatheredPage = ReturnType<typeof sourcesOfPage>

/**
 * The sources one page renders from, for every target. `getManifest` returns
 * the CSS module manifest; it is called only for a page static and public in styles, so a
 * run over other pages needs no styles build.
 */
export function pageSources(
  page: Page,
  coverage: ReadonlyMap<string, unknown>,
  getManifest?: () => StylesManifest,
): Promise<GatheredPage> {
  // A promise whose executor runs at once, so a throw here rejects it.
  return new Promise((done) => {
    done(sourcesOfPage(page, coverage, getManifest))
  })
}

function sourcesOfPage(
  page: Page,
  coverage: ReadonlyMap<string, unknown>,
  getManifest: (() => StylesManifest) | undefined,
) {
  const covered = coverage.has(page.slug)
  const fixtures = fixturesOf(page.slug)
  const examples = covered ? examplesOf(page.slug) : undefined
  return {
    fixtures,
    cssFiles:
      getManifest && isStaticPublic(page, 'styles')
        ? cssFilesFor(fixtures, getManifest())
        : undefined,
    examples,
    covered: new Set(coverage.keys()),
    guarantees: covered ? readReactSource('guarantees.md') : undefined,
    stylesPage: covered ? readReactSource('styles-page.md') : undefined,
  }
}

/**
 * The behaviour specification of a page interactive in React, read for its
 * React and Storybook pages: what `behaviourOf` returns for `<slug>.feature`
 * in `pagesDir`.
 */
export function behaviourOfPage(page: Page, pagesDir: string = sourcePagesDir) {
  const [found] = behaviourSpecificationPaths([page], pagesDir)
  if (found === undefined) {
    throw new Error(
      `${page.slug}: a React-only page needs a behaviour specification (${page.slug}.feature in ${pagesDir}), and none exists`,
    )
  }
  const { path } = found
  return behaviourOf(readFileSync(path, 'utf8'), path)
}

/** The options of gatherTarget, as its comment describes them. */
export interface GatherOptions {
  pages?: Array<Page> | undefined
  coverage?: ReadonlyMap<string, unknown> | undefined
  readonly packageDir?: string | undefined
  readonly manifest?: string | undefined
  readonly cache?: string | undefined
  readonly loadManifest?: (() => StylesManifest) | undefined
  entryPoint?: string | undefined
  readonly classNamePage?: boolean | undefined
  readonly pagesDir?: string | undefined
}

/**
 * Gathers the inputs of renderTarget for one target, as plain data. The entry point (and, with
 * it, the styles index) is rendered when `entryPoint` is given, or for the
 * styles target when no pages are passed; `classNamePage` adds the React
 * className page. `packageDir` is the caller's package folder (default: the
 * current folder), which supplies the versions, the peer dependencies and the
 * resolution of `manifest` (a module specifier) and of `@pathableai/react`;
 * `cache` is where the className page renders its examples; `pagesDir` is the
 * folder of the source pages and their behaviour specifications.
 */
export async function gatherTarget(
  target: Target,
  {
    pages,
    coverage,
    packageDir = process.cwd(),
    manifest: manifestSpecifier,
    cache,
    loadManifest = () => readStylesManifest(packageDir, manifestSpecifier),
    entryPoint,
    classNamePage = false,
    pagesDir = sourcePagesDir,
  }: GatherOptions = {},
): Promise<Inputs> {
  if (target === 'styles') entryPoint ??= pages ? undefined : readEntryPoint()
  pages ??= readPages(pagesDir)
  // The styles pages use only the fixtures, so the styles build reads nothing
  // from the React package.
  coverage ??= target === 'styles' ? new Map() : coverageOf()
  // Only the styles target, and the React className page built from it, read
  // the manifest, once, and only for a static page.
  let manifest: StylesManifest | undefined
  const getManifest =
    target === 'styles' || classNamePage
      ? () => (manifest ??= loadManifest())
      : undefined
  const sources = new Map<
    string,
    GatheredPage & {
      behaviour?: ReturnType<typeof behaviourOfPage>
      problems: Array<string>
    }
  >()
  for (const page of pages) {
    if (target !== 'storybook' && storybookOnly(page)) continue
    const gathered = await pageSources(page, coverage, getManifest)
    // The React coverage and official-folder rules run here, where the
    // sources are gathered; renderTarget only reports their problems.
    sources.set(page.slug, {
      ...gathered,
      // The React and Storybook pages of a page interactive in React show its
      // behaviour.
      ...(target !== 'styles' && showsReactBehaviour(page)
        ? { behaviour: behaviourOfPage(page, pagesDir) }
        : {}),
      problems: reactRuleProblems(page, gathered.fixtures, gathered.examples),
    })
  }
  const inputs: Inputs = {
    pages,
    sources,
    covered: new Set(coverage.keys()),
    storybookBlocks: STORYBOOK_BLOCKS,
    entryPoint,
  }
  if (target !== 'styles') inputs.reactSources = readReactSources()
  if (target === 'styles') {
    inputs.versions = { styles: readPackageFields(packageDir).version }
  }
  if (target === 'react') {
    inputs.peerDependencies =
      readPackageFields(packageDir).peerDependencies ?? {}
    if (classNamePage) {
      inputs.renderedExamples = await buildRenderedExamples(
        coverage,
        undefined,
        packageDir,
        cache,
      )
    }
  }
  return inputs
}

/**
 * Gathers the inputs of one target and renders it: its whole file map. A
 * convenience for the component-docs tests; the CLI and the checks call
 * gatherTarget and the package's renderTarget themselves.
 */
export async function renderTarget(
  target: Target,
  options?: GatherOptions,
): Promise<Map<string, string>> {
  return renderTargetFiles(target, await gatherTarget(target, options))
}

/** Files in `dir` that `files` does not produce, matching `pattern`. */
function stale(
  dir: string,
  files: ReadonlyMap<string, string>,
  pattern: RegExp,
) {
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter(
    (file) => pattern.test(file) && !files.has(file),
  )
}

/** Writes `files` into `dir` and removes stale files matching `pattern`. */
export function writeFiles(
  dir: string,
  files: ReadonlyMap<string, string>,
  pattern: RegExp,
): void {
  mkdirSync(dir, { recursive: true })
  for (const file of stale(dir, files, pattern)) rmSync(join(dir, file))
  for (const [file, contents] of files) writeFileSync(join(dir, file), contents)
}

/** The files a writer owns in its output folder, per target. The caller supplies the folder. */
export const OUTPUTS = {
  styles: { pattern: /^(?!index\.md$).*\.md$/u },
  react: { pattern: /\.md$/u },
  storybook: { pattern: /\.(?:mdx|stories\.tsx?)$/u },
}
