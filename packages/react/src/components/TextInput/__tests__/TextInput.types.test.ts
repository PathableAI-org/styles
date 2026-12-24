import { describe, expectTypeOf, it } from 'vitest'
import type {
  TextInputProps,
  TextInputState,
  TextInputWidth,
} from '../TextInput'

describe('TextInputProps types', () => {
  it('rejects an error state without an error message', () => {
    expectTypeOf<{
      label: string
      state: 'error'
    }>().not.toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      state: 'error'
      error: undefined
    }>().not.toExtend<TextInputProps>()
  })

  it('rejects a success state without a hint', () => {
    expectTypeOf<{
      label: string
      state: 'success'
    }>().not.toExtend<TextInputProps>()
  })

  it('accepts valid props', () => {
    expectTypeOf<{
      label: string
      state: 'error'
      error: string
    }>().toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      state: 'success'
      hint: string
    }>().toExtend<TextInputProps>()
    expectTypeOf<{ label: string }>().toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      multiline: true
    }>().toExtend<TextInputProps>()
  })

  it('refuses the attributes TextInput owns', () => {
    expectTypeOf<{
      label: string
      'aria-describedby': string
    }>().not.toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      'aria-invalid': boolean | 'true'
    }>().not.toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      multiline: true
      'aria-describedby': string
    }>().not.toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      multiline: true
      'aria-invalid': boolean | 'true'
    }>().not.toExtend<TextInputProps>()
  })

  it('has the documented width and state unions', () => {
    expectTypeOf<TextInputWidth>().toEqualTypeOf<
      | 'default'
      | '2xs'
      | 'xs'
      | 'sm'
      | 'small'
      | 'md'
      | 'medium'
      | 'lg'
      | 'xl'
      | '2xl'
    >()
    expectTypeOf<TextInputState>().toEqualTypeOf<
      'default' | 'error' | 'success'
    >()
  })

  it('accepts a prefix or a suffix, never both', () => {
    expectTypeOf<{ label: string; prefix: string }>().toExtend<TextInputProps>()
    expectTypeOf<{ label: string; suffix: string }>().toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      prefix: string
      suffix: string
    }>().not.toExtend<TextInputProps>()
  })

  it('refuses a prefix or suffix on a multiline field', () => {
    expectTypeOf<{
      label: string
      multiline: true
      prefix: string
    }>().not.toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      multiline: true
      suffix: string
    }>().not.toExtend<TextInputProps>()
  })

  it('keeps the state refusals with an affix', () => {
    expectTypeOf<{
      label: string
      prefix: string
      state: 'error'
    }>().not.toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      suffix: string
      state: 'success'
    }>().not.toExtend<TextInputProps>()
  })

  it('accepts the password toggle on a password field, in either mode', () => {
    expectTypeOf<{
      label: string
      type: 'password'
      passwordToggle: true
      defaultPasswordShown: boolean
    }>().toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      type: 'password'
      passwordToggle: true
      passwordShown: boolean
      onPasswordShownChange: (shown: boolean) => void
    }>().toExtend<TextInputProps>()
  })

  it('refuses defaultPasswordShown with passwordShown', () => {
    expectTypeOf<{
      label: string
      type: 'password'
      passwordToggle: true
      defaultPasswordShown: boolean
      passwordShown: boolean
    }>().not.toExtend<TextInputProps>()
  })

  it('refuses the password toggle without type="password"', () => {
    expectTypeOf<{
      label: string
      passwordToggle: true
    }>().not.toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      type: 'text'
      passwordToggle: true
    }>().not.toExtend<TextInputProps>()
  })

  it('refuses the password toggle with an affix or on a multiline field', () => {
    expectTypeOf<{
      label: string
      type: 'password'
      passwordToggle: true
      prefix: string
    }>().not.toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      type: 'password'
      passwordToggle: true
      suffix: string
    }>().not.toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      multiline: true
      passwordToggle: true
    }>().not.toExtend<TextInputProps>()
  })

  it('refuses the attributes the password toggle sets', () => {
    expectTypeOf<{
      label: string
      type: 'password'
      passwordToggle: true
      spellCheck: boolean
    }>().not.toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      type: 'password'
      passwordToggle: true
      autoCapitalize: string
    }>().not.toExtend<TextInputProps>()
  })

  it('refuses the shown props without passwordToggle', () => {
    expectTypeOf<{
      label: string
      type: 'password'
      defaultPasswordShown: boolean
    }>().not.toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      type: 'password'
      passwordShown: boolean
    }>().not.toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      type: 'password'
      onPasswordShownChange: (shown: boolean) => void
    }>().not.toExtend<TextInputProps>()
  })
})
