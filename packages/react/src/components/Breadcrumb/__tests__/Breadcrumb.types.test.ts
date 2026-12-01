import { describe, expectTypeOf, it } from 'vitest'
import type { BreadcrumbProps } from '../Breadcrumb'

type Base = {
  'aria-label': 'Breadcrumb'
  links: readonly [{ href: '/'; label: 'Home' }]
  current: 'Employment plan'
}

describe('BreadcrumbProps types', () => {
  it('accepts the overflow values of the component page', () => {
    expectTypeOf<Base & { overflow: 'default' }>().toExtend<BreadcrumbProps>()
    expectTypeOf<Base & { overflow: 'truncate' }>().toExtend<BreadcrumbProps>()
  })

  it('rejects an unknown overflow', () => {
    expectTypeOf<Base & { overflow: 'wrap' }>().not.toExtend<BreadcrumbProps>()
  })

  it('rejects a missing current page', () => {
    expectTypeOf<Omit<Base, 'current'>>().not.toExtend<BreadcrumbProps>()
  })

  it('rejects an empty links tuple', () => {
    expectTypeOf<
      Omit<Base, 'links'> & { links: readonly [] }
    >().not.toExtend<BreadcrumbProps>()
  })

  it('rejects a missing aria-label', () => {
    expectTypeOf<Omit<Base, 'aria-label'>>().not.toExtend<BreadcrumbProps>()
  })
})
