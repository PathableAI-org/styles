import { createElement, useId } from 'react'
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/summary-box.css'
// The following-content example renders the styles-only `pathable-paragraph`
// before the box; it has no React component.
import '@pathableai/styles/css/paragraph.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The heading levels the heading can take. */
export type SummaryBoxHeadingLevel = 2 | 3 | 4 | 5 | 6

export type SummaryBoxProps = Omit<
  HTMLAttributes<HTMLElement>,
  'aria-labelledby' | 'children' | 'dangerouslySetInnerHTML'
> & {
  /** The heading, which names the region. */
  heading: ReactNode
  /** The heading level, chosen for the page outline. */
  headingLevel: SummaryBoxHeadingLevel
  /** The heading's ID, used as given. Generated when left out. */
  headingId?: string
  /** The text: a `List`, paragraphs or plain text. */
  children?: ReactNode
  /** Utility classes on the body. */
  bodyClassName?: string
  /** Utility classes on the heading. */
  headingClassName?: string
  /** Utility classes on the text. */
  textClassName?: string
  ref?: Ref<HTMLElement>
}

/**
 * A bordered box with a heading and a short body, rendered as a `<section>`
 * named by its heading. The component generates the heading's ID and wires
 * `aria-labelledby`, which it refuses in props. `ref` and native attributes go
 * to the section; `className` is added after the component class.
 */
export function SummaryBox({
  heading,
  headingLevel,
  headingId,
  bodyClassName,
  headingClassName,
  textClassName,
  className,
  children,
  ...attributes
}: SummaryBoxProps) {
  const generatedId = useId()
  const id = headingId || generatedId
  // The types refuse these; strip them for callers that bypass the types.
  const {
    'aria-labelledby': _labelledBy,
    dangerouslySetInnerHTML: _html,
    ...rest
  } = attributes as typeof attributes & Record<string, unknown>
  return (
    <section
      {...rest}
      className={mergeClasses('pathable-summary-box', className)}
      aria-labelledby={id}
    >
      <div
        className={mergeClasses('pathable-summary-box__body', bodyClassName)}
      >
        {createElement(
          `h${String(headingLevel)}`,
          {
            className: mergeClasses(
              'pathable-summary-box__heading',
              headingClassName,
            ),
            id,
          },
          heading,
        )}
        <div
          className={mergeClasses('pathable-summary-box__text', textClassName)}
        >
          {children}
        </div>
      </div>
    </section>
  )
}
