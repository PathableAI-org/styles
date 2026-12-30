/**
 * renderTarget: the whole file map of one output target, from plain data.
 * Pure: it reads no file, environment variable or process state, and it
 * imports no other workspace. The caller gathers the inputs (README.md,
 * "Rendering from code") and writes the files.
 */

import { renderIndex, ENTRY_POINT_OUTPUT, INDEX_FILE } from './catalog-index.ts'
import {
  CLASS_NAME_PAGE,
  type RenderedExample,
  renderClassNamePage,
} from './class-name-page.ts'
import type { Page } from '../front-matter.ts'
import { isReactOnly } from '../implementations.ts'
import { renderComponentIndex, renderEntryPoint } from './entry-point.ts'
import { arrayOf, optionalMember } from './narrow.ts'
import {
  internalOnly,
  type PageSources,
  render,
  storybookOnly,
  storybookTitle,
  type Target,
} from './page.ts'
import { ComponentDocsError } from './segments.ts'

/** How a problem with the entry point source is named in an error. */
const ENTRY_POINT_PROBLEM = (problem: string) =>
  `components/entry-point.md: ${problem}`

const NO_SOURCES: PageSources = { fixtures: new Map() }

/** What `renderTarget` takes of a page: a page record, whose body it does not read. */
type TargetPage = Pick<Page, 'file' | 'slug' | 'markdown' | 'data'>

/** The inputs of `renderTarget`, as its comment describes them. */
export interface TargetInputs {
  readonly pages: ReadonlyArray<TargetPage>
  readonly sources?: ReadonlyMap<string, PageSources> | undefined
  readonly covered?: Iterable<string> | undefined
  readonly reactSources?: Readonly<Record<string, string>> | undefined
  readonly storybookBlocks?: string | undefined
  readonly entryPoint?: string | undefined
  readonly versions?: { readonly styles?: string | undefined } | undefined
  readonly peerDependencies?: Readonly<Record<string, string>> | undefined
  readonly renderedExamples?:
    | {
        readonly rendered?:
          ReadonlyMap<string, ReadonlyArray<RenderedExample>> | undefined
        readonly problems?: Array<string> | undefined
      }
    | undefined
}

/** The text of a React guidance source; throws, naming the file, when missing. */
function reactSource(reactSources: TargetInputs['reactSources'], file: string) {
  const text = reactSources?.[file]
  if (text === undefined) {
    throw new Error(`components/react/${file}: React guidance source not found`)
  }
  return text
}

/** Runs `step`; a ComponentDocsError's problems are added to `problems`. */
function collect(
  problems: Array<string>,
  prefix: (problem: string) => string,
  step: () => void,
) {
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
function renderPages(
  target: Target,
  inputs: TargetInputs,
  files: Map<string, string>,
  problems: Array<string>,
) {
  const {
    sources = new Map<string, PageSources>(),
    covered = new Set<string>(),
  } = inputs
  // A page whose implementations are all internal is nobody's documentation.
  const pages = inputs.pages.filter((page) => !internalOnly(page))
  const coverage = new Set(target === 'styles' ? [] : covered)
  const sourcesOf = (page: TargetPage) => sources.get(page.slug) ?? NO_SOURCES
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
          } else if (gathered.problems && gathered.problems.length > 0) {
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
function componentIndexPages({ pages, covered }: TargetInputs) {
  const coverage = new Set(covered)
  return pages
    .filter((page) => coverage.has(page.slug) && !storybookOnly(page))
    .flatMap((page) => {
      const name = String(page.data['name'])
      const declared = page.data['react']
      return [
        {
          slug: page.slug,
          name,
          export: String(optionalMember(declared, 'export') ?? name),
        },
        ...arrayOf(optionalMember(declared, 'additional-exports') ?? []).map(
          (extra) => ({
            slug: page.slug,
            name,
            export: String(optionalMember(extra, 'export')),
          }),
        ),
      ]
    })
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
export function renderTarget(
  target: Target,
  inputs: TargetInputs,
): Map<string, string> {
  if (target === 'storybook' && typeof inputs.storybookBlocks !== 'string') {
    throw new Error(
      'renderTarget("storybook") needs `storybookBlocks`, the module specifier of the Storybook docs blocks',
    )
  }
  const files = new Map<string, string>()
  const problems: Array<string> = []

  renderPages(target, inputs, files, problems)

  const { entryPoint } = inputs
  if (target === 'styles' && entryPoint !== undefined) {
    collect(problems, ENTRY_POINT_PROBLEM, () => {
      files.set(
        ENTRY_POINT_OUTPUT,
        renderEntryPoint(entryPoint, 'styles', {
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
    if (entryPoint !== undefined) {
      const entry: Array<string> = []
      collect(entry, ENTRY_POINT_PROBLEM, () => {
        files.set(
          '../../SKILL.md',
          renderEntryPoint(entryPoint, 'react', {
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
function renderReactClassNamePage(inputs: TargetInputs) {
  const {
    problems,
    rendered = new Map<string, ReadonlyArray<RenderedExample>>(),
  } = inputs.renderedExamples ?? {}
  const styles = new Map<string, string>()
  const stylesProblems: Array<string> = []
  renderPages('styles', inputs, styles, stylesProblems)
  if (stylesProblems.length > 0) throw new ComponentDocsError(stylesProblems)
  if (problems && problems.length > 0) throw new ComponentDocsError(problems)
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
