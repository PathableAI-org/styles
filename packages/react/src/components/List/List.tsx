import { createElement } from 'react'
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/list.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The elements the list can render as: bulleted or numbered. */
export type ListElement = 'ul' | 'ol'

/** The marker axis of the List component page. */
export type ListMarker = 'default' | 'unstyled'

type ListBaseProps = Omit<
  HTMLAttributes<HTMLUListElement | HTMLOListElement>,
  'children' | 'role' | 'aria-label' | 'aria-labelledby'
> & {
  /**
   * The element the list renders as. `ol` for items where order matters.
   * Defaults to `ul`.
   */
  as?: ListElement
  /** The `<li>` items, as application content. */
  children?: ReactNode
  ref?: Ref<HTMLUListElement | HTMLOListElement>
}

type ListDefaultProps = ListBaseProps & {
  /** The browser's own bullets or numbers. */
  marker?: 'default'
  /** A name for the list. Optional with the default marker. */
  'aria-label'?: string
  /** The id of the element that names the list. */
  'aria-labelledby'?: string
}

type ListUnstyledProps = ListBaseProps & {
  /** No markers, no indent and no outer margin. The list renders `role="list"`. */
  marker: 'unstyled'
} & (
    | {
        /** A name for the list. Required: this or `aria-labelledby`. */
        'aria-label': string
        'aria-labelledby'?: string
      }
    | {
        /** The id of the element that names the list. */
        'aria-labelledby': string
        'aria-label'?: string
      }
  )

export type ListProps = ListDefaultProps | ListUnstyledProps

/**
 * A plain bulleted or numbered list. With `marker="unstyled"` it renders
 * `role="list"` itself so the list is still announced, and requires a name.
 * `role` is not accepted. Native attributes and `ref` pass through;
 * `className` is added after the component classes.
 */
export function List({
  as = 'ul',
  marker,
  className,
  children,
  ...attributes
}: ListProps) {
  const unstyled = marker === 'unstyled'
  // `role` is owned by the component; drop it for plain-JS or spread callers.
  const { role: _role, ...rest } = attributes as typeof attributes & {
    role?: unknown
  }
  return createElement(
    as === 'ol' ? 'ol' : 'ul',
    {
      ...rest,
      ...(unstyled ? { role: 'list' } : {}),
      className: mergeClasses(
        'pathable-list',
        unstyled ? 'pathable-list--unstyled' : undefined,
        className,
      ),
    },
    children,
  )
}
