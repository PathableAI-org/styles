import { describe, expectTypeOf, it } from 'vitest'
import type { FileInputProps } from '../FileInput'

type Base = { label: 'Proof of income' }

describe('FileInputProps types', () => {
  it('accepts the field and its options', () => {
    expectTypeOf<Base>().toExtend<FileInputProps>()
    expectTypeOf<
      Base & {
        name: 'proofOfIncome'
        hint: 'A pay stub'
        multiple: true
        accept: '.pdf'
        disabled: true
        error: 'Upload a file'
      }
    >().toExtend<FileInputProps>()
  })

  it('refuses the attributes the component generates', () => {
    expectTypeOf<
      Base & { 'aria-invalid': true }
    >().not.toExtend<FileInputProps>()
    expectTypeOf<
      Base & { 'aria-describedby': 'a' }
    >().not.toExtend<FileInputProps>()
    expectTypeOf<Base & { 'aria-label': 'a' }>().not.toExtend<FileInputProps>()
    expectTypeOf<
      Base & { 'aria-labelledby': 'a' }
    >().not.toExtend<FileInputProps>()
    expectTypeOf<Base & { hidden: true }>().not.toExtend<FileInputProps>()
    expectTypeOf<Base & { role: 'button' }>().not.toExtend<FileInputProps>()
    expectTypeOf<Base & { type: 'text' }>().not.toExtend<FileInputProps>()
  })

  it('refuses any controlled or uncontrolled file state', () => {
    expectTypeOf<Base & { value: 'a' }>().not.toExtend<FileInputProps>()
    expectTypeOf<Base & { defaultValue: 'a' }>().not.toExtend<FileInputProps>()
    expectTypeOf<Base & { files: File[] }>().not.toExtend<FileInputProps>()
    expectTypeOf<
      Base & { onValueChange: () => void }
    >().not.toExtend<FileInputProps>()
  })

  it('refuses a missing label', () => {
    expectTypeOf<{ name: 'a' }>().not.toExtend<FileInputProps>()
  })
})
