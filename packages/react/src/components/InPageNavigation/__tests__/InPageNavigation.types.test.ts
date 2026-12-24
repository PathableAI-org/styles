import { describe, expectTypeOf, it } from 'vitest'
import type { InPageNavigationProps } from '../InPageNavigation'

type Sections = InPageNavigationProps['sections']

describe('InPageNavigationProps types', () => {
  it('accepts an uncontrolled, a controlled and an unset state', () => {
    expectTypeOf<{
      sections: Sections
      defaultCurrent: 'a'
    }>().toExtend<InPageNavigationProps>()
    expectTypeOf<{
      sections: Sections
      current: 'a'
      onCurrentChange: (current: string) => void
    }>().toExtend<InPageNavigationProps>()
    expectTypeOf<{ sections: Sections }>().toExtend<InPageNavigationProps>()
  })

  it('refuses current together with defaultCurrent', () => {
    expectTypeOf<{
      sections: Sections
      current: 'a'
      defaultCurrent: 'a'
    }>().not.toExtend<InPageNavigationProps>()
  })

  it('refuses the attributes the navigation generates', () => {
    expectTypeOf<{
      sections: Sections
      'aria-current': 'page'
    }>().not.toExtend<InPageNavigationProps>()
    expectTypeOf<{
      sections: Sections
      'aria-labelledby': 'a'
    }>().not.toExtend<InPageNavigationProps>()
  })
})
