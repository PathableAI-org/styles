import { describe, expectTypeOf, it } from 'vitest'
import type { FormProps } from '../Form'

describe('FormProps types', () => {
  it('accepts native form attributes, requiredNote and className', () => {
    expectTypeOf<{
      action: string
      method: string
      noValidate: true
      'aria-label': string
      className: string
      requiredNote: true
      children: string
    }>().toExtend<FormProps>()
  })

  it('refuses a non-boolean requiredNote', () => {
    expectTypeOf<{ requiredNote: string }>().not.toExtend<FormProps>()
  })
})
