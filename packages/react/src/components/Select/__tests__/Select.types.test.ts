import { describe, expectTypeOf, it } from 'vitest'
import type { ReactNode } from 'react'
import type { SelectProps, SelectState } from '../Select'

describe('SelectProps types', () => {
  it('rejects an error state without an error message', () => {
    expectTypeOf<{
      label: string
      children: ReactNode
      state: 'error'
    }>().not.toExtend<SelectProps>()
    expectTypeOf<{
      label: string
      children: ReactNode
      state: 'error'
      error: undefined
    }>().not.toExtend<SelectProps>()
  })

  it('rejects an error message outside the error state', () => {
    expectTypeOf<{
      label: string
      children: ReactNode
      error: string
    }>().not.toExtend<SelectProps>()
  })

  it('requires a label and children', () => {
    expectTypeOf<{ children: ReactNode }>().not.toExtend<SelectProps>()
    expectTypeOf<{ label: string }>().not.toExtend<SelectProps>()
  })

  it('accepts valid props', () => {
    expectTypeOf<{
      label: string
      children: ReactNode
    }>().toExtend<SelectProps>()
    expectTypeOf<{
      label: string
      children: ReactNode
      state: 'error'
      error: string
      hint: string
      name: string
      multiple: true
    }>().toExtend<SelectProps>()
  })

  it('refuses the attributes Select owns', () => {
    expectTypeOf<{
      label: string
      children: ReactNode
      'aria-describedby': string
    }>().not.toExtend<SelectProps>()
    expectTypeOf<{
      label: string
      children: ReactNode
      'aria-invalid': boolean | 'true'
    }>().not.toExtend<SelectProps>()
    expectTypeOf<{
      label: string
      children: ReactNode
      dangerouslySetInnerHTML: { __html: string }
    }>().not.toExtend<SelectProps>()
  })

  it('has the documented state union', () => {
    expectTypeOf<SelectState>().toEqualTypeOf<'default' | 'error'>()
  })
})
