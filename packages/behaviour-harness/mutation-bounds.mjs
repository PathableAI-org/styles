/**
 * The mutation run's bounds guard: mutation testing uses the same invariant
 * bounds as the conformance runs, never lower. `seed` is not a size, so any
 * seed is allowed. `stryker.config.mjs` and `browser/mutation.spec.mjs` both
 * call it, so the run refuses to start with lower bounds.
 */

import process from 'node:process'
import { DEFAULT_BOUNDS, walkBounds } from './walk-config.mjs'

/** The environment variable that overrides each bound (walk-config.mjs). */
export const BOUND_VARIABLES = {
  length: 'BEHAVIOUR_WALK_LENGTH',
  runs: 'BEHAVIOUR_WALK_RUNS',
  runLength: 'BEHAVIOUR_WALK_RUN_LENGTH',
  maxPanels: 'BEHAVIOUR_WALK_MAX_PANELS',
}

/**
 * Throws, naming the variable, when a bound is below its default.
 *
 * @param {Record<string, string | undefined>} [env]
 */
export function assertBoundsNotLowered(env = process.env) {
  const bounds = walkBounds(env)
  for (const [key, variable] of Object.entries(BOUND_VARIABLES)) {
    if (bounds[key] < DEFAULT_BOUNDS[key]) {
      throw new Error(
        `${variable}=${bounds[key]} is below the default ${DEFAULT_BOUNDS[key]}; the mutation run never uses lower bounds than the conformance runs`,
      )
    }
  }
}
