import { useId, type HTMLAttributes, type ReactNode, type Ref } from 'react'
// The in-page navigation's classes are internal to `@pathableai/styles`: they
// are in no CSS module or bundle, so the component imports their stylesheet
// itself.
import '@pathableai/styles/dist/internal/in-page-navigation.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import {
  InPageNavigationNav,
  type InPageNavigationSection,
} from './InPageNavigationNav.js'

export type { InPageNavigationSection }

/** The state props: uncontrolled with `defaultCurrent`, or controlled with `current`. */
type StateProps = ControllableStateProps<
  {
    /**
     * The `id` of the section whose link is current at first, when the
     * navigation holds its own state. Defaults to the first section.
     */
    defaultCurrent?: string
    /**
     * The `id` of the section whose link is current now, when the
     * application holds the state.
     */
    current?: string
    /**
     * Called with the section's `id` each time another link becomes current:
     * when the user follows a link, and when scrolling brings a section to
     * the top of the viewport.
     */
    onCurrentChange?: (current: string) => void
  },
  'defaultCurrent',
  'current',
  'onCurrentChange'
>

/** Attributes the in-page navigation generates, refused in the types. */
type Generated = 'aria-current' | 'aria-labelledby'

export type InPageNavigationProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'defaultValue' | Generated
> &
  RefuseGenerated<Generated> & {
    /**
     * The page's sections, in document order: one link for each, to the
     * element in the content whose `id` it names.
     */
    sections: readonly InPageNavigationSection[]
    /** The navigation's heading, which also names it. Defaults to "On this page". */
    heading?: string
    /**
     * The heading's ID, used as given. An empty or missing value falls back
     * to a generated ID; the navigation's `aria-labelledby` always names it.
     */
    headingId?: string
    /**
     * The page's content, rendered on the server beside the navigation. It
     * holds the elements the sections name; give each section heading
     * `tabindex="-1"` so that following its link can move focus to it.
     */
    children?: ReactNode
    /** Added after the component classes on the root element. */
    className?: string
    ref?: Ref<HTMLDivElement>
  } & StateProps

/**
 * Attributes the in-page navigation generates, dropped when a caller passes
 * them anyway despite the types.
 */
const GENERATED = ['aria-current', 'aria-labelledby'] as const

/**
 * In-page navigation: a container that holds a navigation of links to the
 * page's sections, named by its "On this page" heading, beside the page's
 * content. The link of the section being read has `aria-current="location"`.
 * It is server-safe: the content and the list of links render on the server,
 * and only the navigation (which link is current, following a link and
 * following the scroll position) is client code. It owns which link is
 * current (uncontrolled, from `defaultCurrent`) or reports each change to the
 * application that owns it (controlled, with `current` and
 * `onCurrentChange`). Attributes it generates are never taken from props.
 */
export function InPageNavigation(props: InPageNavigationProps) {
  const {
    sections,
    heading,
    headingId,
    defaultCurrent,
    current,
    onCurrentChange,
    className,
    children,
    ...rest
  } = props
  const attributes = stripGenerated(rest, GENERATED)
  const generatedId = useId()
  const titleId =
    headingId === undefined || headingId === ''
      ? `${generatedId}-title`
      : headingId

  return (
    <div
      {...attributes}
      className={mergeClasses('pathable-in-page-navigation', className)}
    >
      <InPageNavigationNav
        sections={sections}
        heading={heading ?? 'On this page'}
        headingId={titleId}
        defaultCurrent={defaultCurrent}
        current={current}
        onCurrentChange={onCurrentChange}
      />
      <div className="pathable-in-page-navigation__content">{children}</div>
    </div>
  )
}
