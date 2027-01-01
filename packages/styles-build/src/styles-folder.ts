/** The real styles package, for the tests that check its live source. */

import { createRequire } from 'node:module'
import { dirname } from 'node:path'

/**
 * Found by package resolution, which the repository root's declaration
 * provides. This workspace cannot declare `@pathableai/styles`, which depends
 * on it: that would be a dependency cycle.
 *
 * @internal
 */
export const stylesFolder = dirname(
  createRequire(import.meta.url).resolve('@pathableai/styles/package.json'),
)
