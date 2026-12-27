import { describe, expectTypeOf, it } from 'vitest'
import type { HeaderProps } from '../Header'

type Base = {
  logo: { href: '/'; name: 'PathAble Care' }
  navLabel: 'Primary navigation'
  items: []
}

describe('HeaderProps types', () => {
  it('accepts an uncontrolled or a controlled header, each state on its own', () => {
    expectTypeOf<Base>().toExtend<HeaderProps>()
    expectTypeOf<
      Base & { defaultOpenSubmenu: 'care'; defaultMenuOpen: true }
    >().toExtend<HeaderProps>()
    expectTypeOf<
      Base & { openSubmenu: null; menuOpen: false }
    >().toExtend<HeaderProps>()
    expectTypeOf<
      Base & { openSubmenu: 'care'; defaultMenuOpen: true }
    >().toExtend<HeaderProps>()
  })

  it('refuses a controlled and an uncontrolled prop of one state', () => {
    expectTypeOf<
      Base & { openSubmenu: 'care'; defaultOpenSubmenu: 'care' }
    >().not.toExtend<HeaderProps>()
    expectTypeOf<
      Base & { menuOpen: true; defaultMenuOpen: true }
    >().not.toExtend<HeaderProps>()
  })

  it('refuses the attributes the component generates', () => {
    expectTypeOf<Base & { 'aria-expanded': true }>().not.toExtend<HeaderProps>()
    expectTypeOf<Base & { 'aria-controls': 'a' }>().not.toExtend<HeaderProps>()
    expectTypeOf<Base & { hidden: true }>().not.toExtend<HeaderProps>()
    type Item = HeaderProps['items'][number]
    type Submenu = { key: 'care'; label: 'Care team'; links: [] }
    expectTypeOf<Submenu>().toExtend<Item>()
    expectTypeOf<Submenu & { id: 'a' }>().not.toExtend<Item>()
    expectTypeOf<Submenu & { 'aria-expanded': true }>().not.toExtend<Item>()
    expectTypeOf<Submenu & { 'aria-controls': 'a' }>().not.toExtend<Item>()
    expectTypeOf<Submenu & { hidden: true }>().not.toExtend<Item>()
    expectTypeOf<{ href: '/a'; label: 'A'; id: 'a' }>().not.toExtend<Item>()
  })

  it('takes secondary links only in the extended header', () => {
    expectTypeOf<
      Base & { variant: 'extended'; secondaryLinks: [] }
    >().toExtend<HeaderProps>()
    expectTypeOf<Base & { secondaryLinks: [] }>().not.toExtend<HeaderProps>()
  })
})
