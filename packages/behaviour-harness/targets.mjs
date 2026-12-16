/**
 * The declared conformance targets.
 */

import { defineTarget } from './target.mjs'
import { renderReferenceAccordion } from './reference/accordion.mjs'

/**
 * The reference target: the harness's own accordion markup with the built
 * CSS and the reference toggle behaviour (`reference/accordion.mjs`). It ships
 * in no package. Each example renders three panels, all collapsed, unless a
 * walk passes a configuration (`panels`, `open`); the example fixes the mode.
 */
export const reference = defineTarget({
  name: 'reference',
  examples: {
    Accordion: (page, options = {}) =>
      renderReferenceAccordion(page, { ...options, multiple: false }),
    'Multiselectable accordion': (page, options = {}) =>
      renderReferenceAccordion(page, { ...options, multiple: true }),
  },
  maxOpen: { Accordion: 1 },
})

/** @type {import('./target.mjs').Target[]} */
export const targets = [reference]
