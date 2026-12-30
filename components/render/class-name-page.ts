/**
 * The generated `className` page of the React guidance: the authored prose in
 * components/react/class-name.md plus an index of every `pathable-*` class the
 * styles pages document, with the React components whose rendered examples or
 * declared client-only fixtures contain it and the styles page that documents
 * it.
 */

import type { Page } from '../front-matter.ts'
import {
  clientOnlyStates,
  isReactOnly,
  isStaticPublic,
} from '../implementations.ts'
import { arrayOf, optionalMember } from './narrow.ts'
import { ComponentDocsError } from './segments.ts'

export const CLASS_NAME_PAGE = 'class-name.md'
export const CLASS_INDEX_PLACEHOLDER = '<!-- class-index -->'

export const UTILITY_INDEX_PLACEHOLDER = '<!-- utility-index -->'

const CLASS_TOKEN = /pathable-[a-z0-9_-]+/gu

/**
 * The `pathable-*` class names in a text, trailing `-` or `_` trimmed. A match
 * that is part of a custom property (`--pathable-…`), a longer word or a path
 * (`a/pathable-b`, `pathable-b/c`, `pathable-b.md`) is not a class.
 */
export function pathableClasses(text: string): Set<string> {
  const found = new Set<string>()
  for (const match of text.matchAll(CLASS_TOKEN)) {
    const [token] = match
    const before = text[match.index - 1] ?? ''
    const after = text.slice(match.index + token.length)
    if (/[-\w/]/u.test(before) || /^(\/|\.\w)/u.test(after)) continue
    const name = token.replace(/[-_]+$/u, '')
    if (name.startsWith('pathable-')) found.add(name)
  }
  return found
}

/** The `pathable-*` classes in the `class` attributes of rendered markup. */
export function renderedClasses(html: string): Set<string> {
  const found = new Set<string>()
  for (const [, value = ''] of html.matchAll(/\sclass="([^"]*)"/gu)) {
    for (const name of value.split(/\s+/u)) {
      if (/^pathable-[a-z0-9_-]+$/u.test(name)) found.add(name)
    }
  }
  return found
}

/**
 * The `pathable-*` classes an example's own JSX source applies through
 * `className` string literals: application markup, not component output.
 */
