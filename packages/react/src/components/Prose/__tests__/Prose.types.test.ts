import { describe, expectTypeOf, it } from 'vitest'
import type { ProseProps } from '../Prose'

describe('ProseProps types', () => {
  it('accepts each element of the component page', () => {
    expectTypeOf<{ as: 'article' }>().toExtend<ProseProps>()
    expectTypeOf<{ as: 'section' }>().toExtend<ProseProps>()
    expectTypeOf<{ as: 'div' }>().toExtend<ProseProps>()
    expectTypeOf<object>().toExtend<ProseProps>()
  })

  it('rejects an unknown element', () => {
    expectTypeOf<{ as: 'span' }>().not.toExtend<ProseProps>()
  })

  it('takes native attributes', () => {
    expectTypeOf<{
      id: 'guide'
      'aria-labelledby': 'title'
    }>().toExtend<ProseProps>()
  })
})
