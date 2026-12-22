/**
 * The names of the declared React conformance targets, those of the
 * `@pathableai/react` package. Run as a command, it prints them as a JSON
 * array, which CI's conformance plan reads to build the React matrix.
 */

import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { packageOfImplementation } from './target.mjs'
import { targets as declaredTargets } from './targets.mjs'

/**
 * @param {Array<{ name: string, package?: string }>} [targets]
 * @returns {string[]}
 */
export function reactTargetNames(targets = declaredTargets) {
  return targets
    .filter((target) => target.package === packageOfImplementation('react'))
    .map((target) => target.name)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.stdout.write(`${JSON.stringify(reactTargetNames())}\n`)
}
