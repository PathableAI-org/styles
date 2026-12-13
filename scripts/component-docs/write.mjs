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

import {
  readEntryPoint,
  readPages,
  readReactSources,
  renderTarget as renderTargetFiles,
  storybookOnly,
} from '@pathableai/component-pages'

import {
  checkOfficialFolder,
  checkReactCoverage,
} from '@pathableai/fixtures/harness/react-examples'
import { modulesFor, readManifest } from '@pathableai/fixtures/harness/modules'
import { buildRenderedExamples } from './class-name-page.mjs'
import {
  readCoverage,
  readExamples,
  readFixtures,
  repoRoot,
} from './sources.mjs'

/** Where the styles build writes the pages and index it ships. */
export const stylesOutputDir = join(repoRoot, 'packages/styles/components')
export const reactOutputDir = join(
  repoRoot,
  'packages/react/agent-guidance/pathable-react/references/components',
)
const packageRequire = createRequire(import.meta.url)
const stylesManifest = packageRequire.resolve('@pathableai/styles/package.json')
export const reactManifest = packageRequire.resolve(
  '@pathableai/react/package.json',
)
export const storybookOutputDir = join(repoRoot, 'apps/storybook/generated')

/**
 * The CSS module files a page's fixtures need together: the union of
 * modulesFor over every fixture, in manifest order. Empty with no fixture.
 */
export function cssFilesFor(fixtures, manifest) {
  const needed = new Set()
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
export function readReactSource(file) {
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
 * needs one for every fixture) and, for a page with no example, the
 * official-folder rule (a `kind: static` page needs one).
 */
export function reactRuleProblems(page, fixtures, examples) {
  if (!examples) return checkOfficialFolder(page.slug, page, [])
  return checkReactCoverage(
    `fixtures/${page.slug}`,
    [...fixtures.keys()].map((state) => `${state}.html`),
    [...examples.keys()].map((state) => `${state}.jsx`),
  )
}

/**
 * The sources one page renders from, for every target. `getManifest` returns
 * the CSS module manifest; it is called only for a `kind: static` page, so a
 * run over other pages needs no styles build.
 */
export async function pageSources(page, coverage, getManifest) {
  const covered = coverage.has(page.slug)
  const fixtures = readFixtures(page.slug)
  const examples = covered ? readExamples(page.slug) : undefined
  return {
    fixtures,
    cssFiles:
      getManifest && page.data?.kind === 'static'
        ? cssFilesFor(fixtures, getManifest())
        : undefined,
    examples,
    covered: new Set(coverage.keys()),
    guarantees: covered ? readReactSource('guarantees.md') : undefined,
    stylesPage: covered ? readReactSource('styles-page.md') : undefined,
  }
}

/**
 * Gathers the inputs of renderTarget for one target, as plain data. The entry point (and, with
 * it, the styles index) is rendered when `entryPoint` is given, or for the
 * styles target when no pages are passed; `classNamePage` adds the React
 * className page.
 */
export async function gatherTarget(
  target,
  {
    pages,
    coverage,
    loadManifest = readManifest,
    entryPoint,
    classNamePage = false,
  } = {},
) {
  if (target === 'styles') entryPoint ??= pages ? undefined : readEntryPoint()
  pages ??= readPages()
  // The styles pages use only the fixtures, so the styles build reads nothing
  // from the React package.
  coverage ??= target === 'styles' ? new Map() : await readCoverage()
  // Only the styles target, and the React className page built from it, read
  // the manifest, once, and only for a static page.
  let manifest
  const getManifest =
    target === 'styles' || classNamePage
      ? () => (manifest ??= loadManifest())
      : undefined
  const sources = new Map()
  for (const page of pages) {
    if (target !== 'storybook' && storybookOnly(page)) continue
    const gathered = await pageSources(page, coverage, getManifest)
    // The React coverage and official-folder rules run here, where the
    // sources are gathered; renderTarget only reports their problems.
    sources.set(page.slug, {
      ...gathered,
      problems: reactRuleProblems(page, gathered.fixtures, gathered.examples),
    })
  }
  const inputs = {
    pages,
    sources,
    covered: new Set(coverage.keys()),
    storybookBlocks: STORYBOOK_BLOCKS,
    entryPoint,
  }
  if (target !== 'styles') inputs.reactSources = readReactSources()
  if (target === 'styles') {
    inputs.versions = {
      styles: JSON.parse(readFileSync(stylesManifest, 'utf8')).version,
    }
  }
  if (target === 'react') {
    inputs.peerDependencies =
      JSON.parse(readFileSync(reactManifest, 'utf8')).peerDependencies ?? {}
    if (classNamePage) {
      inputs.renderedExamples = await buildRenderedExamples(coverage)
    }
  }
  return inputs
}

/**
 * Gathers the inputs of one target and renders it: its whole file map. A
 * convenience for the component-docs tests; the CLI and the checks call
 * gatherTarget and the package's renderTarget themselves.
 */
export async function renderTarget(target, options) {
  return renderTargetFiles(target, await gatherTarget(target, options))
}

/** Files in `dir` that `files` does not produce, matching `pattern`. */
function stale(dir, files, pattern) {
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter(
    (file) => pattern.test(file) && !files.has(file),
  )
}

/** Writes `files` into `dir` and removes stale files matching `pattern`. */
export function writeFiles(dir, files, pattern) {
  mkdirSync(dir, { recursive: true })
  for (const file of stale(dir, files, pattern)) rmSync(join(dir, file))
  for (const [file, contents] of files) writeFileSync(join(dir, file), contents)
}

/** Output directory and the files a writer owns in it, per target. */
export const OUTPUTS = {
  styles: { dir: stylesOutputDir, pattern: /^(?!index\.md$).*\.md$/u },
  react: { dir: reactOutputDir, pattern: /\.md$/u },
  storybook: { dir: storybookOutputDir, pattern: /\.(?:mdx|stories\.ts)$/u },
}
