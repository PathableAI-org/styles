/**
 * The conformance targets of the accordion.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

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

/**
 * The single-open examples' `maxOpen`, shared by every target that renders the
 * same four accordions.
 */
export const singleOpen = () =>
  Object.fromEntries(
    Object.entries(accordionFixtureConfigurations)
      .filter(([, { multiple }]) => !multiple)
      .map(([state]) => [state, 1]),
  )

/**
 * The example of a React target: a story of the built Storybook, loaded in
 * the page over HTTP (`pnpm --filter @pathable/storybook build`). With no
 * options it loads the story for the canonical fixture. Given a walk
 * configuration (`panels`, `open`) it loads a conformance story of the same
 * example (`apps/storybook/conformance/accordion.stories.tsx`) that takes them
 * as story args in the URL (`args=panels:3;open[0]:1`) and renders a real
 * `Accordion` in the example's mode and border. `controlled` selects the
 * stories whose parent holds the expanded state.
 */
function storyExample(state, controlled) {
  return async (page, options) => {
    const configured = options !== undefined
    const id = configured
      ? `conformance-accordion--${controlled ? 'controlled-' : ''}configured-${state}`
      : controlled
        ? `conformance-accordion--controlled-${state}`
        : `component-examples-accordion--${state}`
    const args = []
    if (configured) {
      if (options.panels !== undefined) args.push(`panels:${options.panels}`)
      for (const [index, section] of (options.open ?? []).entries()) {
        args.push(`open[${index}]:${section}`)
      }
    }
    const query = args.length > 0 ? `&args=${args.join(';')}` : ''
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}${query}`,
    )
    await page.locator('.pathable-accordion').waitFor()
  }
}

/**
 * The `'use client'` modules of the React accordion: the `Accordion` root and
 * its two internal parts.
 */
const reactAccordionClientModules = [
  'packages/react/src/components/Accordion/Accordion.tsx',
  'packages/react/src/components/Accordion/AccordionButton.tsx',
  'packages/react/src/components/Accordion/AccordionPanel.tsx',
]

/**
 * The behaviour modules of the React accordion: its client modules and the
 * shared internal helpers it uses for its state and its generated attributes.
 * `AccordionItem.tsx` is server-safe markup, so it is not behaviour code.
 */
const reactAccordionModules = [
  ...reactAccordionClientModules,
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/** A React target: the four examples as stories of the built Storybook. */
function reactTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactAccordionModules,
    clientModules: reactAccordionClientModules,
    configurable: true,
    examples: Object.fromEntries(
      Object.keys(accordionFixtureConfigurations).map((state) => [
        state,
        storyExample(state, controlled),
      ]),
    ),
    maxOpen: singleOpen(),
  })
}

/**
 * The `react` target: `@pathableai/react`'s `Accordion` holding its own state
 * (uncontrolled), as the generated stories mount it.
 */
export const react = reactTarget('react', false)

/**
 * The `react-controlled` target: the same accordions with their state held in
 * a parent (`expanded` and `onExpandedChange`).
 */
export const reactControlled = reactTarget('react-controlled', true)

/** @type {import('../target.mjs').Target[]} */
export const targets = [react, reactControlled]
