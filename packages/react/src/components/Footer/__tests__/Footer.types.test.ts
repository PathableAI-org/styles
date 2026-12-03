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
})
