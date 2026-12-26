import { describe, expect, it } from 'vitest'

describe('planted failure for #1469', () => {
  it('PLANTED_1469 fails on purpose', () => {
    expect(1 + 1).toBe(3)
  })
})
