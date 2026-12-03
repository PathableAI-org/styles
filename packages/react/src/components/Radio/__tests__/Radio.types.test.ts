import { describe, expectTypeOf, it } from 'vitest'
import type { RadioProps, RadioVariant } from '../Radio'

describe('RadioProps types', () => {
  it('requires a label', () => {
    expectTypeOf<{ name: string }>().not.toExtend<RadioProps>()
    expectTypeOf<{ label: string }>().toExtend<RadioProps>()
  })

  it('accepts valid props', () => {
    expectTypeOf<{
      label: string
      description: string
      id: string
      variant: 'tile'
      name: string
      value: string
      defaultChecked: true
      disabled: true
      'aria-disabled': 'true'
      'aria-describedby': string
      className: string
    }>().toExtend<RadioProps>()
  })

  it('refuses the attributes Radio owns', () => {
    expectTypeOf<{
      label: string
      type: 'text'
    }>().not.toExtend<RadioProps>()
    expectTypeOf<{
      label: string
      children: string
    }>().not.toExtend<RadioProps>()
    expectTypeOf<{
      label: string
      dangerouslySetInnerHTML: { __html: string }
    }>().not.toExtend<RadioProps>()
  })

  it('rejects a variant outside the page', () => {
    expectTypeOf<{
      label: string
      variant: 'large'
    }>().not.toExtend<RadioProps>()
    expectTypeOf<RadioVariant>().toEqualTypeOf<'default' | 'tile'>()
  })
})
