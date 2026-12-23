import type { OlHTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/process-list.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The heading level of each step title; `p` is a title that is not a heading. */
export type ProcessListHeadingLevel = 2 | 3 | 4 | 5 | 6 | 'p'

/** One step of the list. */
export type ProcessListItem = {
  /** The step's title text. The stylesheet draws the number; do not add it. */
  heading: ReactNode
  /** The content after the heading. Omit it for a title-only step. */
  description?: ReactNode
  /** Utility classes on the `<li>`. */
  className?: string
  /** Utility classes on the heading element. */
  headingClassName?: string
}

export type ProcessListProps = Omit<
  OlHTMLAttributes<HTMLOListElement>,
  'children' | 'start' | 'reversed' | 'type' | 'dangerouslySetInnerHTML'
> & {
  /** The steps, top step first. At least one. */
  items: readonly [ProcessListItem, ...ProcessListItem[]]
  /** The heading level of every step title, chosen for the page outline. */
  headingLevel: ProcessListHeadingLevel
  /** Refused: the steps render the list's content. */
  dangerouslySetInnerHTML?: never
  ref?: Ref<HTMLOListElement>
}

/**
 * A numbered sequence of steps joined by a vertical line. Other `<ol>`
 * attributes pass through, except `start`, `reversed` and `type`, because the
 * stylesheet draws the numbers, always from 1, and `dangerouslySetInnerHTML`,
 * which is not accepted.
 */
export function ProcessList({
  items,
  headingLevel,
  className,
  dangerouslySetInnerHTML: _dangerouslySetInnerHTML,
  ...attributes
}: ProcessListProps) {
  const Heading =
    headingLevel === 'p'
      ? 'p'
      : (`h${String(headingLevel)}` as `h${Exclude<typeof headingLevel, 'p'>}`)

  return (
    <ol
      {...attributes}
      className={mergeClasses('pathable-process-list', className)}
    >
      {items.map((item, index) => (
        <li
          key={index}
          className={mergeClasses(
            'pathable-process-list__item',
            item.className,
          )}
        >
          <Heading
            className={mergeClasses(
              'pathable-process-list__heading',
              item.headingClassName,
            )}
          >
            {item.heading}
          </Heading>
          {item.description}
        </li>
      ))}
    </ol>
  )
}
