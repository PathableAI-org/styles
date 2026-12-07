import type { HTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/site-alert.css'
// The emergency example makes the message a styles-only `pathable-paragraph`
// with `textClassName`; it has no React component.
import '@pathableai/styles/css/paragraph.css'
import { AlertBox } from '../../internal/alert/alert-box.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The status axis of the Site alert component page. */
export type SiteAlertStatus = 'info' | 'emergency'

/** The size axis of the Site alert component page. */
export type SiteAlertSize = 'default' | 'slim'

/** The icon axis of the Site alert component page. */
export type SiteAlertIcon = 'default' | 'no-icon'

/** The heading axis of the Site alert component page. */
export type SiteAlertHeadingVariant = 'default' | 'no-heading'

/** The heading levels a heading can take. */
export type SiteAlertHeadingLevel = 2 | 3 | 4 | 5 | 6

type SiteAlertBaseProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  /** The landmark name of the section. Required. */
  'aria-label': string
  /** The status. Omitted, the site alert has no status modifier and looks like info. */
  status?: SiteAlertStatus
  /** The size: `slim` is for one line. */
  size?: SiteAlertSize
  /** Whether the status icon shows. */
  icon?: SiteAlertIcon
  /** Utility classes on the nested alert. */
  alertClassName?: string
  /** Utility classes on the body. */
  bodyClassName?: string
  ref?: Ref<HTMLElement>
}

type SiteAlertHeading =
  | {
      headingVariant?: 'default'
      heading?: never
      headingLevel?: never
      headingClassName?: never
    }
  | {
      headingVariant?: 'default'
      /** The heading above the message. */
      heading: ReactNode
      /** The heading level, chosen for the page outline. */
      headingLevel: SiteAlertHeadingLevel
      /** Utility classes on the heading. */
      headingClassName?: string
    }
  | {
      /** `no-heading` leaves the heading out; a bold lead-in carries the message. */
      headingVariant: 'no-heading'
      heading?: never
      headingLevel?: never
      headingClassName?: never
    }

type SiteAlertContent =
  | {
      /** The message, rendered in a paragraph inside the body. */
      children: ReactNode
      /** Utility classes on the paragraph that holds the message. */
      textClassName?: string
      list?: never
    }
  | {
      /** Several short messages, normally a `List`, rendered in the body instead of the paragraph. */
      list: ReactNode
      children?: never
      textClassName?: never
    }

export type SiteAlertProps = SiteAlertBaseProps &
  SiteAlertHeading &
  SiteAlertContent

/**
 * A full-width banner under the site header with an info or emergency message.
 * It renders a `<section>` around one nested alert and adds no role: pass
 * `role` as the page's Urgency section says. `className` is added after the
 * component classes.
 */
export function SiteAlert({
  status,
  size,
  icon,
  headingVariant,
  heading,
  headingLevel,
  alertClassName,
  bodyClassName,
  headingClassName,
  textClassName,
  className,
  children,
  list,
  ...attributes
}: SiteAlertProps) {
  return (
    <section
      {...attributes}
      className={mergeClasses(
        'pathable-site-alert',
        status === undefined ? undefined : `pathable-site-alert--${status}`,
        size === 'slim' ? 'pathable-site-alert--slim' : undefined,
        icon === 'no-icon' ? 'pathable-site-alert--no-icon' : undefined,
        headingVariant === 'no-heading'
          ? 'pathable-site-alert--no-heading'
          : undefined,
        className,
      )}
    >
      <AlertBox
        as="div"
        className={alertClassName}
        heading={heading}
        headingLevel={headingLevel}
        headingClassName={headingClassName}
        bodyClassName={bodyClassName}
      >
        {list === undefined ? (
          <p className={mergeClasses('pathable-alert__text', textClassName)}>
            {children}
          </p>
        ) : (
          list
        )}
      </AlertBox>
    </section>
  )
}
