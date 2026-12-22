import { describe, expectTypeOf, it } from 'vitest'
import type { ButtonProps, ButtonSurface, ButtonVariant } from '../Button'

describe('ButtonProps types', () => {
  it('rejects the inverse surface without the outline variant', () => {
    expectTypeOf<{ surface: 'inverse' }>().not.toExtend<ButtonProps>()
    expectTypeOf<{
      variant: 'secondary'
      surface: 'inverse'
    }>().not.toExtend<ButtonProps>()
  })

  it('rejects each button-only attribute with href', () => {
    expectTypeOf<{ href: string; type: 'button' }>().not.toExtend<ButtonProps>()
    expectTypeOf<{ href: string; disabled: true }>().not.toExtend<ButtonProps>()
    expectTypeOf<{ href: string; form: string }>().not.toExtend<ButtonProps>()
    expectTypeOf<{ href: string; name: string }>().not.toExtend<ButtonProps>()
    expectTypeOf<{ href: string; value: string }>().not.toExtend<ButtonProps>()
    expectTypeOf<{
      href: string
      formAction: string
    }>().not.toExtend<ButtonProps>()
  })

  it('accepts valid combinations', () => {
    expectTypeOf<{ type: 'submit' }>().toExtend<ButtonProps>()
    expectTypeOf<{ disabled: true; name: string }>().toExtend<ButtonProps>()
    expectTypeOf<{ variant: 'outline' }>().toExtend<ButtonProps>()
    expectTypeOf<{
      variant: 'outline'
      surface: 'inverse'
      size: 'big'
    }>().toExtend<ButtonProps>()
    expectTypeOf<{ href: string; target: '_blank' }>().toExtend<ButtonProps>()
  })

  it('accepts a non-literal variant with or without type and href', () => {
    expectTypeOf<{ variant: ButtonVariant }>().toExtend<ButtonProps>()
    expectTypeOf<{
      variant: 'outline' | 'secondary'
    }>().toExtend<ButtonProps>()
    expectTypeOf<{
      variant: ButtonVariant
      type: 'button'
    }>().toExtend<ButtonProps>()
    expectTypeOf<{
      variant: ButtonVariant
      href: string
    }>().toExtend<ButtonProps>()
  })

  it('accepts a non-literal surface on an outline button', () => {
    expectTypeOf<{
      variant: 'outline'
      surface: ButtonSurface
    }>().toExtend<ButtonProps>()
    expectTypeOf<{
      variant: 'outline'
      surface: ButtonSurface
      type: 'button'
    }>().toExtend<ButtonProps>()
    expectTypeOf<{
      variant: 'outline'
      surface: ButtonSurface
      href: string
    }>().toExtend<ButtonProps>()
  })

  it('still rejects inverse for a non-literal variant', () => {
    expectTypeOf<{
      variant: ButtonVariant
      surface: 'inverse'
    }>().not.toExtend<ButtonProps>()
  })

  it('accepts either toggle mode', () => {
    expectTypeOf<{ defaultPressed: false }>().toExtend<ButtonProps>()
    expectTypeOf<{
      pressed: true
      onPressedChange: (pressed: boolean) => void
    }>().toExtend<ButtonProps>()
  })

  it('rejects pressed with defaultPressed', () => {
    expectTypeOf<{
      pressed: true
      defaultPressed: false
    }>().not.toExtend<ButtonProps>()
  })

  it('rejects aria-pressed in toggle mode', () => {
    expectTypeOf<{
      defaultPressed: true
      'aria-pressed': true
    }>().not.toExtend<ButtonProps>()
    expectTypeOf<{
      pressed: true
      'aria-pressed': true
    }>().not.toExtend<ButtonProps>()
  })

  it('rejects the toggle props with href', () => {
    expectTypeOf<{
      href: string
      defaultPressed: true
    }>().not.toExtend<ButtonProps>()
    expectTypeOf<{ href: string; pressed: true }>().not.toExtend<ButtonProps>()
    expectTypeOf<{
      href: string
      onPressedChange: (pressed: boolean) => void
    }>().not.toExtend<ButtonProps>()
  })

  it('accepts aria-pressed on a Button that is not a toggle', () => {
    expectTypeOf<{ 'aria-pressed': true }>().toExtend<ButtonProps>()
  })
})
