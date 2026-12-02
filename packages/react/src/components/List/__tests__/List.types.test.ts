import { describe, expectTypeOf, it } from 'vitest'
import type { ListProps } from '../List'

describe('ListProps types', () => {
  it('accepts the values of the component page', () => {
    expectTypeOf<{ as: 'ul' }>().toExtend<ListProps>()
    expectTypeOf<{ as: 'ol' }>().toExtend<ListProps>()
    expectTypeOf<{ marker: 'default' }>().toExtend<ListProps>()
    expectTypeOf<{
      marker: 'unstyled'
      'aria-label': 'Contacts'
    }>().toExtend<ListProps>()
    expectTypeOf<{
      marker: 'unstyled'
      'aria-labelledby': 'heading'
    }>().toExtend<ListProps>()
  })

  it('rejects an unknown element or marker', () => {
    expectTypeOf<{ as: 'div' }>().not.toExtend<ListProps>()
    expectTypeOf<{ marker: 'dotted' }>().not.toExtend<ListProps>()
  })

  it('requires a name for the unstyled marker', () => {
    expectTypeOf<{ marker: 'unstyled' }>().not.toExtend<ListProps>()
  })

  it('refuses role for every marker', () => {
    expectTypeOf<ListProps>().not.toHaveProperty('role')
    expectTypeOf<
      Extract<ListProps, { marker: 'unstyled' }>
    >().not.toHaveProperty('role')
  })
})
