import type { ReactNode } from 'react'
import type { RefuseGenerated } from '../../internal/generated-attributes/generated-attributes.js'
import { AccordionButton } from './AccordionButton.js'
import { AccordionPanel } from './AccordionPanel.js'

export type AccordionItemProps = RefuseGenerated<
  'aria-expanded' | 'aria-controls' | 'hidden'
> & {
  /**
   * The section's ID, unique on the page. It is the panel's `id`, which the
   * button's `aria-controls` names, and the value the state props use.
   */
  id: string
  /** The heading text. */
  heading: ReactNode
  /** The panel content. */
  children: ReactNode
}

/**
 * One section of an `Accordion`: a heading with a button, and the panel it
 * shows or hides. It is server-safe: the heading and panel content render on
 * the server, and only the two internal parts that render the button's state
 * and the panel's visibility are client code. Attributes it generates are
 * never taken from props.
 */
export function AccordionItem({ id, heading, children }: AccordionItemProps) {
  return (
    <>
      <AccordionButton id={id}>{heading}</AccordionButton>
      <AccordionPanel id={id}>{children}</AccordionPanel>
    </>
  )
}
