import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  countSequences,
  drawConfiguration,
  mulberry32,
  sequences,
} from './walk-plan.mjs'

const choices = { examples: ['A', 'B'], maxPanels: 5 }

function draw(seed, runs = 8) {
  const random = mulberry32(seed)
  return Array.from({ length: runs }, () => drawConfiguration(random, choices))
}

describe('sequences', () => {
  it('is exhaustive: the count is the sum of alphabet^k for k = 1..length', () => {
    const alphabet = ['a', 'b', 'c']
    for (const length of [1, 2, 3, 4]) {
      const all = [...sequences(alphabet, length)]
      const expected = Array.from(
        { length },
        (_, index) => alphabet.length ** (index + 1),
      ).reduce((sum, each) => sum + each, 0)
      assert.equal(all.length, expected)
      assert.equal(countSequences(alphabet.length, length), expected)
      assert.equal(new Set(all.map((each) => each.join(','))).size, expected)
    }
  })

  it('orders sequences by length, then by the alphabet order', () => {
    const all = [...sequences(['a', 'b'], 3)].map((each) => each.join(''))
    assert.deepEqual(all, [
      'a',
      'b',
      'aa',
      'ab',
      'ba',
      'bb',
      'aaa',
      'aab',
      'aba',
      'abb',
      'baa',
      'bab',
      'bba',
      'bbb',
    ])
  })

  it('yields nothing for an empty alphabet', () => {
    assert.deepEqual([...sequences([], 3)], [])
  })
})

describe('random configurations (V-009)', () => {
  it('give the same configurations for the same seed and bounds', () => {
    assert.deepEqual(draw(42), draw(42))
  })

  it('give different configurations for different seeds', () => {
    assert.notDeepEqual(draw(1), draw(2))
  })

  it('stay within the bounds', () => {
    for (const { example, panels, open } of draw(7, 200)) {
      assert.ok(choices.examples.includes(example))
      assert.ok(panels >= 1 && panels <= choices.maxPanels)
      for (const section of open) assert.ok(section >= 1 && section <= panels)
    }
  })
})

it('an example with a maxOpen limit never draws more open panels', () => {
  const random = mulberry32(7)
  for (let run = 0; run < 200; run += 1) {
    const drawn = drawConfiguration(random, {
      examples: ['Single', 'Multiple'],
      maxPanels: 5,
      maxOpen: { Single: 1 },
    })
    if (drawn.example === 'Single') assert.ok(drawn.open.length <= 1)
  }
})
