/**
 * Writers: read the sources, render every page for one target and write the
 * output. Each writer removes output files it no longer produces, so a page
 * or fixture folder that is deleted or renamed leaves nothing behind.
 */

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'

import {
  readEntryPoint,
  readPages,
  readReactSources,
} from '@pathableai/component-pages'

import {
  entryPointOutput,
  outputDir as stylesOutputDir,
} from '../../packages/styles/scripts/component-index.mjs'

import { checkOfficialFolder } from '../../fixtures/harness/react-examples.mjs'
import { modulesFor, readManifest } from '../../fixtures/harness/modules.mjs'
import { renderEntryPoint } from './entry-point.mjs'
import { render, storybookTitle } from './render.mjs'
import { ComponentDocsError } from './segments.mjs'
import {
  readCoverage,
  readExamples,
  readFixtures,
  repoRoot,
} from './sources.mjs'

export const reactOutputDir = join(
  repoRoot,
  'packages/react/agent-guidance/pathable-react/references/components',
)
/** The React entry point, beside references/. Generated, not committed. */
export const reactEntryPointOutput = join(
  repoRoot,
  'packages/react/agent-guidance/pathable-react',
  entryPointOutput,
)
const stylesManifest = join(repoRoot, 'packages/styles/package.json')
const stylesVersion = () =>
  JSON.parse(readFileSync(stylesManifest, 'utf8')).version
export const reactManifest = join(repoRoot, 'packages/react/package.json')
export const storybookOutputDir = join(repoRoot, 'apps/storybook/generated')

/**
 * Whether a page is for the Storybook only. A settings page documents how the
 * build configures USWDS, which is not consumer API, so the styles package and
 * the React guidance do not ship it.
 */
export const storybookOnly = (page) => page.data?.kind === 'settings'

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

/** How a problem with the entry point source is named in an error. */
const ENTRY_POINT_PROBLEM = (problem) => `components/entry-point.md: ${problem}`

/**
 * The sources one page renders from, for every target. `getManifest` returns
 * the CSS module manifest; it is called only for a `kind: static` page, so a
 * run over other pages needs no styles build.
 */
export async function pageSources(page, coverage, getManifest) {
  const covered = coverage.has(page.slug)
  const fixtures = readFixtures(page.slug)
  return {
    fixtures,
    cssFiles:
      getManifest && page.data?.kind === 'static'
        ? cssFilesFor(fixtures, getManifest())
        : undefined,
    examples: covered ? readExamples(page.slug) : undefined,
    covered: new Set(coverage.keys()),
    guarantees: covered ? readReactSource('guarantees.md') : undefined,
    stylesPage: covered ? readReactSource('styles-page.md') : undefined,
  }
}

/**
 * Renders every page for one target into a Map of file name to contents.
 * Problems from every page are collected, each prefixed with its page, and
 * thrown together.
 */
export async function renderTarget(
  target,
  { pages, coverage, loadManifest = readManifest, entryPoint } = {},
) {
  // The entry point source is read from the source pages directory with the
  // pages; a caller that passes its own pages passes `entryPoint` too, or has
  // none.
  entryPoint ??= pages ? undefined : readEntryPoint()
  pages ??= readPages()
  // The styles pages use only the fixtures, so the styles build reads nothing
  // from the React package.
  coverage ??= target === 'styles' ? new Map() : await readCoverage()
  const files = new Map()
  const problems = []
  // Only the styles target reads the manifest, once, and only for a static
  // page; the other targets and pages run without a styles build.
  let manifest
  const getManifest =
    target === 'styles' ? () => (manifest ??= loadManifest()) : undefined
  // The Storybook docs route of each page that has a Storybook page, for the
  // links between pages (a Markdown link to `other.md` does not route there).
  const titles =
    target === 'storybook'
      ? new Map(
          pages
            .filter(
              (page) => storybookOnly(page) || readFixtures(page.slug).size > 0,
            )
            .map((page) => [page.slug, storybookTitle(page)]),
        )
      : undefined

  for (const page of pages) {
    if (target !== 'storybook' && storybookOnly(page)) continue
    try {
      const sources = await pageSources(page, coverage, getManifest)
      if (target === 'styles') {
        files.set(page.file, render(page, 'styles', sources))
      } else if (target === 'react') {
        if (sources.examples) {
          files.set(`${page.slug}.md`, render(page, 'react', sources))
        } else {
          const missing = checkOfficialFolder(page.slug, page, [])
          if (missing.length > 0) throw new ComponentDocsError(missing)
        }
      } else if (target === 'storybook') {
        if (sources.fixtures.size > 0 || storybookOnly(page)) {
          const { mdx, stories } = render(page, 'storybook', {
            ...sources,
            titles,
          })
          files.set(`${page.slug}.mdx`, mdx)
          if (stories !== undefined)
            files.set(`${page.slug}.stories.ts`, stories)
        }
      }
    } catch (error) {
      if (!(error instanceof ComponentDocsError)) throw error
      problems.push(
        ...error.problems.map(
          (problem) => `components/${page.file}: ${problem}`,
        ),
      )
    }
  }

  if (target === 'styles' && entryPoint !== undefined) {
    try {
      files.set(
        entryPointOutput,
        renderEntryPoint(entryPoint, 'styles', { version: stylesVersion() }),
      )
    } catch (error) {
      if (!(error instanceof ComponentDocsError)) throw error
      problems.push(...error.problems.map(ENTRY_POINT_PROBLEM))
    }
  }

  if (problems.length > 0) throw new ComponentDocsError(problems)
  return files
}

/**
 * Renders the React entry point from the shared source, the peer ranges of
 * the React package and the covered pages (export name from each page's
 * front matter).
 */
export function renderReactEntryPoint({
  pages,
  coverage,
  entryPoint,
  manifest = JSON.parse(readFileSync(reactManifest, 'utf8')),
}) {
  const componentPages = pages
    .filter((page) => coverage.has(page.slug) && !storybookOnly(page))
    .flatMap((page) => [
      {
        slug: page.slug,
        name: page.data.name,
        export: page.data.react?.export ?? page.data.name,
      },
      ...(page.data.react?.['additional-exports'] ?? []).map((extra) => ({
        slug: page.slug,
        name: page.data.name,
        export: extra.export,
      })),
    ])
  try {
    return renderEntryPoint(entryPoint, 'react', {
      peerDependencies: manifest.peerDependencies ?? {},
      componentPages,
    })
  } catch (error) {
    if (!(error instanceof ComponentDocsError)) throw error
    throw new ComponentDocsError(error.problems.map(ENTRY_POINT_PROBLEM))
  }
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
