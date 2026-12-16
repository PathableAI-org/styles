/**
 * The behaviour specification file rule: an interactive page has its
 * behaviour specification, `<slug>.feature`, in the folder beside it. Only the
 * file's existence is checked here; its content is not read. This is the one
 * page rule that reads the file system, so it is kept apart from the page-only
 * rules of page-rules.mjs.
 */

import { existsSync } from 'node:fs'
import { join } from 'node:path'

/** The extension of a behaviour specification file. */
export const BEHAVIOUR_EXTENSION = '.feature'

/**
 * The behaviour specification path of each interactive page among `pages`:
 * `<slug>.feature` in `dir`. The one place the rule is written.
 *
 * @returns {{ page: object, path: string }[]}
 */
export function behaviourSpecificationPaths(pages, dir) {
  return pages
    .filter((page) => page.data?.kind === 'interactive')
    .map((page) => ({
      page,
      path: join(dir, `${page.slug}${BEHAVIOUR_EXTENSION}`),
    }))
}

/**
 * The problems of the interactive pages among `pages` that have no
 * `<slug>.feature` in `dir`, as `{ file, message }`.
 */
export function behaviourFileProblems(pages, dir) {
  return behaviourSpecificationPaths(pages, dir)
    .filter(({ path }) => !existsSync(path))
    .map(({ page }) => ({
      file: page.file ?? `${page.slug}.md`,
      message: `an interactive page needs its behaviour specification "${page.slug}${BEHAVIOUR_EXTENSION}" beside it`,
    }))
}
