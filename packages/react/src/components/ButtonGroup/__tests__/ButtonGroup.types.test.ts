import { describe, expectTypeOf, it } from 'vitest'
import type { ButtonGroupProps, ButtonGroupVariant } from '../ButtonGroup'

describe('ButtonGroupProps types', () => {
  it('accepts only the default and segmented variants', () => {
    expectTypeOf<ButtonGroupVariant>().toEqualTypeOf<'default' | 'segmented'>()
    expectTypeOf<{ variant: 'segmented' }>().toExtend<ButtonGroupProps>()
    expectTypeOf<{ variant: 'joined' }>().not.toExtend<ButtonGroupProps>()
  })
})
