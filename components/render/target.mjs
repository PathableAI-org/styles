/**
 * renderTarget: the whole file map of one output target, from plain data.
 * Pure: it reads no file, environment variable or process state, and it
 * imports no other workspace. The caller gathers the inputs (README.md,
 * "Rendering from code") and writes the files.
 */

import {
  renderIndex,
  ENTRY_POINT_OUTPUT,
  INDEX_FILE,
} from './catalog-index.mjs'
import { CLASS_NAME_PAGE, renderClassNamePage } from './class-name-page.mjs'
import { isReactOnly } from '../implementations.mjs'
import { renderComponentIndex, renderEntryPoint } from './entry-point.mjs'
import { internalOnly, render, storybookOnly, storybookTitle } from './page.mjs'
import { ComponentDocsError } from './segments.mjs'

/** How a problem with the entry point source is named in an error. */
const ENTRY_POINT_PROBLEM = (problem) => `components/entry-point.md: ${problem}`

const NO_SOURCES = { fixtures: new Map() }

/** The text of a React guidance source; throws, naming the file, when missing. */
function reactSource(reactSources, file) {
  const text = reactSources?.[file]
  if (text === undefined) {
    throw new Error(`components/react/${file}: React guidance source not found`)
  }
  return text
}

/** Runs `step`; a ComponentDocsError's problems are added to `problems`. */
function collect(problems, prefix, step) {
  try {
    step()
  } catch (error) {
    if (!(error instanceof ComponentDocsError)) throw error
    problems.push(...error.problems.map(prefix))
  }
}

/**
 * Renders every page for the target. `files` takes each page's output, keyed
 * by `fileOf`; `problems` takes each page's problems prefixed with its file.
 */
function renderPages(target, inputs, files, problems) {
  const { sources = new Map(), covered = new Set() } = inputs
  // A page whose implementations are all internal is nobody's documentation.
  const pages = inputs.pages.filter((page) => !internalOnly(page))
  const coverage = target === 'styles' ? new Set() : new Set(covered)
  const sourcesOf = (page) => sources.get(page.slug) ?? NO_SOURCES
  const titles =
    target === 'storybook'
      ? new Map(
          pages
            .filter(
              (page) =>
                storybookOnly(page) || sourcesOf(page).fixtures.size > 0,
            )
            .map((page) => [page.slug, storybookTitle(page)]),
        )
      : undefined

  for (const page of pages) {
    if (target !== 'storybook' && storybookOnly(page)) continue
    // A React-only page has no styles page: its styles implementation is internal.
    if (target === 'styles' && isReactOnly(page)) continue
    collect(
      problems,
      (problem) => `components/${page.file}: ${problem}`,
      () => {
        const gathered = sourcesOf(page)
        const isCovered = coverage.has(page.slug)
        const pageSources = {
          ...gathered,
          cssFiles: target === 'react' ? undefined : gathered.cssFiles,
          examples: isCovered ? gathered.examples : undefined,
          covered: coverage,
          guarantees: isCovered
            ? reactSource(inputs.reactSources, 'guarantees.md')
            : undefined,
          stylesPage: isCovered
            ? reactSource(inputs.reactSources, 'styles-page.md')
            : undefined,
          storybookBlocks: inputs.storybookBlocks,
        }
        if (target === 'styles') {
          files.set(page.file, render(page, 'styles', pageSources))
        } else if (target === 'react') {
          if (pageSources.examples) {
            files.set(`${page.slug}.md`, render(page, 'react', pageSources))
          } else if (gathered.problems?.length > 0) {
            throw new ComponentDocsError(gathered.problems)
          }
        } else if (target === 'storybook') {
          if (pageSources.fixtures.size > 0 || storybookOnly(page)) {
            const { mdx, stories } = render(page, 'storybook', {
              ...pageSources,
              titles,
            })
            files.set(`${page.slug}.mdx`, mdx)
            if (stories !== undefined) {
              // A React-only page's stories mount JSX live, so they are TSX.
              files.set(
                `${page.slug}.stories.${isReactOnly(page) ? 'tsx' : 'ts'}`,
                stories,
              )
            }
          }
        }
      },
    )
  }
}

/** The React component index's pages: each covered page's export names. */
function componentIndexPages({ pages, covered }) {
  const coverage = new Set(covered)
  return pages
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
}

