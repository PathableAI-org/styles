'use client'

import { use, type ReactNode } from 'react'
import { requireAccordion } from '../../internal/accordion/require-accordion.js'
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
  const accordion = requireAccordion(use(AccordionContext))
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
