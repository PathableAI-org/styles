import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { DEFAULT_BOUNDS, walkBounds } from './walk-config.mjs'

describe('walkBounds', () => {
  it('gives the defaults when nothing is set, or the value is empty', () => {
    assert.deepEqual(walkBounds({}), DEFAULT_BOUNDS)
    assert.deepEqual(walkBounds({ BEHAVIOUR_WALK_LENGTH: '' }), DEFAULT_BOUNDS)
  })

  it('applies each environment override', () => {
    assert.deepEqual(
      walkBounds({
        BEHAVIOUR_WALK_LENGTH: '5',
        BEHAVIOUR_WALK_SEED: '0',
        BEHAVIOUR_WALK_RUNS: '12',
        BEHAVIOUR_WALK_RUN_LENGTH: '2',
        BEHAVIOUR_WALK_MAX_PANELS: '7',
      }),
      { length: 5, seed: 0, runs: 12, runLength: 2, maxPanels: 7 },
    )
  })

  it('rejects values that are not whole numbers in range', () => {
    for (const [variable, value] of [
      ['BEHAVIOUR_WALK_LENGTH', 'abc'],
      ['BEHAVIOUR_WALK_LENGTH', '0'],
      ['BEHAVIOUR_WALK_LENGTH', '-1'],
      ['BEHAVIOUR_WALK_LENGTH', '2.5'],
      ['BEHAVIOUR_WALK_RUNS', '1e3'],
      ['BEHAVIOUR_WALK_SEED', '4294967296'],
      ['BEHAVIOUR_WALK_MAX_PANELS', '0'],
    ]) {
      assert.throws(
        () => walkBounds({ [variable]: value }),
        new RegExp(variable),
        `${variable}=${value}`,
      )
    }
  })
})
