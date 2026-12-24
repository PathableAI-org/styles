import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The size axis of the Tag component page. */
export type TagSize = 'default' | 'big'

export type TagProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  /** `big` is for a tag beside larger headings or text. */
  size?: TagSize
  children?: ReactNode
  ref?: Ref<HTMLSpanElement>
}

/**
 * A small inline label in white uppercase text on a dark grey background.
 * Native span attributes pass through.
 */
export function Tag({ size, className, children, ...attributes }: TagProps) {
  return (
    <span
      {...attributes}
      className={mergeClasses(
        'pathable-tag',
        size === 'big' ? 'pathable-tag--big' : undefined,
        className,
      )}
    >
      {children}
    </span>
  )
}
