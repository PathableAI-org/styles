import { describe, expectTypeOf, it } from 'vitest'
import type { SearchProps } from '../Search'

type Base = { label: 'Search'; name: 'q' }
type Input = NonNullable<SearchProps['inputProps']>

describe('SearchProps types', () => {
  it('accepts the required props and each size', () => {
    expectTypeOf<Base>().toExtend<SearchProps>()
    expectTypeOf<Base & { size: 'big' }>().toExtend<SearchProps>()
    expectTypeOf<Base & { size: 'small' }>().toExtend<SearchProps>()
  })

  it('requires label and name', () => {
    expectTypeOf<Omit<Base, 'label'>>().not.toExtend<SearchProps>()
    expectTypeOf<Omit<Base, 'name'>>().not.toExtend<SearchProps>()
  })

  it('takes name as the required string name of the field', () => {
    expectTypeOf<SearchProps['name']>().toEqualTypeOf<string>()
  })

  it('takes inputClassName as an optional string', () => {
    expectTypeOf<SearchProps['inputClassName']>().toEqualTypeOf<
      string | undefined
    >()
  })

  it('refuses an invalid size', () => {
    expectTypeOf<Base & { size: 'huge' }>().not.toExtend<SearchProps>()
  })

  it('refuses the form attributes the component owns', () => {
    expectTypeOf<SearchProps>().not.toHaveProperty('role')
    expectTypeOf<SearchProps>().not.toHaveProperty('children')
  })

  it('refuses the input attributes the component owns', () => {
    expectTypeOf<Input>().not.toHaveProperty('id')
    expectTypeOf<Input>().not.toHaveProperty('type')
    expectTypeOf<Input>().not.toHaveProperty('name')
    expectTypeOf<Input>().not.toHaveProperty('className')
    expectTypeOf<Input>().not.toHaveProperty('children')
    expectTypeOf<Input>().not.toHaveProperty('dangerouslySetInnerHTML')
    expectTypeOf<Input>().toHaveProperty('placeholder')
  })
})
