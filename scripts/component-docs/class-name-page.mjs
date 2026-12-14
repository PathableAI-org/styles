/**
 * Gathers what the React `className` page renders from: the React examples of
 * every covered folder, rendered through the fixtures harness, with each
 * example's JSX source. The page itself is rendered by renderTarget of
 * @pathableai/component-pages.
 */

import { groupByFolder } from '@pathableai/component-pages'
import { readFixtures } from '@pathableai/fixtures'

const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

/**
 * The `renderedExamples` input of the react target: `{ rendered }`, a Map of
 * folder (page slug) to `[{ where, html, source }]`, or `{ problems }` when an
 * example does not compile or render or the React package is not built. It
 * renders exactly the examples it read from `dir` (default: the reader's own
 * fixtures folder), whatever a harness command's `--fixtures` names, and throws when a rendered
 * example has no source among them.
 */
export async function buildRenderedExamples(coverage, dir) {
  // Loaded here: the harness needs the fixtures package's dependencies.
  const { renderReactExamples } =
    await import('@pathableai/harness/react-parity')
  const folders = [...coverage.keys()].sort(byText)
  const records = readFixtures(dir, { folders })
  const result = await renderReactExamples(folders, { records })
  if (result.errors.length > 0) return { problems: result.errors }
  const rendered = groupByFolder(result.rendered)
  const empty = folders.filter((folder) => !rendered.has(folder))
  if (empty.length > 0) {
    return {
      problems: empty.map((folder) => `${folder}: no React example rendered`),
    }
  }
  const read = new Map(records.map((record) => [record.folder, record]))
  for (const [folder, examples] of rendered) {
    for (const example of examples) {
      const state = example.where
        .slice(folder.length + 1)
        .replace(/\.jsx$/u, '')
      const source = read.get(folder)?.examples.get(state)?.source
      if (source === undefined) {
        throw new Error(`${example.where}: a rendered example has no source`)
      }
      example.source = source
    }
  }
  return { rendered }
}
