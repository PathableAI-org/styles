/**
 * The harness's self-test target: the generated reference accordion markup
 * (`reference/accordion.mjs`) with the reference behaviour, under the example
 * names the harness's own browser tests use. The repository specification runs
 * on the declared reference target (`targets/reference.mjs`), whose examples are the
 * canonical fixtures; these tests exercise the harness itself.
 */

import { renderReferenceAccordion } from '../reference/accordion.mjs'
import { defineTarget } from '../target.mjs'

export const selfTest = defineTarget({
  name: 'reference',
  configurable: true,
  examples: {
    Accordion: (page, options = {}) =>
      renderReferenceAccordion(page, { ...options, multiple: false }),
    'Multiselectable accordion': (page, options = {}) =>
      renderReferenceAccordion(page, { ...options, multiple: true }),
  },
  maxOpen: { Accordion: 1 },
})
