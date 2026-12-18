import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_BOUNDS, walkBounds } from './walk-config.mjs'
import { assertBoundsNotLowered, BOUND_VARIABLES } from './mutation-bounds.mjs'

test('every variable of the guard names the bound it guards in walk-config.mjs', () => {
  for (const [key, variable] of Object.entries(BOUND_VARIABLES)) {
    const raised = walkBounds({ [variable]: String(DEFAULT_BOUNDS[key] + 1) })
    assert.equal(raised[key], DEFAULT_BOUNDS[key] + 1, variable)
  }
})

test('every size bound has a variable', () => {
  assert.deepEqual(
    Object.keys(BOUND_VARIABLES).sort(),
    Object.keys(DEFAULT_BOUNDS)
      .filter((key) => key !== 'seed')
      .sort(),
  )
})

test('the guard refuses a lowered bound, naming the variable', () => {
  for (const [key, variable] of Object.entries(BOUND_VARIABLES)) {
    assert.throws(
      () =>
        assertBoundsNotLowered({ [variable]: String(DEFAULT_BOUNDS[key] - 1) }),
      new RegExp(variable),
    )
  }
  assertBoundsNotLowered({})
})
