import { describe, expectTypeOf, it } from 'vitest'
import type { PaginationProps } from '../Pagination'

type Base = {
  'aria-label': 'Pages'
  currentPage: 1
  pageHref: (page: number) => string
}

describe('PaginationProps types', () => {
  it('accepts the required props with and without totalPages', () => {
    expectTypeOf<Base>().toExtend<PaginationProps>()
    expectTypeOf<Base & { totalPages: 8 }>().toExtend<PaginationProps>()
  })

  it('rejects a missing aria-label, currentPage or pageHref', () => {
    expectTypeOf<Omit<Base, 'aria-label'>>().not.toExtend<PaginationProps>()
    expectTypeOf<Omit<Base, 'currentPage'>>().not.toExtend<PaginationProps>()
    expectTypeOf<Omit<Base, 'pageHref'>>().not.toExtend<PaginationProps>()
  })

  it('refuses children', () => {
    expectTypeOf<PaginationProps>().not.toHaveProperty('children')
  })
})
