import { describe, expectTypeOf, it } from 'vitest'
import type { RefuseGenerated } from '../generated-attributes'

type Props = { id: string } & RefuseGenerated<'hidden' | 'aria-expanded'>

describe('RefuseGenerated types', () => {
  it('accepts props without the generated attributes', () => {
    expectTypeOf<{ id: 'a' }>().toExtend<Props>()
  })

  it('refuses each generated attribute', () => {
    expectTypeOf<{ id: 'a'; hidden: true }>().not.toExtend<Props>()
    expectTypeOf<{ id: 'a'; 'aria-expanded': true }>().not.toExtend<Props>()
  })
})
