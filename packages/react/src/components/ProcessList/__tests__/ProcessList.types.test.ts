import { describe, expectTypeOf, it } from 'vitest'
import type { ProcessListProps } from '../ProcessList'

type Base = {
  items: readonly [{ heading: 'Complete your intake' }]
}

describe('ProcessListProps types', () => {
  it('accepts each heading level of the component page', () => {
    expectTypeOf<Base & { headingLevel: 2 }>().toExtend<ProcessListProps>()
    expectTypeOf<Base & { headingLevel: 6 }>().toExtend<ProcessListProps>()
    expectTypeOf<Base & { headingLevel: 'p' }>().toExtend<ProcessListProps>()
  })

  it('rejects an unknown heading level', () => {
    expectTypeOf<Base & { headingLevel: 1 }>().not.toExtend<ProcessListProps>()
    expectTypeOf<
      Base & { headingLevel: 'h3' }
    >().not.toExtend<ProcessListProps>()
  })

  it('rejects a missing heading level', () => {
    expectTypeOf<Base>().not.toExtend<ProcessListProps>()
  })

  it('rejects an empty items tuple', () => {
    expectTypeOf<{
      items: readonly []
      headingLevel: 3
    }>().not.toExtend<ProcessListProps>()
  })

  it('rejects an item without a heading', () => {
    expectTypeOf<{
      items: readonly [{ description: 'Text' }]
      headingLevel: 3
    }>().not.toExtend<ProcessListProps>()
  })

  it('rejects the ol numbering attributes the stylesheet ignores', () => {
    expectTypeOf<ProcessListProps>().not.toHaveProperty('start')
    expectTypeOf<ProcessListProps>().not.toHaveProperty('reversed')
    expectTypeOf<ProcessListProps>().not.toHaveProperty('type')
  })

  it('refuses dangerouslySetInnerHTML', () => {
    expectTypeOf<
      Base & {
        headingLevel: 3
        dangerouslySetInnerHTML: { __html: string }
      }
    >().not.toExtend<ProcessListProps>()
  })

  it('rejects children', () => {
    expectTypeOf<ProcessListProps>().not.toHaveProperty('children')
  })
})
