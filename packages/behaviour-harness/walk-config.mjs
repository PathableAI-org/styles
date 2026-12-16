/**
 * The bounds of the invariant walks, in one place, with environment
 * overrides. The defaults are provisional until timings of real targets
 * exist; see README.md.
 */

import process from 'node:process'

/**
 * `variable` overrides the key it sits beside. `min` is the smallest value
 * the bound may take.
 */
const BOUNDS = [
  {
    key: 'length',
    variable: 'BEHAVIOUR_WALK_LENGTH',
    min: 1,
    default: 3,
    meaning: 'The longest action sequence the exhaustive walk tries.',
  },
  {
    key: 'seed',
    variable: 'BEHAVIOUR_WALK_SEED',
    min: 0,
    max: 0xffffffff,
    default: 1,
    meaning: 'The seed of the random runs.',
  },
  {
    key: 'runs',
    variable: 'BEHAVIOUR_WALK_RUNS',
    min: 0,
    default: 5,
    meaning: 'How many random configurations are walked.',
  },
  {
    key: 'runLength',
    variable: 'BEHAVIOUR_WALK_RUN_LENGTH',
    min: 1,
    default: 3,
    meaning: 'The longest action sequence walked in each random run.',
  },
  {
    key: 'maxPanels',
    variable: 'BEHAVIOUR_WALK_MAX_PANELS',
    min: 1,
    default: 5,
    meaning: 'The most panels a random configuration draws.',
  },
]

/** The default bounds. */
export const DEFAULT_BOUNDS = Object.freeze(
  Object.fromEntries(BOUNDS.map((bound) => [bound.key, bound.default])),
)

/**
 * The walk bounds: the defaults with the environment's overrides applied. An
 * unset or empty variable keeps the default; a value that is not a whole
 * number in range throws.
 *
 * @param {Record<string, string | undefined>} [env]
 * @returns {{ length: number, seed: number, runs: number, runLength: number, maxPanels: number }}
 */
export function walkBounds(env = process.env) {
  const bounds = { ...DEFAULT_BOUNDS }
  for (const bound of BOUNDS) {
    const raw = env[bound.variable]
    if (raw === undefined || raw === '') continue
    const value = /^\d+$/.test(raw) ? Number(raw) : Number.NaN
    const max = bound.max ?? Number.MAX_SAFE_INTEGER
    if (!Number.isSafeInteger(value) || value < bound.min || value > max) {
      throw new Error(
        `${bound.variable} must be a whole number from ${bound.min} to ${max}, got "${raw}"`,
      )
    }
    bounds[bound.key] = value
  }
  return bounds
}
