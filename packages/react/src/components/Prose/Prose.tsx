import { createElement } from 'react'
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/prose.css'
// The examples apply the styles-only `pathable-intro` class to an
// introduction paragraph inside the container; it has no React component.
import '@pathableai/styles/css/intro.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The elements the container can render as. */
export type ProseElement = 'article' | 'section' | 'div'

export type ProseProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  /**
   * The element the container renders as. Defaults to `div`, which carries no
   * sectioning semantics.
   */
  as?: ProseElement
  /** Plain headings, paragraphs, lists and tables, as direct children. */
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

/**
 * A container that styles the plain headings, paragraphs, lists and tables
 * inside it. Native attributes and `ref` pass through; `className` is added
 * after the component class.
 */
export function Prose({
  as = 'div',
  className,
  children,
  ...attributes
}: ProseProps) {
  return createElement(
    as,
    { ...attributes, className: mergeClasses('pathable-prose', className) },
    children,
  )
}
