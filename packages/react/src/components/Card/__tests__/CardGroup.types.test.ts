import { describe, expectTypeOf, it } from 'vitest'
import type { CardGroupProps } from '../CardGroup'

describe('CardGroupProps types', () => {
  it('accepts either name', () => {
    expectTypeOf<{ 'aria-label': 'Services' }>().toExtend<CardGroupProps>()
    expectTypeOf<{ 'aria-labelledby': 'heading' }>().toExtend<CardGroupProps>()
  })

  it('requires a name', () => {
    expectTypeOf<{ children: 'x' }>().not.toExtend<CardGroupProps>()
  })

  it('refuses a role', () => {
    expectTypeOf<{
      'aria-label': 'Services'
      role: 'list'
    }>().not.toExtend<CardGroupProps>()
  })
})
