'use client'

import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
  type Ref,
  type TableHTMLAttributes,
} from 'react'
import {
  isDevelopment,
  useControllableState,
} from '../../internal/controllable-state/controllable-state.js'

/** Which way a sorted column is ordered. */
export type TableSortDirection = 'ascending' | 'descending'

/** The sorted column, by its position in the head row, and its direction. */
export type TableSort = {
  /** The zero-based position of the column's header cell in the head row. */
  column: number
  /** `ascending` puts the smallest value first. */
  direction: TableSortDirection
}

/** What the server-safe `Table` passes to its sorting part. */
export type TableSortableProps = Omit<
  TableHTMLAttributes<HTMLTableElement>,
  'children' | 'border'
> & {
  /** The positions of the header cells whose columns sort. */
  sortableColumns: readonly number[]
  /** The sort at first, when the table holds its own state. */
  defaultSort?: TableSort | null | undefined
  /** The sort now, when the application holds it; `null` sorts no column. */
  sort?: TableSort | null | undefined
  /** Called with the new sort each time a sort button is pressed. */
  onSortChange?: ((sort: TableSort) => void) | undefined
  /** The classes `Table` resolved from its variant props. */
  className?: string | undefined
  children?: ReactNode
  ref?: Ref<HTMLTableElement>
}

type ElementWithChildren = ReactElement<{
  children?: ReactNode
  'data-sort-value'?: unknown
  'aria-sort'?: unknown
}>

const subscribe = () => () => {}

/**
 * Whether the component has hydrated: `false` on the server and during
 * hydration, so the first client render matches the server markup, and
 * `true` from the render after it (and at once for a client-only root).
 */
function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}

/** Whether a node is a host element of the given tag. */
function isTag(node: ReactNode, tag: string): node is ElementWithChildren {
  return isValidElement(node) && node.type === tag
}

/** The text a node renders, from strings, numbers and element children. */
function textOf(node: ReactNode): string {
  if (typeof node === 'string') return node
  if (typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return textOf(node.props.children)
  }
  return ''
}

/** A cell's sort value: its `data-sort-value` if set, otherwise its text. */
function sortValue(cell: ReactNode): string {
  if (
    !isValidElement<{ children?: ReactNode; 'data-sort-value'?: unknown }>(cell)
  ) {
    return ''
  }
  const value = cell.props['data-sort-value']
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value)
  }
  return textOf(cell.props.children).replace(/\s+/g, ' ').trim()
}

/** The element children of a node, without strings, numbers or holes. */
function elementsOf(node: ReactNode): ElementWithChildren[] {
  return Children.toArray(node).filter((child): child is ElementWithChildren =>
    isValidElement(child),
  )
}

/** Whether every element child of a body is a `<tr>`. */
function hasOnlyRows(body: ElementWithChildren): boolean {
  return elementsOf(body.props.children).every((row) => isTag(row, 'tr'))
}

/**
 * The rows of a body in the order of the sort, equal values keeping their
 * order; or `null` when the body holds anything other than `<tr>` elements,
 * whose rows the component cannot see and so leaves as they are.
 */
function sortedRows(
  body: ElementWithChildren,
  sort: TableSort,
  collator: Intl.Collator,
): ReactNode[] | null {
  if (!hasOnlyRows(body)) return null
  const rows = elementsOf(body.props.children)
  const keyed = rows.map((row, index) => ({
    row,
    index,
    value: sortValue(elementsOf(row.props.children)[sort.column]),
  }))
  const sign = sort.direction === 'ascending' ? 1 : -1
  keyed.sort(
    (a, b) => sign * collator.compare(a.value, b.value) || a.index - b.index,
  )
  return keyed.map(({ row }) => row)
}

/**
 * The client part of a sortable `Table`. Before hydration it renders the
 * table as given, with `aria-sort` on the header cell of the initially
 * sorted column, so the server markup is the sortable fixture's: the rows
 * stay in the order the application gave them, and the headers are plain.
 * After hydration each sortable header cell holds a sort button, the sorted
 * header cell has `aria-sort`, and the rows of every body are in the order
 * of the sort. A press on a column's button sorts it ascending, or
 * reverses it when it is already sorted. The state is uncontrolled (from
 * `defaultSort`) or controlled (with `sort` and `onSortChange`). Never
 * exported from the package.
 */
export function TableSortable({
  sortableColumns,
  defaultSort,
  sort,
  onSortChange,
  children,
  ...attributes
}: TableSortableProps) {
  const hydrated = useHydrated()
  const [current, setCurrent] = useControllableState<TableSort | null>({
    component: 'Table',
    prop: 'sort',
    value: sort,
    defaultValue: defaultSort ?? null,
    onChange: onSortChange
      ? (next) => {
          if (next) onSortChange(next)
        }
      : undefined,
  })
  const active =
    current && sortableColumns.includes(current.column) ? current : null

  const press = (column: number) => {
    setCurrent({
      column,
      direction:
        active?.column === column && active.direction === 'ascending'
          ? 'descending'
          : 'ascending',
    })
  }

  const header = (cell: ElementWithChildren, column: number): ReactNode => {
    if (!sortableColumns.includes(column)) return cell
    const ariaSort = active?.column === column ? active.direction : undefined
    const content = hydrated ? (
      <button
        type="button"
        className="pathable-table__header-button"
        onClick={() => {
          press(column)
        }}
      >
        {cell.props.children}
      </button>
    ) : (
      cell.props.children
    )
    return cloneElement(cell, { 'aria-sort': ariaSort }, content)
  }

  const headRow = (row: ElementWithChildren): ReactNode =>
    cloneElement(
      row,
      undefined,
      ...elementsOf(row.props.children).map((cell, column) =>
        isTag(cell, 'th') ? header(cell, column) : cell,
      ),
    )

  const collator = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: 'base',
  })
  const content = Children.map(children, (child) => {
    if (isTag(child, 'thead')) {
      const rows = elementsOf(child.props.children)
      const first = rows.findIndex((row) => isTag(row, 'tr'))
      if (first === -1) return child
      return cloneElement(
        child,
        undefined,
        ...rows.map((row, index) => (index === first ? headRow(row) : row)),
      )
    }
    if (isTag(child, 'tbody') && hydrated && active) {
      const rows = sortedRows(child, active, collator)
      if (rows) return cloneElement(child, undefined, ...rows)
      return child
    }
    return child
  })

  const leftUnsorted =
    hydrated &&
    active !== null &&
    elementsOf(children).some(
      (child) => isTag(child, 'tbody') && !hasOnlyRows(child),
    )
  const warned = useRef(false)
  useEffect(() => {
    if (!leftUnsorted || warned.current || !isDevelopment()) return
    warned.current = true
    console.error(
      'Table: a <tbody> was left unsorted because a child is not a <tr>. Write its rows as <tr> elements.',
    )
  }, [leftUnsorted])

  return <table {...attributes}>{content}</table>
}
