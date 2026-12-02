import { Children, isValidElement } from 'react'
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/button-group.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The style axis of the Button group component page. */
export type ButtonGroupVariant = 'default' | 'segmented'

export type ButtonGroupProps = Omit<
  HTMLAttributes<HTMLUListElement>,
  'children'
> & {
  /** The style. `segmented` joins the buttons into one strip. */
  variant?: ButtonGroupVariant
  /** The buttons. Each child is one item; a fragment counts as one. */
  children?: ReactNode
  ref?: Ref<HTMLUListElement>
}

/**
 * A list of related buttons that stack on narrow screens and sit in a row
 * from 480 px wide. Each child is wrapped in its own item. Other `<ul>`
 * attributes pass through; `className` is added after the component classes.
 */
export function ButtonGroup({
  variant,
  className,
  children,
  ...attributes
}: ButtonGroupProps) {
  return (
    <ul
      {...attributes}
      className={mergeClasses(
        'pathable-button-group',
        variant === 'segmented'
          ? 'pathable-button-group--segmented'
          : undefined,
        className,
      )}
    >
      {Children.toArray(children).map((child, index) => (
        <li
          key={isValidElement(child) ? child.key : index}
          className="pathable-button-group__item"
        >
          {child}
        </li>
      ))}
    </ul>
  )
}
