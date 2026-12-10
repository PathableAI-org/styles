/**
 * The generated `className` page of the React guidance: the authored prose in
 * components/react/class-name.md plus an index of every `pathable-*` class the
 * styles pages document, with the React components whose rendered examples
 * contain it and the styles page that documents it.
 */

import { join } from 'node:path'

import { readReactSources } from '@pathableai/component-pages'

import { entryPointOutput } from '../../packages/styles/scripts/component-index.mjs'
import { ComponentDocsError } from './segments.mjs'
import { fixturesDir } from './sources.mjs'
import { readFileSync } from 'node:fs'

export const CLASS_NAME_PAGE = 'class-name.md'
export const CLASS_INDEX_PLACEHOLDER = '<!-- class-index -->'

export const UTILITY_INDEX_PLACEHOLDER = '<!-- utility-index -->'

const CLASS_TOKEN = /pathable-[a-z0-9_-]+/gu

/**
 * The `pathable-*` class names in a text, trailing `-` or `_` trimmed. A match
 * that is part of a custom property (`--pathable-…`), a longer word or a path
 * (`a/pathable-b`, `pathable-b/c`, `pathable-b.md`) is not a class.
 */
export function pathableClasses(text) {
  const found = new Set()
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
export function renderedClasses(html) {
  const found = new Set()
  for (const [, value] of html.matchAll(/\sclass="([^"]*)"/gu)) {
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
export function authoredClasses(source = '') {
  const found = new Set()
  for (const [, , value] of source.matchAll(/className=(["'])([^"']*)\1/gu)) {
    for (const name of value.split(/\s+/u)) {
      if (/^pathable-[a-z0-9_-]+$/u.test(name)) found.add(name)
    }
  }
  return found
}

const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

/** Groups rendered examples (`where` is `<folder>/<file>`) by folder. */
export function groupByFolder(examples) {
  const grouped = new Map()
  for (const example of examples) {
    const folder = example.where.split('/')[0]
    if (!grouped.has(folder)) grouped.set(folder, [])
    grouped.get(folder).push(example)
  }
  return grouped
}

/**
 * The page's Markdown.
 * - `prose`: components/react/class-name.md, with the placeholder line;
 * - `stylesPages`: Map of file name to the rendered styles page text;
 * - `pages`: the source pages ({ file, slug, data });
 * - `rendered`: Map of folder (page slug) to the rendered markup of each of its
 *   examples, as [{ where, html, source? }], `source` being the example's JSX.
 * Utility patterns come from each `kind: utility` page's `classes`, listed in
 * a second table at `<!-- utility-index -->`.
 * Throws ComponentDocsError for a missing placeholder, a rendered class no
 * styles page documents or a rendering folder with no React export.
 */
export function renderClassNamePage({ prose, stylesPages, pages, rendered }) {
  const problems = []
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
  const documentedIn = new Map()
  for (const file of files) {
    for (const name of pathableClasses(stylesPages.get(file))) {
      if (!documentedIn.has(name)) documentedIn.set(name, [])
      documentedIn.get(name).push(file)
    }
  }

  const statics = pages
    .filter((page) => page.data?.kind === 'static' && page.data['styles-class'])
    .sort((a, b) => byText(a.file, b.file))
  const ownerOf = (name) =>
    statics.find((page) => {
      const block = page.data['styles-class']
      return (
        stylesPages.has(page.file) &&
        (name === block ||
          name.startsWith(`${block}__`) ||
          name.startsWith(`${block}--`))
      )
    })?.file

  const renderedBy = new Map()
  for (const [folder, examples] of rendered) {
    const declared = pages.find((page) => page.slug === folder)?.data?.react
    const exportName = declared?.export
    const extraOf = (name) =>
      (Array.isArray(declared?.['additional-exports'])
        ? declared['additional-exports']
        : []
      ).find(
        (extra) =>
          Array.isArray(extra?.classes) && extra.classes.includes(name),
      )?.export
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
        if (!renderedBy.has(name)) renderedBy.set(name, new Map())
        renderedBy.get(name).set(extraOf(name) ?? exportName, folder)
      }
    }
  }
  for (const [folder, examples] of rendered) {
    const extras = pages.find((page) => page.slug === folder)?.data?.react?.[
      'additional-exports'
    ]
    const seen = new Set(
      examples.flatMap(({ html }) => [...renderedClasses(html)]),
    )
    ;(Array.isArray(extras) ? extras : []).forEach((extra, index) => {
      for (const name of Array.isArray(extra?.classes) ? extra.classes : []) {
        if (!seen.has(name)) {
          problems.push(
            `${folder}: react.additional-exports[${index}].classes lists \`${name}\`, which no example renders`,
          )
        }
      }
    })
  }
  if (problems.length > 0) throw new ComponentDocsError(problems)

  const rows = [...documentedIn.keys()].sort(byText).map((name) => {
    const components = renderedBy.has(name)
      ? [...renderedBy.get(name)]
          .sort(([a], [b]) => byText(a, b))
          .map(
            ([exportName, folder]) =>
              `[\`${exportName}\`](components/${folder}.md)`,
          )
          .join(', ')
      : 'The application applies it through `className`'
    const owners = ownerOf(name) ? [ownerOf(name)] : documentedIn.get(name)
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
    .filter((page) => page.data?.kind === 'utility')
    .flatMap((page) =>
      (page.data.classes ?? []).map((pattern) => ({
        pattern,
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

/**
 * Builds the page from the repository: the rendered styles pages, the source
 * pages and the built React examples. Throws ComponentDocsError when an
 * example does not compile or render, or the React package is not built.
 */
export async function buildClassNamePage({ pages, coverage }) {
  // Loaded here: the harness needs the fixtures package's dependencies, which
  // the pure page builder and its tests do not.
  const { renderReactExamples } =
    await import('../../fixtures/harness/react-parity.mjs')
  const { renderTarget } = await import('./write.mjs')
  const styles = await renderTarget('styles', { pages })
  styles.delete(entryPointOutput)
  const folders = [...coverage.keys()].sort(byText)
  const result = await renderReactExamples(folders, { root: fixturesDir })
  if (result.errors.length > 0) throw new ComponentDocsError(result.errors)
  const rendered = groupByFolder(result.rendered)
  const empty = folders.filter((folder) => !rendered.has(folder))
  if (empty.length > 0) {
    throw new ComponentDocsError(
      empty.map((folder) => `${folder}: no React example rendered`),
    )
  }
  for (const examples of rendered.values()) {
    for (const example of examples) {
      example.source = readFileSync(join(fixturesDir, example.where), 'utf8')
    }
  }
  return renderClassNamePage({
    prose: readReactSources()[CLASS_NAME_PAGE],
    stylesPages: styles,
    pages,
    rendered,
  })
}
