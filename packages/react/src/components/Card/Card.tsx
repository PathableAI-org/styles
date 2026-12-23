import { createElement } from 'react'
import type { LiHTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/card.css'
// The on-dark-background example renders the styles-only
// `pathable-dark-background` container, which has no React component.
import '@pathableai/styles/css/dark-background.css'
// The examples put a `pathable-sr-only` span in the footer action; it has no
// React component.
import '@pathableai/styles/css/sr-only.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The layout axis of the Card component page. */
export type CardLayout = 'default' | 'flag'

/** The header axis of the Card component page. */
export type CardHeader = 'default' | 'header-first'

/** The media-side axis of the Card component page. */
export type CardMediaSide = 'default' | 'media-right'

/** Where the image sits: across the card, inside its padding or over the border. */
export type CardMediaPlacement = 'default' | 'inset' | 'exdent'

/** The heading levels the heading can take. */
export type CardHeadingLevel = 2 | 3 | 4 | 5 | 6

type CardBaseProps = Omit<LiHTMLAttributes<HTMLLIElement>, 'children'> & {
  /** The header axis: `header-first` keeps the heading above the image. */
  header?: CardHeader
  /** The heading, rendered in the header. */
  heading: ReactNode
  /** The heading level, chosen for the page outline. */
  headingLevel: CardHeadingLevel
  /** Adds the exdent modifier to the header, body and footer. */
  exdentParts?: boolean
  /** The body content, rendered inside the body. */
  children?: ReactNode
  /** The action, rendered in the footer. Omitted, there is no footer. */
  footer?: ReactNode
  /** Utility classes on the container. */
  containerClassName?: string
  /** Utility classes on the header. */
  headerClassName?: string
  /** Utility classes on the heading. */
  headingClassName?: string
  /** Utility classes on the body. */
  bodyClassName?: string
  /** Utility classes on the footer. */
  footerClassName?: string
  ref?: Ref<HTMLLIElement>
}

type CardLayoutProps =
  | {
      /** The layout axis. Omitted, the parts stack in one column. */
      layout?: 'default'
      /** The media side applies to a flag card only. */
      mediaSide?: 'default'
    }
  | {
      /** A flag card puts the image in a column beside the text. */
      layout: 'flag'
      /** The side the flag image is on. */
      mediaSide?: CardMediaSide
    }

type CardMediaProps =
  | {
      media?: never
      mediaPlacement?: never
      mediaClassName?: never
      imgClassName?: never
    }
  | {
      /** The image, such as `<img src="..." alt="" />`. */
      media: ReactNode
      /** The image across the card, inside its padding or over the border. */
      mediaPlacement?: CardMediaPlacement
      /** Utility classes on the media. */
      mediaClassName?: string
      /** Utility classes on the image box. */
      imgClassName?: string
    }

export type CardProps = CardBaseProps & CardLayoutProps & CardMediaProps

const hasContent = (node: ReactNode) =>
  node !== undefined && node !== null && node !== false && node !== ''

/**
 * One item of a card group, rendered as a list item that holds the bordered
 * container with a header, an optional image, a body and an optional footer.
 * Put it in a `CardGroup`. `ref` and native attributes go to the list item;
 * `className` is added after the component classes.
 */
export function Card({
  layout,
  header,
  mediaSide,
  heading,
  headingLevel,
  media,
  mediaPlacement,
  exdentParts,
  footer,
  containerClassName,
  headerClassName,
  headingClassName,
  mediaClassName,
  imgClassName,
  bodyClassName,
  footerClassName,
  className,
  children,
  ...attributes
}: CardProps) {
  const exdent = (part: string) =>
    exdentParts ? `pathable-card__${part}--exdent` : undefined
  return (
    <li
      {...attributes}
      className={mergeClasses(
        'pathable-card',
        layout === 'flag' ? 'pathable-card--flag' : undefined,
        header === 'header-first' ? 'pathable-card--header-first' : undefined,
        mediaSide === 'media-right' ? 'pathable-card--media-right' : undefined,
        className,
      )}
    >
      <div
        className={mergeClasses('pathable-card__container', containerClassName)}
      >
        <div
          className={mergeClasses(
            'pathable-card__header',
            exdent('header'),
            headerClassName,
          )}
        >
          {createElement(
            `h${String(headingLevel)}`,
            {
              className: mergeClasses(
                'pathable-card__heading',
                headingClassName,
              ),
            },
            heading,
          )}
        </div>
        {hasContent(media) ? (
          <div
            className={mergeClasses(
              'pathable-card__media',
              mediaPlacement === 'inset' || mediaPlacement === 'exdent'
                ? `pathable-card__media--${mediaPlacement}`
                : undefined,
              mediaClassName,
            )}
          >
            <div className={mergeClasses('pathable-card__img', imgClassName)}>
              {media}
            </div>
          </div>
        ) : null}
        <div
          className={mergeClasses(
            'pathable-card__body',
            exdent('body'),
            bodyClassName,
          )}
        >
          {children}
        </div>
        {hasContent(footer) ? (
          <div
            className={mergeClasses(
              'pathable-card__footer',
              exdent('footer'),
              footerClassName,
            )}
          >
            {footer}
          </div>
        ) : null}
      </div>
    </li>
  )
}
