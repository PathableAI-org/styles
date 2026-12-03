import { describe, expectTypeOf, it } from 'vitest'
import type { CheckboxProps, CheckboxVariant } from '../Checkbox'

describe('CheckboxProps types', () => {
  it('requires a label', () => {
    expectTypeOf<{ name: string }>().not.toExtend<CheckboxProps>()
    expectTypeOf<{ label: string }>().toExtend<CheckboxProps>()
  })

  it('accepts valid props', () => {
    expectTypeOf<{
      label: string
      description: string
      id: string
      variant: 'tile'
      indeterminate: true
      name: string
      value: string
      defaultChecked: true
      disabled: true
      'aria-disabled': 'true'
      'aria-describedby': string
      className: string
    }>().toExtend<CheckboxProps>()
  })

  it('refuses the attributes Checkbox owns', () => {
    expectTypeOf<{
      label: string
      type: 'text'
    }>().not.toExtend<CheckboxProps>()
    expectTypeOf<{
      label: string
      children: string
    }>().not.toExtend<CheckboxProps>()
    expectTypeOf<{
      label: string
      dangerouslySetInnerHTML: { __html: string }
    }>().not.toExtend<CheckboxProps>()
  })

  it('rejects a variant outside the page', () => {
    expectTypeOf<{
      label: string
      variant: 'large'
    }>().not.toExtend<CheckboxProps>()
    expectTypeOf<CheckboxVariant>().toEqualTypeOf<'default' | 'tile'>()
  })
})
