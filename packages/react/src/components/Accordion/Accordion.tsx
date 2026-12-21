'use client'

import {
  createContext,
  useCallback,
  useMemo,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react'
// The accordion's classes are internal to `@pathableai/styles`: they are in
// no CSS module or bundle, so the component imports their stylesheet itself.
import '@pathableai/styles/dist/internal/accordion.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'
import {
  useControllableState,
  type ControllableStateProps,
} from '../../internal/controllable-state/controllable-state.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'

/** The heading levels an accordion's section headings can take. */
export type AccordionHeadingLevel = 2 | 3 | 4 | 5 | 6

/**
 * Which sections are expanded, as one value of the state props: in a
 * single-open accordion one section ID or `null`, in a multiple-open accordion
 * a list of section IDs.
 */
type SingleState = string | null
type MultipleState = readonly string[]

/** The state props: uncontrolled with `defaultExpanded`, or controlled with `expanded`. */
type StateProps<State> = ControllableStateProps<
  {
    /** The sections expanded at first, when the accordion holds its own state. */
    defaultExpanded?: State
    /** The sections expanded now, when the application holds the state. */
    expanded?: State
    /** Called with the new value each time a section is expanded or collapsed. */
    onExpandedChange?: (expanded: State) => void
  },
  'defaultExpanded',
  'expanded',
  'onExpandedChange'
>

type AccordionBaseProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'defaultValue' | 'aria-expanded' | 'aria-controls' | 'hidden'
> &
  RefuseGenerated<'aria-expanded' | 'aria-controls' | 'hidden'> & {
    /** The level of every section heading, chosen for the page outline. */
    headingLevel: AccordionHeadingLevel
    /** Whether each panel has a border. */
    bordered?: boolean
    /** The sections, each an `AccordionItem`. */
    children: ReactNode
    /** Added after the component classes. */
    className?: string
    ref?: Ref<HTMLDivElement>
    /** Generated from `multiple`; never set it. */
    'data-allow-multiple'?: never
  }

export type AccordionProps = AccordionBaseProps &
  (
    | ({
        /** Whether several sections may be expanded at once. */
        multiple?: false
      } & StateProps<SingleState>)
    | ({
        /** Whether several sections may be expanded at once. */
        multiple: true
      } & StateProps<MultipleState>)
  )

/** What the internal button and panel parts read from their accordion. */
export type AccordionState = {
  headingLevel: AccordionHeadingLevel
  isExpanded: (id: string) => boolean
  toggle: (id: string) => void
}

/**
 * The state the internal parts read. It is created here, in the one client
 * module that owns the state, and never exported from the package.
 */
export const AccordionContext = createContext<AccordionState | null>(null)

/**
 * Attributes the accordion generates, dropped when a caller passes them
 * anyway. `data-allow-multiple` is always set from `multiple`, after them.
 */
const GENERATED = ['aria-expanded', 'aria-controls', 'hidden'] as const

function toList(value: SingleState | MultipleState | undefined): string[] {
  if (value === undefined || value === null) return []
  return typeof value === 'string' ? [value] : [...value]
}

/**
 * A list of sections, each a heading with a button that shows or hides a
 * panel. It owns which sections are expanded (uncontrolled, from
 * `defaultExpanded`) or reports each change to the application that owns it
 * (controlled, with `expanded` and `onExpandedChange`). A single-open
 * accordion closes the other sections when one opens.
 */
export function Accordion(props: AccordionProps) {
  const {
    headingLevel,
    bordered,
    multiple,
    defaultExpanded,
    expanded,
    onExpandedChange,
    className,
    children,
    ...rest
  } = props
  const attributes = stripGenerated(rest, GENERATED)

  const isMultiple = multiple === true
  const report = useCallback(
    (next: string[]) => {
      if (!onExpandedChange) return
      const value = isMultiple ? next : (next[0] ?? null)
      ;(onExpandedChange as (value: SingleState | MultipleState) => void)(value)
    },
    [isMultiple, onExpandedChange],
  )
  const [current, setCurrent] = useControllableState<string[]>({
    component: 'Accordion',
    prop: 'expanded',
    value: expanded === undefined ? undefined : toList(expanded),
    defaultValue: toList(defaultExpanded),
    onChange: report,
  })

  const toggle = useCallback(
    (id: string) => {
      const open = current.includes(id)
      let next: string[]
      if (isMultiple) {
        next = open ? current.filter((each) => each !== id) : [...current, id]
      } else {
        next = open ? [] : [id]
      }
      setCurrent(next)
    },
    [current, isMultiple, setCurrent],
  )

  const state = useMemo<AccordionState>(
    () => ({
      headingLevel,
      isExpanded: (id) => current.includes(id),
      toggle,
    }),
    [headingLevel, current, toggle],
  )

  return (
    <AccordionContext value={state}>
      <div
        {...attributes}
        className={mergeClasses(
          'pathable-accordion',
          bordered ? 'pathable-accordion--bordered' : undefined,
          className,
        )}
        data-allow-multiple={isMultiple ? '' : undefined}
      >
        {children}
      </div>
    </AccordionContext>
  )
}
