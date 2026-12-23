/**
 * The reference conformance target.
 */

import { readFixtures } from '@pathableai/fixtures'
import { defineTarget } from '../target.mjs'
import {
  renderAccordionDocument,
  renderReferenceAccordion,
} from '../reference/accordion.mjs'
import { accordionFixtureConfigurations, singleOpen } from './accordion.mjs'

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
  configurable: true,
  examples: Object.fromEntries(
    Object.keys(accordionFixtureConfigurations).map((state) => [
      state,
      fixtureExample(state, fixtures),
    ]),
  ),
  maxOpen: singleOpen(),
})

/** @type {import('../target.mjs').Target[]} */
export const targets = [reference]
