import { describe, expectTypeOf, it } from 'vitest'
import type { AlertProps } from '../Alert'

type Message = { children: 'Saved' }

describe('AlertProps types', () => {
  it('accepts a message alone and a heading with its level', () => {
    expectTypeOf<Message>().toExtend<AlertProps>()
    expectTypeOf<
      Message & { heading: 'Success'; headingLevel: 3; headingClassName: 'x' }
    >().toExtend<AlertProps>()
  })

  it('accepts every value of each axis', () => {
    expectTypeOf<
      Message & {
        status: 'emergency'
        size: 'slim'
        icon: 'no-icon'
        as: 'section'
      }
    >().toExtend<AlertProps>()
  })

  it('rejects a heading without a heading level', () => {
    expectTypeOf<Message & { heading: 'Success' }>().not.toExtend<AlertProps>()
  })

  it('rejects a heading level without a heading', () => {
    expectTypeOf<Message & { headingLevel: 3 }>().not.toExtend<AlertProps>()
  })

  it('rejects a heading class name without a heading', () => {
    expectTypeOf<
      Message & { headingClassName: 'x' }
    >().not.toExtend<AlertProps>()
  })

  it('rejects an unknown heading level', () => {
    expectTypeOf<
      Message & { heading: 'Success'; headingLevel: 1 }
    >().not.toExtend<AlertProps>()
  })

  it('rejects invalid variant values', () => {
    expectTypeOf<Message & { status: 'danger' }>().not.toExtend<AlertProps>()
    expectTypeOf<Message & { size: 'large' }>().not.toExtend<AlertProps>()
    expectTypeOf<Message & { icon: 'none' }>().not.toExtend<AlertProps>()
    expectTypeOf<Message & { as: 'article' }>().not.toExtend<AlertProps>()
  })

  it('requires children', () => {
    expectTypeOf<{ status: 'info' }>().not.toExtend<AlertProps>()
  })
})
