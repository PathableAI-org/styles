/**
 * The behaviour specification file rule: a page interactive in any package has its
 * behaviour specification, `<slug>.feature`, in the folder beside it. Only the
 * file's existence is checked here; its content is not read. This is the one
 * page rule that reads the file system, so it is kept apart from the page-only
 * rules of page-rules.ts.
 */

import { existsSync } from 'node:fs'
import { join } from 'node:path'

import type { PageRecord, Problem } from './declaration.ts'
import {
  interactivePackages,
  isInteractiveAnywhere,
} from './implementations.ts'

/** The extension of a behaviour specification file. */
export const BEHAVIOUR_EXTENSION = '.feature'

/**
 * The behaviour specification path of each page interactive anywhere among `pages`:
 * `<slug>.feature` in `dir`. The one place the rule is written.
 */
export function behaviourSpecificationPaths<P extends PageRecord>(
  pages: ReadonlyArray<P>,
  dir: string,
): Array<{ page: P; path: string }> {
  return pages.filter(isInteractiveAnywhere).map((page) => ({
    page,
    path: join(dir, `${page.slug}${BEHAVIOUR_EXTENSION}`),
  }))
}

/**
 * The problems of the pages interactive anywhere among `pages` whose
 * specification path in `dir` `exists` rejects, as `{ file, message }`.
 */
export function missingBehaviourFiles(
  pages: ReadonlyArray<PageRecord>,
  dir: string,
  exists: (path: string) => boolean,
): Array<Problem> {
  return behaviourSpecificationPaths(pages, dir)
    .filter(({ path }) => !exists(path))
    .map(({ page }) => ({
      file: page.file ?? `${page.slug}.md`,
      message: `a page with an interactive implementation (${interactivePackages(page).join(', ')}) needs its behaviour specification "${page.slug}${BEHAVIOUR_EXTENSION}" beside it`,
    }))
}

/**
 * The problems of the pages interactive anywhere among `pages` that have no
 * `<slug>.feature` in `dir`, as `{ file, message }`.
 */
export function behaviourFileProblems(
  pages: ReadonlyArray<PageRecord>,
  dir: string,
): Array<Problem> {
  return missingBehaviourFiles(pages, dir, existsSync)
}
