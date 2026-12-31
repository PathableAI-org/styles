/**
 * Reads the three sources a component page is built from: the source page in
 * components/, the HTML fixtures in fixtures/<slug>/ and, for components the
 * React package covers, the React examples in fixtures/<slug>/<state>.jsx.
 */

import { readFixtures } from '@pathableai/fixtures'

/** The reader's record for one folder, or undefined when there is none. */
function folderRecord(slug: string, dir: string | undefined) {
  return readFixtures(dir).find(({ folder }) => folder === slug)
}

/**
 * The fixtures of one component folder: state name to `{ description, html }`,
 * the markup after the description comment verbatim. `dir` is the fixtures
 * folder (default: the reader's own).
 */
export function fixturesOf(
  slug: string,
  dir?: string,
): Map<string, { description: string | undefined; html: string }> {
  const record = folderRecord(slug, dir)
  return new Map(
    [...(record?.fixtures ?? [])].map(([state, { description, html }]) => [
      state,
      { description, html },
    ]),
  )
}

/**
 * The React examples of one component folder: state name to the source of
 * `fixtures/<slug>/<state>.jsx`, verbatim.
 */
export function examplesOf(slug: string, dir?: string): Map<string, string> {
  const record = folderRecord(slug, dir)
  return new Map(
    [...(record?.examples ?? [])].map(([state, { source }]) => [state, source]),
  )
}

/**
 * The React package's coverage: every fixture folder (page slug) that holds at
 * least one `.jsx` React example, as a Map of slug to {}.
 */
export function coverageOf(dir?: string): Map<string, Record<string, never>> {
  return new Map(
    readFixtures(dir)
      .filter(({ examples }) => examples.size > 0)
      .map(({ folder }) => [folder, {}] as const),
  )
}