/**
 * Renders one target and returns its whole file map: file path relative to
 * the target's output folder to contents. Throws one ComponentDocsError: the
 * problems of every page (and, for styles, of the entry point) are thrown
 * together; for the react target the className page's problems, then the entry
 * point's, are thrown only when the pages had none, as before the move. Each
 * page's problem is prefixed `components/<file>: `, the entry point's
 * `components/entry-point.md: `.
 *
 * `inputs` is plain data:
 * - `target`: 'styles', 'react' or 'storybook';
 * - `pages`: the page records;
 * - `sources`: Map of page slug to `{ fixtures, examples, cssFiles, problems }`
 *   (fixtures: state to `{ description, html }`; examples: state to JSX text,
 *   set for a covered page; cssFiles: the CSS module files a static page's
 *   fixtures need; problems: what the gathering rules found, the React
 *   coverage rule for a covered page, the official-folder rule for another);
 * - `covered`: the slugs the React package covers;
 * - `reactSources`: the React guidance sources, `{ file: text }`;
 * - `storybookBlocks`: the Storybook docs blocks module the pages import;
 * - `entryPoint`: the entry point source's text. With it, the styles target
 *   adds SKILL.md and index.md and the react target adds SKILL.md, as
 *   `../../SKILL.md`, and the component index, as `../component-index.md`;
 *   without it none of these is rendered;
 * - `versions`: `{ styles }`, the styles version of the styles entry point;
 * - `peerDependencies`: the React package's peer ranges, for its entry point;
 * - `renderedExamples`: for the react target, adds `../class-name.md`:
 *   `{ rendered }` (Map of folder to `[{ where, html, source }]`) or
 *   `{ problems }` for what the caller could not render. The react target
 *   needs each static page's `cssFiles` then. The page also credits the
 *   classes of each covered page's client-only fixtures, read from `sources`.
 */
export function renderTarget(target, inputs) {
  if (target === 'storybook' && typeof inputs.storybookBlocks !== 'string') {
    throw new Error(
      'renderTarget("storybook") needs `storybookBlocks`, the module specifier of the Storybook docs blocks',
    )
  }
  const files = new Map()
  const problems = []

  renderPages(target, inputs, files, problems)

  if (target === 'styles' && inputs.entryPoint !== undefined) {
    collect(problems, ENTRY_POINT_PROBLEM, () => {
      files.set(
        ENTRY_POINT_OUTPUT,
        renderEntryPoint(inputs.entryPoint, 'styles', {
          version: inputs.versions?.styles,
        }),
      )
    })
    if (problems.length === 0) {
      files.set(INDEX_FILE, renderIndex(inputs.pages))
    }
  }
  if (problems.length > 0) throw new ComponentDocsError(problems)

  if (target === 'react') {
    if (inputs.renderedExamples !== undefined) {
      files.set('../class-name.md', renderReactClassNamePage(inputs))
    }
    if (inputs.entryPoint !== undefined) {
      const entry = []
      collect(entry, ENTRY_POINT_PROBLEM, () => {
        files.set(
          '../../SKILL.md',
          renderEntryPoint(inputs.entryPoint, 'react', {
            peerDependencies: inputs.peerDependencies ?? {},
          }),
        )
        files.set(
          '../component-index.md',
          renderComponentIndex(componentIndexPages(inputs)),
        )
      })
      if (entry.length > 0) throw new ComponentDocsError(entry)
    }
  }
  return files
}

/**
 * The React `className` page: the styles pages rendered in memory (without
 * the entry point), then the class index over them.
 */
function renderReactClassNamePage(inputs) {
  const { problems, rendered } = inputs.renderedExamples
  const styles = new Map()
  const stylesProblems = []
  renderPages('styles', inputs, styles, stylesProblems)
  if (stylesProblems.length > 0) throw new ComponentDocsError(stylesProblems)
  if (problems?.length > 0) throw new ComponentDocsError(problems)
  return renderClassNamePage({
    prose: reactSource(inputs.reactSources, CLASS_NAME_PAGE),
    stylesPages: styles,
    pages: inputs.pages,
    rendered,
    fixtures: new Map(
      [...(inputs.sources ?? [])].map(([slug, { fixtures }]) => [
        slug,
        fixtures,
      ]),
    ),
  })
}
