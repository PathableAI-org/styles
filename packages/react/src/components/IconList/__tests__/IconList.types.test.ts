import { describe, expectTypeOf, it } from 'vitest'
import type { IconListProps } from '../IconList'

type Plain = { icon: 'check_circle'; content: 'Photo identification verified' }
type Titled = Plain & { title: 'Bring your documents.' }
type Name = { 'aria-label': 'Intake checklist' }

describe('IconListProps types', () => {
  it('accepts a list without titles and a list with titles and a level', () => {
    expectTypeOf<Name & { items: readonly [Plain] }>().toExtend<IconListProps>()
    expectTypeOf<
      Name & { items: readonly [Titled]; headingLevel: 3 }
    >().toExtend<IconListProps>()
  })

  it('accepts each size of the component page', () => {
    expectTypeOf<
      Name & { items: readonly [Plain]; size: 'size-lg' }
    >().toExtend<IconListProps>()
  })

  it('rejects an unknown size', () => {
    expectTypeOf<
      Name & { items: readonly [Plain]; size: 'size-xl' }
    >().not.toExtend<IconListProps>()
  })

  it('rejects a missing aria-label', () => {
    expectTypeOf<{ items: readonly [Plain] }>().not.toExtend<IconListProps>()
  })

  it('rejects a title without a heading level', () => {
    expectTypeOf<
      Name & { items: readonly [Titled] }
    >().not.toExtend<IconListProps>()
  })

  it('accepts a list where only some items have a title', () => {
    expectTypeOf<
      Name & { items: readonly [Plain, Titled]; headingLevel: 3 }
    >().toExtend<IconListProps>()
  })

  it('accepts an unused heading level on a list without titles', () => {
    expectTypeOf<
      Name & { items: readonly [Plain]; headingLevel: 3 }
    >().toExtend<IconListProps>()
  })

  it('rejects an unknown heading level', () => {
    expectTypeOf<
      Name & { items: readonly [Titled]; headingLevel: 1 }
    >().not.toExtend<IconListProps>()
  })

  it('rejects role, which the list owns', () => {
    expectTypeOf<IconListProps>().not.toHaveProperty('role')
  })

  it('refuses dangerouslySetInnerHTML', () => {
    expectTypeOf<
      Name & {
        items: readonly [Plain]
        dangerouslySetInnerHTML: { __html: string }
      }
    >().not.toExtend<IconListProps>()
  })

  it('rejects an empty items tuple', () => {
    expectTypeOf<Name & { items: readonly [] }>().not.toExtend<IconListProps>()
  })

  it('rejects children', () => {
    expectTypeOf<IconListProps>().not.toHaveProperty('children')
  })
})
