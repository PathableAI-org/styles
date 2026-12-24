import { describe, expectTypeOf, it } from 'vitest'
import type { BannerProps } from '../Banner'

describe('BannerProps types', () => {
  it('accepts an uncontrolled, a controlled and an unset state', () => {
    expectTypeOf<{ defaultExpanded: true }>().toExtend<BannerProps>()
    expectTypeOf<{
      expanded: false
      onExpandedChange: (expanded: boolean) => void
    }>().toExtend<BannerProps>()
    expectTypeOf<{
      guidanceId: 'a'
      sprite: '/s.svg'
    }>().toExtend<BannerProps>()
  })

  it('refuses expanded together with defaultExpanded', () => {
    expectTypeOf<{
      expanded: true
      defaultExpanded: true
    }>().not.toExtend<BannerProps>()
  })

  it('refuses the attributes the banner generates or fixes', () => {
    expectTypeOf<{ 'aria-expanded': true }>().not.toExtend<BannerProps>()
    expectTypeOf<{ 'aria-controls': 'a' }>().not.toExtend<BannerProps>()
    expectTypeOf<{ hidden: true }>().not.toExtend<BannerProps>()
    expectTypeOf<{ 'aria-label': 'a' }>().not.toExtend<BannerProps>()
    expectTypeOf<{ 'aria-labelledby': 'a' }>().not.toExtend<BannerProps>()
  })
})
