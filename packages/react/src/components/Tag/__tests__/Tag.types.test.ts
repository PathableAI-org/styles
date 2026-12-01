import { describe, expectTypeOf, it } from 'vitest'
import type { TagProps } from '../Tag'

describe('TagProps types', () => {
  it('accepts the sizes of the component page', () => {
    expectTypeOf<{ size: 'default' }>().toExtend<TagProps>()
    expectTypeOf<{ size: 'big' }>().toExtend<TagProps>()
  })

  it('rejects an unknown size', () => {
    expectTypeOf<{ size: 'small' }>().not.toExtend<TagProps>()
  })
})
