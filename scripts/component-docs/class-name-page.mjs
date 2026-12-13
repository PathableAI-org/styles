/**
 * Gathers what the React `className` page renders from: the React examples of
 * every covered folder, rendered through the fixtures harness, with each
 * example's JSX source. The page itself is rendered by renderTarget of
 * @pathableai/component-pages.
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { groupByFolder } from '@pathableai/component-pages'

import { fixturesDir } from './sources.mjs'

const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

/**
 * The `renderedExamples` input of the react target: `{ rendered }`, a Map of
 * folder (page slug) to `[{ where, html, source }]`, or `{ problems }` when an
 * example does not compile or render or the React package is not built.
 */
export async function buildRenderedExamples(coverage) {
  // Loaded here: the harness needs the fixtures package's dependencies.
  const { renderReactExamples } =
    await import('@pathableai/fixtures/harness/react-parity')
  const folders = [...coverage.keys()].sort(byText)
  const result = await renderReactExamples(folders, { root: fixturesDir })
  if (result.errors.length > 0) return { problems: result.errors }
  const rendered = groupByFolder(result.rendered)
  const empty = folders.filter((folder) => !rendered.has(folder))
  if (empty.length > 0) {
    return {
      problems: empty.map((folder) => `${folder}: no React example rendered`),
    }
  }
  for (const examples of rendered.values()) {
    for (const example of examples) {
      example.source = readFileSync(join(fixturesDir, example.where), 'utf8')
    }
  }
  return { rendered }
}
