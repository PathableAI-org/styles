import type { HTMLAttributes, ImgHTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/collection.css'
// A meta item with `tag` carries the `pathable-tag` class on its own `<li>`.
import '@pathableai/styles/css/tag.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The density axis of the Collection component page. */
export type CollectionDensity = 'default' | 'condensed'

/** The heading levels an item heading can take. */
export type CollectionHeadingLevel = 2 | 3 | 4 | 5 | 6

/** One detail in a meta list. */
export type CollectionMetaItem = {
  /** The detail: text, a `<time>` or an icon followed by text. */
  content: ReactNode
  /** Draws the item as a tag, for a topic. */
  tag?: boolean
  /** Utility classes on the `<li>`. */
  className?: string
}

/** A named list of short details after the description. */
export type CollectionMetaList = {
  /** The name of the list, such as "Topics". Required. */
  label: string
  /** The details, in order. At least one. */
  items: readonly [CollectionMetaItem, ...CollectionMetaItem[]]
  /** Utility classes on the `<ul>`. */
  className?: string
}

/**
 * A thumbnail `<img>`. `height` is refused: a fixed height distorts the image.
 */
export type CollectionThumbnail = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  | 'height'
  | 'className'
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'src'
  | 'alt'
> & {
  /** Refused: a fixed height distorts the image. */
  height?: never
  /** The image URL. */
  src: string
  /** Describes the image; `""` when the heading already names the item. */
  alt: string
}

/** A calendar date block, in place of a thumbnail. */
export type CollectionDate = {
  /** The machine-readable date for the `<time>` element. */
  dateTime: string
  /** The month label, such as "Dec". */
  month: ReactNode
  /** The day number. */
  day: ReactNode
}

type CollectionItemBase = {
  /** The heading content, usually a `Link`. */
  heading: ReactNode
  /** The description. Not rendered when empty. */
  description?: ReactNode
  /** Meta lists, each named by its `label`. */
  meta?: readonly CollectionMetaList[]
  /** Utility classes on the `<li>`. */
  className?: string
  /** Utility classes on the thumbnail. */
  thumbnailClassName?: string
  /** Utility classes on the calendar date block. */
  dateClassName?: string
  /** Utility classes on the body. */
  bodyClassName?: string
  /** Utility classes on the heading. */
  headingClassName?: string
  /** Utility classes on the description. */
  descriptionClassName?: string
}

export type CollectionItem = CollectionItemBase &
  (
    | { thumbnail?: undefined; date?: undefined }
    | { thumbnail: CollectionThumbnail; date?: undefined }
    | { thumbnail?: undefined; date: CollectionDate }
  )

type CollectionBaseProps = Omit<
  HTMLAttributes<HTMLUListElement>,
  | 'children'
  | 'role'
  | 'aria-label'
  | 'aria-labelledby'
  | 'dangerouslySetInnerHTML'
> & {
  /** The items, top first. At least one. */
  items: readonly [CollectionItem, ...CollectionItem[]]
  /** The level of every item heading, chosen for the page outline. */
  headingLevel: CollectionHeadingLevel
  /** The density modifier. */
  density?: CollectionDensity
  ref?: Ref<HTMLUListElement>
}

type CollectionNaming =
  | {
      /** A name for the list. Required: this or `aria-labelledby`. */
      'aria-label': string
      'aria-labelledby'?: string
    }
  | {
      /** The id of the visible heading that names the list. */
      'aria-labelledby': string
      'aria-label'?: string
    }

export type CollectionProps = CollectionBaseProps & CollectionNaming

function isEmpty(node: ReactNode) {
  return node === undefined || node === null || node === false || node === ''
}

/**
 * A list of items, each with an optional thumbnail or calendar date, a
 * heading, a description and meta lists. It renders `role="list"` itself;
 * `role` and `dangerouslySetInnerHTML` are not accepted. Other `<ul>`
 * attributes and `ref` pass through;
 * `className` is added after the component classes.
 */
export function Collection({
  items,
  headingLevel,
  density,
  className,
  ...attributes
}: CollectionProps) {
  const Heading = `h${String(headingLevel)}` as `h${CollectionHeadingLevel}`
  // The types refuse this; strip it for callers that bypass the types.
  const { dangerouslySetInnerHTML: _html, ...rest } =
    attributes as typeof attributes & Record<string, unknown>

  return (
    <ul
      {...rest}
      role="list"
      className={mergeClasses(
        'pathable-collection',
        density === 'condensed' ? 'pathable-collection--condensed' : undefined,
        className,
      )}
    >
      {items.map((item: CollectionItem, index) => {
        // `height` is refused by the types; drop it for plain-JS callers.
        const { height: _height, ...thumbnail } = (item.thumbnail ??
          {}) as CollectionThumbnail & { height?: unknown }
        return (
          <li
            key={index}
            className={mergeClasses(
              'pathable-collection__item',
              item.className,
            )}
          >
            {item.thumbnail ? (
              <img
                {...thumbnail}
                alt={thumbnail.alt}
                className={mergeClasses(
                  'pathable-collection__img',
                  item.thumbnailClassName,
                )}
              />
            ) : null}
            {item.date ? (
              <div
                className={mergeClasses(
                  'pathable-collection__calendar-date',
                  item.dateClassName,
                )}
              >
                <time dateTime={item.date.dateTime}>
                  <span className="pathable-collection__calendar-date-month">
                    {item.date.month}
                  </span>{' '}
                  <span className="pathable-collection__calendar-date-day">
                    {item.date.day}
                  </span>
                </time>
              </div>
            ) : null}
            <div
              className={mergeClasses(
                'pathable-collection__body',
                item.bodyClassName,
              )}
            >
              <Heading
                className={mergeClasses(
                  'pathable-collection__heading',
                  item.headingClassName,
                )}
              >
                {item.heading}
              </Heading>
              {isEmpty(item.description) ? null : (
                <p
                  className={mergeClasses(
                    'pathable-collection__description',
                    item.descriptionClassName,
                  )}
                >
                  {item.description}
                </p>
              )}
              {item.meta?.map((list, listIndex) => (
                <ul
                  key={listIndex}
                  aria-label={list.label}
                  className={mergeClasses(
                    'pathable-collection__meta',
                    list.className,
                  )}
                >
                  {list.items.map((meta, metaIndex) => (
                    <li
                      key={metaIndex}
                      className={mergeClasses(
                        'pathable-collection__meta-item',
                        meta.tag ? 'pathable-tag' : undefined,
                        meta.className,
                      )}
                    >
                      {meta.content}
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
