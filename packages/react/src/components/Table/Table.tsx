import type { ReactNode, Ref, TableHTMLAttributes } from 'react'
import '@pathableai/styles/css/table.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import { TableSortable, type TableSort } from './TableSortable.js'

export type { TableSort, TableSortDirection } from './TableSortable.js'

/** The border axis of the Table component page. */
export type TableBorder = 'default' | 'borderless'

/** The density axis of the Table component page. */
export type TableDensity = 'default' | 'compact'

/** The rows axis of the Table component page. */
export type TableRows = 'default' | 'striped'

/** The layout axis of the Table component page. */
export type TableLayout = 'default' | 'stacked' | 'stacked-header'

/** The header axis of the Table component page. */
export type TableHeader = 'default' | 'sticky-header'

/** A Table that does not sort takes no sort state props. */
type NoSortProps = {
  sortableColumns?: never
  defaultSort?: never
  sort?: never
  onSortChange?: never
}

/**
 * The sort props: the columns that sort, and the sort state, uncontrolled
 * with `defaultSort` or controlled with `sort`.
 */
type SortProps = {
  /** The stacked layouts hide the head row on a phone, and its sort buttons with it. */
  layout?: Exclude<TableLayout, 'stacked' | 'stacked-header'>
  /**
   * The zero-based positions, in the head row, of the header cells whose
   * columns sort. After hydration each of them holds a sort button.
   */
  sortableColumns: readonly number[]
} & ControllableStateProps<
  {
    /** The sort at first, when the table holds its own state. Give the rows in its order. */
    defaultSort?: TableSort | null
    /** The sort now, when the application holds it; `null` sorts no column. Give the rows in its order. */
    sort: TableSort | null
    /** Called with the new sort each time a sort button is pressed, in both modes. */
    onSortChange?: (sort: TableSort) => void
  },
  'defaultSort',
  'sort',
  'onSortChange'
> &
  RefuseGenerated<'aria-sort'>

type TableBaseProps = Omit<
  TableHTMLAttributes<HTMLTableElement>,
  'children' | 'border'
> & {
  /** `borderless` removes the side borders, for a table that reads as text. */
  border?: TableBorder
  /** `compact` reduces the cell padding, for dense data. */
  density?: TableDensity
  /** `striped` shades the odd body rows. */
  rows?: TableRows
  /** `stacked` and `stacked-header` turn rows into blocks on a phone. */
  layout?: TableLayout
  /** `sticky-header` keeps the header row in view while the body scrolls. */
  header?: TableHeader
  /** Wraps the table in a focusable container that scrolls horizontally. */
  scrollable?: boolean
  /** The caption, header, body, rows and cells. */
  children?: ReactNode
  ref?: Ref<HTMLTableElement>
}

export type TableProps = TableBaseProps & (NoSortProps | SortProps)

/**
 * The attribute the sort generates, on the sorted column's header cell. A
 * sortable Table refuses it and drops it from its own attributes.
 */
const GENERATED = ['aria-sort'] as const

/**
 * A data table. The children are the caption, `<thead>`, `<tbody>`, rows and
 * cells. Other `<table>` attributes and `className` go to the `<table>`.
 * With `sortableColumns` its client part sorts the rows by those columns;
 * without it the table renders on the server with no client code.
 */
export function Table({
  border,
  density,
  rows,
  layout,
  header,
  scrollable = false,
  className,
  children,
  sortableColumns,
  defaultSort,
  sort,
  onSortChange,
  ...attributes
}: TableProps) {
  const classes = mergeClasses(
    'pathable-table',
    border === 'borderless' ? 'pathable-table--borderless' : undefined,
    density === 'compact' ? 'pathable-table--compact' : undefined,
    rows === 'striped' ? 'pathable-table--striped' : undefined,
    layout === 'stacked' || layout === 'stacked-header'
      ? `pathable-table--${layout}`
      : undefined,
    header === 'sticky-header' ? 'pathable-table--sticky-header' : undefined,
    className,
  )
  const table =
    sortableColumns && sortableColumns.length > 0 ? (
      <TableSortable
        {...(stripGenerated(attributes, GENERATED) as TableBaseProps)}
        className={classes}
        sortableColumns={sortableColumns}
        defaultSort={defaultSort}
        sort={sort}
        onSortChange={onSortChange}
      >
        {children}
      </TableSortable>
    ) : (
      <table {...attributes} className={classes}>
        {children}
      </table>
    )

  return scrollable ? (
    <div className="pathable-table-container--scrollable" tabIndex={0}>
      {table}
    </div>
  ) : (
    table
  )
}
