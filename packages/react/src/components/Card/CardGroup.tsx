import type { HTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/card.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

type CardGroupNaming =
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

export type CardGroupProps = Omit<
  HTMLAttributes<HTMLUListElement>,
  'children' | 'role' | 'aria-label' | 'aria-labelledby'
> &
  CardGroupNaming & {
    /** The component owns the role. */
    role?: never
    /** The cards: each `Card` is already a list item. */
    children?: ReactNode
    ref?: Ref<HTMLUListElement>
  }

/**
 * The list that holds cards. It renders `role="list"` itself so the list is
 * still announced, and requires a name. `role` is not accepted. Native
 * attributes and `ref` pass through; `className` is added after the component
 * class.
 */
export function CardGroup({
  className,
  children,
  ...attributes
}: CardGroupProps) {
  // `role` is owned by the component; drop it for plain-JS or spread callers.
  const { role: _role, ...rest } = attributes as typeof attributes & {
    role?: unknown
  }
  return (
    <ul
      {...rest}
      role="list"
      className={mergeClasses('pathable-card-group', className)}
    >
      {children}
    </ul>
  )
}
