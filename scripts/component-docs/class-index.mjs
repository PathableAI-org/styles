/**
 * The generated `className` page of the React guidance: the authored prose in
 * components/react/class-name.md plus an index of every `pathable-*` class the
 * styles pages document, with the React components whose rendered examples
 * contain it and the styles page that documents it.
 */

import { join } from 'node:path'

import { entryPointOutput } from '../../packages/styles/scripts/component-pages.mjs'
import { ComponentDocsError } from './segments.mjs'
import { fixturesDir } from './sources.mjs'
import { readFileSync } from 'node:fs'

export const CLASS_NAME_PAGE = 'class-name.md'
export const CLASS_INDEX_PLACEHOLDER = '<!-- class-index -->'

const CLASS_TOKEN = /pathable-[a-z0-9_-]+/gu

/** The `pathable-*` class names in a text, trailing `-` or `_` trimmed. */
export function pathableClasses(text) {
  const found = new Set()
  for (const [token] of text.matchAll(CLASS_TOKEN)) {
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

const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

/**
 * The page's Markdown.
 * - `prose`: components/react/class-name.md, with the placeholder line;
 * - `stylesPages`: Map of file name to the rendered styles page text;
 * - `pages`: the source pages ({ file, slug, data });
 * - `rendered`: Map of folder (page slug) to the rendered markup of each of its
 *   examples, as [{ where, html }].
 * Throws ComponentDocsError for a missing placeholder, a rendered class no
 * styles page documents or a rendering folder with no React export.
 */
export function renderClassNamePage({ prose, stylesPages, pages, rendered }) {
  const problems = []
  if (prose.split(CLASS_INDEX_PLACEHOLDER).length !== 2) {
    problems.push(
      `components/react/${CLASS_NAME_PAGE}: expected exactly one \`${CLASS_INDEX_PLACEHOLDER}\` line`,
    )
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
    const exportName = pages.find((page) => page.slug === folder)?.data?.react
      ?.export
    for (const { where, html } of examples) {
      for (const name of renderedClasses(html)) {
        if (!documentedIn.has(name)) {
          problems.push(
            `${where} renders \`${name}\`, which no styles page documents`,
          )
          continue
        }
        if (!exportName) {
          problems.push(
            `${where}: components/${folder}.md declares no react.export`,
          )
          continue
        }
        if (!renderedBy.has(name)) renderedBy.set(name, new Map())
        renderedBy.get(name).set(exportName, folder)
      }
    }
  }
  if (problems.length > 0) throw new ComponentDocsError(problems)

  const rows = [...documentedIn.keys()].sort(byText).map((name) => {
    const components = renderedBy.has(name)
      ? [...renderedBy.get(name)]
          .sort(([a], [b]) => byText(a, b))
          .map(
            ([exportName, folder]) =>
              `[${exportName}](components/${folder}.md)`,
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
  return prose.replace(CLASS_INDEX_PLACEHOLDER, table)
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
  const { reactSourcesDir, renderTarget } = await import('./write.mjs')
  const styles = await renderTarget('styles', { pages })
  styles.delete(entryPointOutput)
  const folders = [...coverage.keys()].sort(byText)
  const result = await renderReactExamples(folders, { root: fixturesDir })
  if (result.errors.length > 0) throw new ComponentDocsError(result.errors)
  const rendered = new Map()
  for (const example of result.rendered) {
    const folder = example.where.split('/')[0]
    if (!rendered.has(folder)) rendered.set(folder, [])
    rendered.get(folder).push(example)
  }
  return renderClassNamePage({
    prose: readFileSync(join(reactSourcesDir, CLASS_NAME_PAGE), 'utf8'),
    stylesPages: styles,
    pages,
    rendered,
  })
}
