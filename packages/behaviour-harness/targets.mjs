/**
 * The declared conformance targets.
 */

import { readFixtures } from '@pathableai/fixtures'
import { defineTarget } from './target.mjs'
import {
  renderAccordionDocument,
  renderReferenceAccordion,
} from './reference/accordion.mjs'

/**
 * The configuration of each canonical accordion fixture, by its state name:
 * the mode and border its example fixes, and the panels and open sections its
 * markup draws. `reference.test.mjs` checks that the generated markup for each
 * configuration matches its fixture.
 */
export const accordionFixtureConfigurations = {
  default: { panels: 3, open: [1], multiple: false, bordered: false },
  'all-collapsed': { panels: 3, open: [], multiple: false, bordered: false },
  'multiple-open': { panels: 3, open: [1, 2], multiple: true, bordered: false },
  bordered: { panels: 3, open: [1], multiple: false, bordered: true },
}

/** The canonical accordion fixtures, by state name, read once. */
function accordionFixtures() {
  const [record] = readFixtures(undefined, { folders: ['accordion'] })
  return record.fixtures
}

/**
 * The example named after a canonical fixture: with no options it renders the
 * fixture's markup; given a walk configuration (`panels`, `open`) it renders
 * the generated markup in the example's mode and border.
 */
function fixtureExample(state, fixtures) {
  const fixture = fixtures.get(state)
  if (!fixture) {
    throw new Error(`no canonical accordion fixture is named "${state}"`)
  }
  const { multiple, bordered } = accordionFixtureConfigurations[state]
  return async (page, options) => {
    if (options === undefined) {
      await renderAccordionDocument(page, fixture.html)
    } else {
      await renderReferenceAccordion(page, { ...options, multiple, bordered })
    }
  }
}

const fixtures = accordionFixtures()

/**
 * The reference target: the reference toggle behaviour with the built CSS
 * (`reference/accordion.mjs`). It ships in no package. Each example is named
 * after a canonical accordion fixture and renders it by default; a walk that
 * passes a configuration gets the generated markup in that example's mode.
 */
export const reference = defineTarget({
  name: 'reference',
  examples: Object.fromEntries(
    Object.keys(accordionFixtureConfigurations).map((state) => [
      state,
      fixtureExample(state, fixtures),
    ]),
  ),
  maxOpen: Object.fromEntries(
    Object.entries(accordionFixtureConfigurations)
      .filter(([, { multiple }]) => !multiple)
      .map(([state]) => [state, 1]),
  ),
})

/** @type {import('./target.mjs').Target[]} */
export const targets = [reference]
