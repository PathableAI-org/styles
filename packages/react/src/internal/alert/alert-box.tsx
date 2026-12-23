import { createElement } from 'react'
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/alert.css'
import '@pathableai/styles/css/shared-alert.css'
import { mergeClasses } from '../resolvers/mergeClasses.js'

/** The heading levels an alert heading can take. */
export type AlertBoxHeadingLevel = 2 | 3 | 4 | 5 | 6

export type AlertBoxProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  /** The element the alert renders as. */
  as: 'div' | 'section'
  /** The modifier classes of the alert, already resolved. */
  modifiers?: (string | undefined)[]
  /** The heading above the body content; no heading renders when empty. */
  heading?: ReactNode
  headingLevel?: AlertBoxHeadingLevel | undefined
  headingClassName?: string | undefined
  bodyClassName?: string | undefined
  /** The body content after the heading: the paragraph or a list. */
  children: ReactNode
  ref?: Ref<HTMLElement>
}

/**
 * The `pathable-alert` markup shared by `Alert` and `SiteAlert`: the alert
 * element around one body with an optional heading. It imports only the alert
 * CSS, so a component that embeds it does not reach other CSS.
 */
export function AlertBox({
  as,
  modifiers = [],
  heading,
  headingLevel,
  headingClassName,
  bodyClassName,
  className,
  children,
  ...attributes
}: AlertBoxProps) {
  return createElement(
    as,
    {
      ...attributes,
      className: mergeClasses('pathable-alert', ...modifiers, className),
    },
    <div className={mergeClasses('pathable-alert__body', bodyClassName)}>
      {headingLevel === undefined ||
      heading === undefined ||
      heading === null ||
      heading === false ||
      heading === ''
        ? null
        : createElement(
            `h${String(headingLevel)}`,
            {
              className: mergeClasses(
                'pathable-alert__heading',
                headingClassName,
              ),
            },
            heading,
          )}
      {children}
    </div>,
  )
}
