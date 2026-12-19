'use client'

// Demonstration change for #1523 V-004: never merged.

import { use, type ReactNode } from 'react'
import { AccordionContext, type AccordionHeadingLevel } from './Accordion.js'

type AccordionButtonProps = {
  /** The section's ID, which is the panel's ID. */
  id: string
  /** The heading content, rendered on the server and passed through. */
  children: ReactNode
}

/**
 * Internal client part of `AccordionItem`, never exported from the package:
 * the section heading at the accordion's heading level, holding the native
 * button that shows the expanded state and toggles it on activation. Enter
 * and Space activate it as for any button; it moves no focus.
 */
export function AccordionButton({ id, children }: AccordionButtonProps) {
  const accordion = use(AccordionContext)
  if (accordion === null) {
    throw new Error('AccordionItem must be rendered inside an Accordion')
  }
  const Heading =
    `h${String(accordion.headingLevel)}` as `h${AccordionHeadingLevel}`
  return (
    <Heading className="pathable-accordion__heading">
      <button
        type="button"
        className="pathable-accordion__button"
        aria-expanded={accordion.isExpanded(id)}
        aria-controls={id}
        onClick={() => {
          accordion.toggle(id)
        }}
      >
        {children}
      </button>
    </Heading>
  )
}
