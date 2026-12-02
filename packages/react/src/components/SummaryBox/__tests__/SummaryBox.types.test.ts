import { describe, expectTypeOf, it } from 'vitest'
import type { SummaryBoxProps } from '../SummaryBox'

describe('SummaryBoxProps types', () => {
  it('accepts a heading and each heading level', () => {
    expectTypeOf<{
      heading: 'A'
      headingLevel: 2
    }>().toExtend<SummaryBoxProps>()
    expectTypeOf<{
      heading: 'A'
      headingLevel: 6
    }>().toExtend<SummaryBoxProps>()
  })

  it('requires the heading and its level', () => {
    expectTypeOf<{ headingLevel: 3 }>().not.toExtend<SummaryBoxProps>()
    expectTypeOf<{ heading: 'A' }>().not.toExtend<SummaryBoxProps>()
  })

  it('rejects a level outside 2 to 6', () => {
    expectTypeOf<{
      heading: 'A'
      headingLevel: 1
    }>().not.toExtend<SummaryBoxProps>()
    expectTypeOf<{
      heading: 'A'
      headingLevel: 7
    }>().not.toExtend<SummaryBoxProps>()
  })

  it('refuses aria-labelledby', () => {
    expectTypeOf<SummaryBoxProps>().not.toHaveProperty('aria-labelledby')
  })
})
