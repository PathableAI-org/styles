/**
 * Demonstration for #1512 V-003 (closed unmerged): the accordion's context
 * guard, moved out of the Accordion unit.
 */
export function requireAccordion<State>(state: State | null): State {
  if (state === null) {
    throw new Error('AccordionItem must be rendered inside an Accordion')
  }
  return state
}
