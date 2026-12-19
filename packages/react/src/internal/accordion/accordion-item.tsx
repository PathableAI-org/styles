import { use } from 'react'
import { AccordionButton } from '../../components/Accordion/AccordionButton.js'
import { AccordionContext } from '../../components/Accordion/Accordion.js'
import { AccordionPanel } from '../../components/Accordion/AccordionPanel.js'
import type { AccordionItemProps } from '../../components/Accordion/AccordionItem.js'
import { requireAccordion } from './require-accordion.js'

/**
 * Demonstration for #1512 V-003 (closed unmerged): `AccordionItem`, moved out
 * of the Accordion unit, checking for its accordion before it renders the
 * unit's button and panel.
 */
export function AccordionItem({ id, heading, children }: AccordionItemProps) {
  requireAccordion(use(AccordionContext))
  return (
    <>
      <AccordionButton id={id}>{heading}</AccordionButton>
      <AccordionPanel id={id}>{children}</AccordionPanel>
    </>
  )
}
