import { describe, expectTypeOf, it } from 'vitest'
import type { TableProps, TableSort } from '../Table'

describe('TableProps types', () => {
  it('accepts the values of the component page', () => {
    expectTypeOf<{ border: 'default' }>().toExtend<TableProps>()
    expectTypeOf<{ border: 'borderless' }>().toExtend<TableProps>()
    expectTypeOf<{ density: 'default' }>().toExtend<TableProps>()
    expectTypeOf<{ density: 'compact' }>().toExtend<TableProps>()
    expectTypeOf<{ rows: 'default' }>().toExtend<TableProps>()
    expectTypeOf<{ rows: 'striped' }>().toExtend<TableProps>()
    expectTypeOf<{ layout: 'default' }>().toExtend<TableProps>()
    expectTypeOf<{ layout: 'stacked' }>().toExtend<TableProps>()
    expectTypeOf<{ layout: 'stacked-header' }>().toExtend<TableProps>()
    expectTypeOf<{ header: 'default' }>().toExtend<TableProps>()
    expectTypeOf<{ header: 'sticky-header' }>().toExtend<TableProps>()
  })

  it('rejects an unknown value on each variant prop', () => {
    expectTypeOf<{ border: 'thick' }>().not.toExtend<TableProps>()
    expectTypeOf<{ density: 'tight' }>().not.toExtend<TableProps>()
    expectTypeOf<{ rows: 'zebra' }>().not.toExtend<TableProps>()
    expectTypeOf<{ layout: 'card' }>().not.toExtend<TableProps>()
    expectTypeOf<{ header: 'fixed' }>().not.toExtend<TableProps>()
  })

  it('rejects the native border attribute', () => {
    expectTypeOf<{ border: 1 }>().not.toExtend<TableProps>()
  })

  it('accepts each way of holding the sort', () => {
    expectTypeOf<{ sortableColumns: number[] }>().toExtend<TableProps>()
    expectTypeOf<{
      sortableColumns: number[]
      defaultSort: TableSort
    }>().toExtend<TableProps>()
    expectTypeOf<{
      sortableColumns: number[]
      sort: null
      onSortChange: (sort: TableSort) => void
    }>().toExtend<TableProps>()
  })

  it('refuses defaultSort with sort', () => {
    expectTypeOf<{
      sortableColumns: number[]
      defaultSort: TableSort
      sort: TableSort
      onSortChange: (sort: TableSort) => void
    }>().not.toExtend<TableProps>()
  })

  it('refuses the sort props without sortableColumns', () => {
    expectTypeOf<{ defaultSort: TableSort }>().not.toExtend<TableProps>()
    expectTypeOf<{
      sort: null
      onSortChange: (sort: TableSort) => void
    }>().not.toExtend<TableProps>()
  })

  it('refuses sortable columns with the stacked layouts', () => {
    expectTypeOf<{
      sortableColumns: number[]
      layout: 'default'
    }>().toExtend<TableProps>()
    expectTypeOf<{
      sortableColumns: number[]
      layout: 'stacked'
    }>().not.toExtend<TableProps>()
    expectTypeOf<{
      sortableColumns: number[]
      layout: 'stacked-header'
    }>().not.toExtend<TableProps>()
  })

  it('refuses aria-sort on a sortable Table', () => {
    expectTypeOf<{
      sortableColumns: number[]
      'aria-sort': 'ascending'
    }>().not.toExtend<TableProps>()
  })
})
