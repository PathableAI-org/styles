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

  it('refuses role for every marker and element', () => {
    expectTypeOf<
      Extract<ListProps, { marker?: 'default' }>
    >().not.toHaveProperty('role')
    expectTypeOf<
      Extract<ListProps, { marker: 'unstyled' }>
    >().not.toHaveProperty('role')
    expectTypeOf<Extract<ListProps, { as: 'ol' }>>().not.toHaveProperty('role')
  })

  it('accepts the native ol attributes only with as="ol"', () => {
    expectTypeOf<{ as: 'ol'; start: 4 }>().toExtend<ListProps>()
    expectTypeOf<{ as: 'ol'; reversed: true }>().toExtend<ListProps>()
    expectTypeOf<{ start: 4 }>().not.toExtend<ListProps>()
    expectTypeOf<{ as: 'ul'; start: 4 }>().not.toExtend<ListProps>()
  })
})
