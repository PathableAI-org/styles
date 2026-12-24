import { describe, expectTypeOf, it } from 'vitest'
import type { FooterProps } from '../Footer'

type Common = {
  navLabel: 'Footer navigation'
  logo: { src: string; alt: string; name: string }
}
type Links = { links: { href: string; label: string }[] }
type Big = {
  size: 'big'
  groups: { heading: string; links: { href: string; label: string }[] }[]
  signUp: { heading: string; form: null }
}

describe('FooterProps types', () => {
  it('accepts each size with its content', () => {
    expectTypeOf<Common & Links>().toExtend<FooterProps>()
    expectTypeOf<Common & Links & { size: 'slim' }>().toExtend<FooterProps>()
    expectTypeOf<Common & Big>().toExtend<FooterProps>()
  })

  it('requires navLabel, logo and the size content', () => {
    expectTypeOf<Omit<Common & Links, 'navLabel'>>().not.toExtend<FooterProps>()
    expectTypeOf<Omit<Common & Links, 'logo'>>().not.toExtend<FooterProps>()
    expectTypeOf<Common>().not.toExtend<FooterProps>()
    expectTypeOf<Common & Omit<Big, 'signUp'>>().not.toExtend<FooterProps>()
  })

  it('refuses content a size does not render', () => {
    expectTypeOf<
      Common & Links & { groups: Big['groups'] }
    >().not.toExtend<FooterProps>()
    expectTypeOf<
      Common & Links & { size: 'slim'; socialLinks: [] }
    >().not.toExtend<FooterProps>()
    expectTypeOf<
      Common & Big & { links: Links['links'] }
    >().not.toExtend<FooterProps>()
  })

  it('refuses children', () => {
    expectTypeOf<FooterProps>().not.toHaveProperty('children')
  })

  type Group = Big['groups'][number]
  type BigWith<Extra> = Common &
    Omit<Big, 'groups'> & { groups: (Group & Extra)[] }
  type Fixed<Extra> = BigWith<Extra> & { collapsible: false }

  it('accepts the group state props of a collapsing footer', () => {
    expectTypeOf<BigWith<{ defaultExpanded: true }>>().toExtend<FooterProps>()
    expectTypeOf<
      BigWith<{ expanded: true; onExpandedChange: (next: boolean) => void }>
    >().toExtend<FooterProps>()
    expectTypeOf<
      Common & Big & { collapsible: false }
    >().toExtend<FooterProps>()
  })

  it('refuses a controlled and an uncontrolled group prop together', () => {
    expectTypeOf<
      BigWith<{ defaultExpanded: true; expanded: true }>
    >().not.toExtend<FooterProps>()
  })

  it('refuses the generated attributes on a group', () => {
    expectTypeOf<
      BigWith<{ 'aria-expanded': true }>
    >().not.toExtend<FooterProps>()
    expectTypeOf<
      BigWith<{ 'aria-controls': string }>
    >().not.toExtend<FooterProps>()
    expectTypeOf<BigWith<{ hidden: true }>>().not.toExtend<FooterProps>()
  })

  it('refuses group state props when the groups do not collapse', () => {
    expectTypeOf<Fixed<{ defaultExpanded: true }>>().not.toExtend<FooterProps>()
    expectTypeOf<Fixed<{ expanded: true }>>().not.toExtend<FooterProps>()
    expectTypeOf<
      Fixed<{ onExpandedChange: (next: boolean) => void }>
    >().not.toExtend<FooterProps>()
  })

  it('refuses collapsible on the default and slim sizes', () => {
    expectTypeOf<
      Common & Links & { collapsible: false }
    >().not.toExtend<FooterProps>()
    expectTypeOf<
      Common & Links & { size: 'slim'; collapsible: true }
    >().not.toExtend<FooterProps>()
  })
})
