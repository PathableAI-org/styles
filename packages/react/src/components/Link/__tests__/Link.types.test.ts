import { describe, expectTypeOf, it } from 'vitest'
import type { LinkProps } from '../Link'

describe('LinkProps types', () => {
  it('rejects the alt background without the external destination', () => {
    expectTypeOf<{ background: 'alt' }>().not.toExtend<LinkProps>()
    expectTypeOf<{
      destination: 'internal'
      background: 'alt'
    }>().not.toExtend<LinkProps>()
  })

  it('accepts valid combinations', () => {
    expectTypeOf<{ href: string }>().toExtend<LinkProps>()
    expectTypeOf<{ destination: 'internal' }>().toExtend<LinkProps>()
    expectTypeOf<{ destination: 'external' }>().toExtend<LinkProps>()
    expectTypeOf<{
      destination: 'external'
      background: 'alt'
    }>().toExtend<LinkProps>()
    expectTypeOf<{ background: 'light' }>().toExtend<LinkProps>()
  })
})
