import { createElement } from 'react'
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/alert.css'
import '@pathableai/styles/css/shared-alert.css'
// The on-dark-background example renders the styles-only
// `pathable-dark-background` container, which has no React component.
import '@pathableai/styles/css/dark-background.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The status axis of the Alert component page. */
export type AlertStatus = 'info' | 'success' | 'warning' | 'error' | 'emergency'

/** The size axis of the Alert component page. */
export type AlertSize = 'default' | 'slim'

/** The icon axis of the Alert component page. */
export type AlertIcon = 'default' | 'no-icon'

/** The elements the alert can render as. */
export type AlertElement = 'div' | 'section'

/** The heading levels a heading can take. */
export type AlertHeadingLevel = 2 | 3 | 4 | 5 | 6

type AlertBaseProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  /** The status. Omitted, the alert has no status modifier and looks like info. */
  status?: AlertStatus
  /** The size: `slim` is for one-line messages. */
  size?: AlertSize
  /** Whether the status icon shows. */
  icon?: AlertIcon
  /**
   * The element the alert renders as. Defaults to `div`, which carries no
   * sectioning semantics; use `section` with an `aria-label` for a named region.
   */
  as?: AlertElement
  /** The message, rendered in a paragraph inside the body. */
  children: ReactNode
  /**
   * A list after the message, inside the body: pass a
   * `<ul className="pathable-list">`. The application loads the list CSS.
   */
  list?: ReactNode
  /** Utility classes on the body. */
  bodyClassName?: string
  /** Utility classes on the paragraph that holds the message. */
  textClassName?: string
  ref?: Ref<HTMLElement>
}

export type AlertProps = AlertBaseProps &
  (
    | {
        heading?: never
        headingLevel?: never
        headingClassName?: never
      }
    | {
        /** The heading above the message. */
        heading: ReactNode
        /** The heading level, chosen for the page outline. */
        headingLevel: AlertHeadingLevel
        /** Utility classes on the heading. */
        headingClassName?: string
      }
  )

/**
 * A block-level message with a coloured bar, an optional status icon, an
 * optional heading and a short text. It adds no role: pass `role` or
 * `aria-label` as native attributes. `className` is added after the component
 * classes.
 */
export function Alert({
  status,
  size,
  icon,
  as = 'div',
  heading,
  headingLevel,
  bodyClassName,
  headingClassName,
  textClassName,
  list,
  className,
  children,
  ...attributes
}: AlertProps) {
  return createElement(
    as,
    {
      ...attributes,
      className: mergeClasses(
        'pathable-alert',
        status === undefined ? undefined : `pathable-alert--${status}`,
        size === 'slim' ? 'pathable-alert--slim' : undefined,
        icon === 'no-icon' ? 'pathable-alert--no-icon' : undefined,
        className,
      ),
    },
    <div className={mergeClasses('pathable-alert__body', bodyClassName)}>
      {headingLevel === undefined ||
      heading === undefined ||
      heading === null ||
      heading === false ||
      heading === ''
        ? null
        : createElement(
            `h${headingLevel}`,
            {
              className: mergeClasses(
                'pathable-alert__heading',
                headingClassName,
              ),
            },
            heading,
          )}
      <p className={mergeClasses('pathable-alert__text', textClassName)}>
        {children}
      </p>
      {list}
    </div>,
  )
}
