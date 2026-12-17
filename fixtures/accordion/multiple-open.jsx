import { Accordion, AccordionItem } from '@pathableai/react'

;<Accordion
  headingLevel={3}
  multiple
  defaultExpanded={[
    'accordion-multiple-eligibility',
    'accordion-multiple-documents',
  ]}
>
  <AccordionItem id="accordion-multiple-eligibility" heading="Eligibility">
    <p>
      You can apply if you live in the service area and your household income is
      below the program limit.
    </p>
  </AccordionItem>
  <AccordionItem id="accordion-multiple-documents" heading="Documents to bring">
    <p>
      Bring photo identification, proof of address and your most recent benefits
      letter.
    </p>
  </AccordionItem>
  <AccordionItem
    id="accordion-multiple-appeals"
    heading="How to appeal a decision"
  >
    <p>
      You have 30 days from the date on your decision letter to ask for a
      review.
    </p>
  </AccordionItem>
</Accordion>
