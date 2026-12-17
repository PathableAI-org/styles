'use client'

import { use, type ReactNode } from 'react'
import { AccordionContext } from './Accordion.js'

type AccordionPanelProps = {
  /** The section's ID, which the button's `aria-controls` names. */
  id: string
  /** The panel content, rendered on the server and passed through. */
  children: ReactNode
}

/**
 * Internal client part of `AccordionItem`, never exported from the package:
 * the panel wrapper, hidden while its section is collapsed.
 */
export function AccordionPanel({ id, children }: AccordionPanelProps) {
  const accordion = use(AccordionContext)
  if (accordion === null) {
    throw new Error('AccordionItem must be rendered inside an Accordion')
  }
  return (
    <div
      id={id}
      className="pathable-accordion__content"
      hidden={!accordion.isExpanded(id)}
    >
      {children}
    </div>
  )
}
