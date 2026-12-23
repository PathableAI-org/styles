import type { HTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/icon-list.css'
import { Icon } from '../Icon/index.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The size axis of the Icon list component page. */
export type IconListSize = 'default' | 'size-lg'

/** The heading levels a title can take. */
export type IconListHeadingLevel = 2 | 3 | 4 | 5 | 6

type IconListItemBase = {
  /** The name of the sprite symbol shown beside the text. */
  icon: string
  /** The text beside the icon: plain text, a `<strong>` lead-in or paragraphs. */
  content: ReactNode
  /** Utility classes on the `<li>`. */
  className?: string
  /** Utility classes on the icon's wrapper. Set `color` here to colour it. */
  iconClassName?: string
  /** Utility classes on the content block. */
  contentClassName?: string
}

/** An item without a title. */
export type IconListPlainItem = IconListItemBase & {
  title?: never
  titleClassName?: never
}

/** An item with a title, rendered as a heading above the content. */
export type IconListTitledItem = IconListItemBase & {
  /** The title text. */
  title: ReactNode
  /** Utility classes on the title heading. */
  titleClassName?: string
}

export type IconListItem = IconListPlainItem | IconListTitledItem

type IconListBaseProps = Omit<
  HTMLAttributes<HTMLUListElement>,
  'children' | 'role' | 'aria-label' | 'dangerouslySetInnerHTML'
> & {
  /** The name of the list. Required: the list adds no name of its own. */
  'aria-label': string
  /** The size modifier. */
  size?: IconListSize
  /** The URL the sprite is served from. Defaults to Icon's own default. */
  sprite?: string
  /** Refused: the items render the list's content. */
  dangerouslySetInnerHTML?: never
  ref?: Ref<HTMLUListElement>
}

export type IconListProps = IconListBaseProps &
  (
    | {
        /** The items, top first. At least one. */
        items: readonly [IconListPlainItem, ...IconListPlainItem[]]
        headingLevel?: never
      }
    | {
        /** The items, top first. At least one; each may have a title. */
        items: readonly [IconListItem, ...IconListItem[]]
        /** The heading level of every title, chosen for the page outline. */
        headingLevel: IconListHeadingLevel
      }
  )

/**
 * A list whose items each start with a hidden icon beside a block of text.
 * Other `<ul>` attributes pass through, except `role`, which is always
 * `list`, and `dangerouslySetInnerHTML`, which is not accepted; `className`
 * is added after the component classes.
 */
export function IconList({
  items,
  headingLevel,
  size,
  sprite,
  className,
  dangerouslySetInnerHTML: _dangerouslySetInnerHTML,
  ...attributes
}: IconListProps) {
  const Heading = `h${String(headingLevel ?? 2)}` as `h${IconListHeadingLevel}`

  return (
    <ul
      {...attributes}
      role="list"
      className={mergeClasses(
        'pathable-icon-list',
        size === 'size-lg' ? 'pathable-icon-list--size-lg' : undefined,
        className,
      )}
    >
      {items.map((item: IconListItem, index) => (
        <li
          key={index}
          className={mergeClasses('pathable-icon-list__item', item.className)}
        >
          <div
            className={mergeClasses(
              'pathable-icon-list__icon',
              item.iconClassName,
            )}
          >
            <Icon
              name={item.icon}
              {...(sprite === undefined ? {} : { sprite })}
            />
          </div>
          <div
            className={mergeClasses(
              'pathable-icon-list__content',
              item.contentClassName,
            )}
          >
            {item.title === undefined ||
            item.title === null ||
            item.title === false ||
            item.title === '' ? null : (
              <Heading
                className={mergeClasses(
                  'pathable-icon-list__title',
                  item.titleClassName,
                )}
              >
                {item.title}
              </Heading>
            )}
            {item.content}
          </div>
        </li>
      ))}
    </ul>
  )
}
