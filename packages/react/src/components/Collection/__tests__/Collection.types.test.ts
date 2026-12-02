import { describe, expectTypeOf, it } from 'vitest'
import type { CollectionProps } from '../Collection'

type Item = { heading: 'A' }
type Base = {
  'aria-label': 'Guides'
  headingLevel: 3
  items: readonly [Item]
}

describe('CollectionProps types', () => {
  it('accepts a named list with a level and items', () => {
    expectTypeOf<Base>().toExtend<CollectionProps>()
    expectTypeOf<
      Omit<Base, 'aria-label'> & { 'aria-labelledby': 'h' }
    >().toExtend<CollectionProps>()
    expectTypeOf<Base & { density: 'condensed' }>().toExtend<CollectionProps>()
  })

  it('rejects a missing name', () => {
    expectTypeOf<Omit<Base, 'aria-label'>>().not.toExtend<CollectionProps>()
  })

  it('rejects a missing headingLevel', () => {
    expectTypeOf<Omit<Base, 'headingLevel'>>().not.toExtend<CollectionProps>()
  })

  it('rejects levels outside 2 to 6', () => {
    expectTypeOf<
      Omit<Base, 'headingLevel'> & { headingLevel: 1 }
    >().not.toExtend<CollectionProps>()
    expectTypeOf<
      Omit<Base, 'headingLevel'> & { headingLevel: 7 }
    >().not.toExtend<CollectionProps>()
  })

  it('rejects role, which the list owns', () => {
    expectTypeOf<CollectionProps>().not.toHaveProperty('role')
  })

  it('rejects dangerouslySetInnerHTML', () => {
    expectTypeOf<CollectionProps>().not.toHaveProperty(
      'dangerouslySetInnerHTML',
    )
  })

  it('rejects a thumbnail height', () => {
    expectTypeOf<
      Omit<Base, 'items'> & {
        items: readonly [
          Item & { thumbnail: { src: 'a'; alt: ''; height: 40 } },
        ]
      }
    >().not.toExtend<CollectionProps>()
    expectTypeOf<
      Omit<Base, 'items'> & {
        items: readonly [Item & { thumbnail: { src: 'a'; alt: '' } }]
      }
    >().toExtend<CollectionProps>()
  })

  it('rejects a thumbnail together with a date', () => {
    expectTypeOf<
      Omit<Base, 'items'> & {
        items: readonly [
          Item & {
            thumbnail: { src: 'a'; alt: '' }
            date: { dateTime: 'x'; month: 'Dec'; day: '2' }
          },
        ]
      }
    >().not.toExtend<CollectionProps>()
  })

  it('rejects a meta list without a label', () => {
    expectTypeOf<
      Omit<Base, 'items'> & {
        items: readonly [
          Item & { meta: readonly [{ items: readonly [{ content: 'x' }] }] },
        ]
      }
    >().not.toExtend<CollectionProps>()
  })

  it('rejects an empty items tuple', () => {
    expectTypeOf<
      Omit<Base, 'items'> & { items: readonly [] }
    >().not.toExtend<CollectionProps>()
  })
})
