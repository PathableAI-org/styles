import { describe, expectTypeOf, it } from 'vitest'
import type { SiteAlertProps } from '../SiteAlert'

type Message = { 'aria-label': 'Site alert'; children: 'Saved' }

describe('SiteAlertProps types', () => {
  it('accepts a message, a heading with its level and a list', () => {
    expectTypeOf<Message>().toExtend<SiteAlertProps>()
    expectTypeOf<
      Message & { heading: 'Soon'; headingLevel: 3; headingClassName: 'x' }
    >().toExtend<SiteAlertProps>()
    expectTypeOf<{
      'aria-label': 'Site alert'
      list: 'items'
    }>().toExtend<SiteAlertProps>()
  })

  it('accepts every value of each axis', () => {
    expectTypeOf<
      Message & {
        status: 'emergency'
        size: 'slim'
        icon: 'no-icon'
        headingVariant: 'no-heading'
      }
    >().toExtend<SiteAlertProps>()
  })

  it('requires the aria-label', () => {
    expectTypeOf<{ children: 'Saved' }>().not.toExtend<SiteAlertProps>()
  })

  it('rejects a heading without a level and a level without a heading', () => {
    expectTypeOf<Message & { heading: 'Soon' }>().not.toExtend<SiteAlertProps>()
    expectTypeOf<Message & { headingLevel: 3 }>().not.toExtend<SiteAlertProps>()
  })

  it('refuses a heading with the no-heading variant', () => {
    expectTypeOf<
      Message & {
        headingVariant: 'no-heading'
        heading: 'Soon'
        headingLevel: 3
      }
    >().not.toExtend<SiteAlertProps>()
  })

  it('refuses children, a text class or neither with a list', () => {
    expectTypeOf<{
      'aria-label': 'x'
      list: 'a'
      children: 'b'
    }>().not.toExtend<SiteAlertProps>()
    expectTypeOf<{
      'aria-label': 'x'
      list: 'a'
      textClassName: 'c'
    }>().not.toExtend<SiteAlertProps>()
    expectTypeOf<{ 'aria-label': 'x' }>().not.toExtend<SiteAlertProps>()
  })

  it('rejects invalid variant values', () => {
    expectTypeOf<
      Message & { status: 'warning' }
    >().not.toExtend<SiteAlertProps>()
    expectTypeOf<Message & { size: 'large' }>().not.toExtend<SiteAlertProps>()
    expectTypeOf<Message & { icon: 'none' }>().not.toExtend<SiteAlertProps>()
  })
})