export function authoredClasses(source = ''): Set<string> {
  const found = new Set<string>()
  for (const [, , value = ''] of source.matchAll(
    /className=(["'])([^"']*)\1/gu,
  )) {
    for (const name of value.split(/\s+/u)) {
      if (/^pathable-[a-z0-9_-]+$/u.test(name)) found.add(name)
    }
  }
  return found
}

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

/** Groups rendered examples (`where` is `<folder>/<file>`) by folder. */
export function groupByFolder<E extends { readonly where: string }>(
  examples: Iterable<E>,
): Map<string, Array<E>> {
  const grouped = new Map<string, Array<E>>()
  for (const example of examples) {
    const folder = example.where.split('/')[0] ?? ''
    const group = grouped.get(folder)
    if (group) group.push(example)
    else grouped.set(folder, [example])
  }
  return grouped
}

/** The rendered markup of one example, `where` being `<folder>/<file>`. */
export interface RenderedExample {
  readonly where: string
  readonly html: string
  /** The example's JSX. */
  readonly source?: string | undefined
}

/**
 * The page's Markdown.
 * - `prose`: components/react/class-name.md, with the placeholder line;
 * - `stylesPages`: Map of file name to the rendered styles page text;
 * - `pages`: the source pages ({ file, slug, data });
 * - `rendered`: Map of folder (page slug) to the rendered markup of each of its
 *   examples, as [{ where, html, source? }], `source` being the example's JSX;
 * - `fixtures`: Map of page slug to its Map of fixture state to `{ html }`.
 *   The documented classes of a rendered folder's `react.client-only` states,
 *   which no example renders, are credited like an example's.
 * Utility patterns come from each `kind: utility` page's `classes`, listed in
 * a second table at `<!-- utility-index -->`.
 * Throws ComponentDocsError for a missing placeholder, a rendered class no
 * styles page documents or a rendering folder with no React export.
 */
export function renderClassNamePage({
  prose,
  stylesPages,
  pages,
  rendered,
  fixtures = new Map(),
}: {
  prose: string
  stylesPages: ReadonlyMap<string, string>
  pages: ReadonlyArray<Pick<Page, 'file' | 'slug' | 'data'>>
  rendered: ReadonlyMap<string, ReadonlyArray<RenderedExample>>
  fixtures?: ReadonlyMap<string, ReadonlyMap<string, { readonly html: string }>>
}): string {
  const problems: Array<string> = []
  for (const placeholder of [
    CLASS_INDEX_PLACEHOLDER,
    UTILITY_INDEX_PLACEHOLDER,
  ]) {
    if (prose.split(placeholder).length !== 2) {
      problems.push(
        `components/react/${CLASS_NAME_PAGE}: expected exactly one \`${placeholder}\` line`,
      )
    }
  }

  const files = [...stylesPages.keys()].sort(byText)
  const documentedIn = new Map<string, Array<string>>()
  for (const file of files) {
    for (const name of pathableClasses(stylesPages.get(file) ?? '')) {
      const documented = documentedIn.get(name)
      if (documented) documented.push(file)
      else documentedIn.set(name, [file])
    }
  }

  const statics = pages
    .filter(
      (page) => isStaticPublic(page, 'styles') && page.data['styles-class'],
    )
    .sort((a, b) => byText(a.file, b.file))
  const ownerOf = (name: string) =>
    statics.find((page) => {
      const block = page.data['styles-class']
      return (
        stylesPages.has(page.file) &&
        (name === block ||
          name.startsWith(`${block}__`) ||
          name.startsWith(`${block}--`))
      )
    })?.file

  // A React-only page has no styles page: the index credits none of its classes.
  const reactOnlyFolders = new Set(
    pages.filter(isReactOnly).map((page) => page.slug),
  )
  const renderedBy = new Map<string, Map<unknown, string>>()
  const credit = (name: string, exportName: unknown, folder: string) => {
    const credited = renderedBy.get(name) ?? new Map<unknown, string>()
    renderedBy.set(name, credited.set(exportName, folder))
  }
  const additionalExports = (declared: unknown): ReadonlyArray<unknown> => {
    const extras = optionalMember(declared, 'additional-exports')
    return Array.isArray(extras) ? extras : []
  }
  const classesOf = (extra: unknown): ReadonlyArray<unknown> => {
    const classes = optionalMember(extra, 'classes')
    return Array.isArray(classes) ? classes : []
  }
  for (const [folder, examples] of rendered) {
    if (reactOnlyFolders.has(folder)) continue
    const page = pages.find((candidate) => candidate.slug === folder)
    const declared = page?.data['react']
    const exportName = optionalMember(declared, 'export')
    const extraOf = (name: string) =>
      optionalMember(
        additionalExports(declared).find((extra) =>
          classesOf(extra).includes(name),
        ),
        'export',
      )
    for (const { where, html, source } of examples) {
      const authored = authoredClasses(source)
      for (const name of renderedClasses(html)) {
        if (!documentedIn.has(name)) {
          problems.push(
            `${where} renders \`${name}\`, which no styles page documents`,
          )
          continue
        }
        if (authored.has(name)) continue
        if (!exportName) {
          problems.push(
            `${where}: components/${folder}.md declares no react.export`,
          )
          continue
        }
        credit(name, extraOf(name) ?? exportName, folder)
      }
    }
    // A client-only state has no example: its fixture shows what hydration
    // adds. A class the page's examples apply through `className` is the
    // application's there too, so it is not credited from the fixture.
    if (!exportName) continue
    const authoredInFolder = new Set(
      examples.flatMap(({ source }) => [...authoredClasses(source)]),
    )
    for (const state of clientOnlyStates(page)) {
      const html = fixtures.get(folder)?.get(state)?.html ?? ''
      for (const name of renderedClasses(html)) {
        if (documentedIn.has(name) && !authoredInFolder.has(name)) {
          credit(name, extraOf(name) ?? exportName, folder)
        }
      }
    }
  }
  for (const [folder, examples] of rendered) {
    if (reactOnlyFolders.has(folder)) continue
    const declared = pages.find((page) => page.slug === folder)?.data['react']
    const seen = new Set(
      examples.flatMap(({ html }) => [...renderedClasses(html)]),
    )
    additionalExports(declared).forEach((extra, index) => {
      for (const name of classesOf(extra)) {
        if (typeof name !== 'string' || !seen.has(name)) {
          problems.push(
            `${folder}: react.additional-exports[${index}].classes lists \`${name}\`, which no example renders`,
          )
        }
      }
    })
  }
  if (problems.length > 0) throw new ComponentDocsError(problems)

  const rows = [...documentedIn.keys()].sort(byText).map((name) => {
    const credited = renderedBy.get(name)
    const components = credited
      ? [...credited]
          .sort(([a], [b]) => byText(String(a), String(b)))
          .map(
            ([exportName, folder]) =>
              `[\`${exportName}\`](components/${folder}.md)`,
          )
          .join(', ')
      : 'The application applies it through `className`'
    const owner = ownerOf(name)
    const owners = owner ? [owner] : (documentedIn.get(name) ?? [])
    const links = owners
      .map((file) => `\`@pathableai/styles/components/${file}\``)
      .join(', ')
    return `| \`${name}\` | ${components} | ${links} |`
  })
  const table = [
    '| Class | Rendered by | Styles page |',
    '| --- | --- | --- |',
    ...rows,
  ].join('\n')
  const utilityRows = pages
    .filter((page) => page.data['kind'] === 'utility')
    .flatMap((page) =>
      arrayOf(page.data['classes'] ?? []).map((pattern) => ({
        pattern: String(pattern),
        file: page.file,
      })),
    )
    .sort((a, b) => byText(a.pattern, b.pattern) || byText(a.file, b.file))
    .map(
      ({ pattern, file }) =>
        `| \`${pattern}\` | \`@pathableai/styles/components/${file}\` |`,
    )
  const utilityTable = [
    '| Class pattern | Styles page |',
    '| --- | --- |',
    ...utilityRows,
  ].join('\n')
  return prose
    .replace(CLASS_INDEX_PLACEHOLDER, () => table)
    .replace(UTILITY_INDEX_PLACEHOLDER, () => utilityTable)
}
