import { describe, expectTypeOf, it } from 'vitest'
import type { SideNavigationProps } from '../SideNavigation'

type Leaf = { href: '/a'; label: 'A' }
type Base = {
  'aria-label': 'Help centre'
  items: readonly [Leaf]
}

describe('SideNavigationProps types', () => {
  it('accepts three levels of nesting and the current flag', () => {
    expectTypeOf<{
      'aria-label': 'Help centre'
      items: readonly [
        Leaf & {
          current: true
          items: readonly [Leaf & { items: readonly [Leaf] }]
        },
      ]
    }>().toExtend<SideNavigationProps>()
  })

  it('rejects a missing aria-label', () => {
    expectTypeOf<Omit<Base, 'aria-label'>>().not.toExtend<SideNavigationProps>()
  })

  it('rejects an empty items tuple', () => {
    expectTypeOf<
      Omit<Base, 'items'> & { items: readonly [] }
    >().not.toExtend<SideNavigationProps>()
  })

  it('rejects an item without href or label', () => {
    expectTypeOf<
      Omit<Base, 'items'> & { items: readonly [{ label: 'A' }] }
    >().not.toExtend<SideNavigationProps>()
    expectTypeOf<
      Omit<Base, 'items'> & { items: readonly [{ href: '/a' }] }
    >().not.toExtend<SideNavigationProps>()
  })

  it('rejects a fourth nesting level', () => {
    expectTypeOf<{
      'aria-label': 'Help centre'
      items: readonly [
        Leaf & {
          items: readonly [
            Leaf & { items: readonly [Leaf & { items: readonly [Leaf] }] },
          ]
        },
      ]
    }>().not.toExtend<SideNavigationProps>()
  })
})
