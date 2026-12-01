import type { ReactNode, Ref, TableHTMLAttributes } from 'react'
import '@pathableai/styles/css/table.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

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

export type TableProps = Omit<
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

/**
 * A data table. The children are the caption, `<thead>`, `<tbody>`, rows and
 * cells. Other `<table>` attributes and `className` go to the `<table>`.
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
  ...attributes
}: TableProps) {
  const table = (
    <table
      {...attributes}
      className={mergeClasses(
        'pathable-table',
        border === 'borderless' ? 'pathable-table--borderless' : undefined,
        density === 'compact' ? 'pathable-table--compact' : undefined,
        rows === 'striped' ? 'pathable-table--striped' : undefined,
        layout === 'stacked' || layout === 'stacked-header'
          ? `pathable-table--${layout}`
          : undefined,
        header === 'sticky-header'
          ? 'pathable-table--sticky-header'
          : undefined,
        className,
      )}
    >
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
