/**
 * The declared React conformance targets, those of the `@pathableai/react`
 * package, each with its name and shard count. Run as a command, it prints
 * them as a JSON array, which CI's conformance plan reads to build the React
 * matrix.
 */

import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { packageOfImplementation } from './target.mjs'
import { targets as declaredTargets } from './targets.mjs'

/**
 * The `@pathableai/react` targets among those given, in order. A target that
 * declares no `shards` has 1.
 *
 * @param {Array<{ name: string, package?: string, shards?: number }>} [targets]
 * @returns {{ name: string, shards: number }[]}
 */
export function reactTargets(targets = declaredTargets) {
  return targets
    .filter((target) => target.package === packageOfImplementation('react'))
    .map(({ name, shards = 1 }) => ({ name, shards }))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.stdout.write(`${JSON.stringify(reactTargets())}\n`)
}
