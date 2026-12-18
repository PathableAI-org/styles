import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_BOUNDS } from './walk-config.mjs'
import { assertBoundsNotLowered, BOUND_VARIABLES } from './mutation-bounds.mjs'

test('accepts the defaults, higher bounds and any seed', () => {
  assertBoundsNotLowered({})
  assertBoundsNotLowered({
    BEHAVIOUR_WALK_LENGTH: '4',
    BEHAVIOUR_WALK_RUNS: '9',
    BEHAVIOUR_WALK_SEED: '0',
  })
})

test('refuses a bound below DEFAULT_BOUNDS, naming the variable', () => {
  for (const [key, variable] of Object.entries(BOUND_VARIABLES)) {
    assert.throws(
      () =>
        assertBoundsNotLowered({ [variable]: String(DEFAULT_BOUNDS[key] - 1) }),
      new RegExp(variable),
      variable,
    )
  }
})

test('every size bound of DEFAULT_BOUNDS has a variable', () => {
  assert.deepEqual(
    Object.keys(BOUND_VARIABLES).sort(),
    Object.keys(DEFAULT_BOUNDS)
      .filter((key) => key !== 'seed')
      .sort(),
  )
})
