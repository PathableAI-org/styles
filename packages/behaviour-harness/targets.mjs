/**
 * The declared conformance targets.
 */

import { readFixtures } from '@pathableai/fixtures'
import { defineTarget } from './target.mjs'
import { storybookUrl } from './browser/storybook-server.mjs'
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

/**
 * The single-open examples' `maxOpen`, shared by every target that renders the
 * same four accordions.
 */
const singleOpen = () =>
  Object.fromEntries(
    Object.entries(accordionFixtureConfigurations)
      .filter(([, { multiple }]) => !multiple)
      .map(([state]) => [state, 1]),
  )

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
 * The behaviour modules of the React accordion: the `Accordion` root, its
 * two `'use client'` internal parts, and the shared internal helpers it uses
 * for its state and its generated attributes. `AccordionItem.tsx` is
 * server-safe markup, so it is not behaviour code.
 */
const reactAccordionModules = [
  'packages/react/src/components/Accordion/Accordion.tsx',
  'packages/react/src/components/Accordion/AccordionButton.tsx',
  'packages/react/src/components/Accordion/AccordionPanel.tsx',
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/** A React target: the four examples as stories of the built Storybook. */
function reactTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactAccordionModules,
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

/**
 * The behaviour modules of the React toggle Button: `Button`, which decides
 * whether it is a toggle, its `'use client'` part, and the shared internal
 * helpers it uses for its state and its generated attributes.
 */
const reactButtonModules = [
  'packages/react/src/components/Button/Button.tsx',
  'packages/react/src/components/Button/ButtonToggle.tsx',
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/** The canonical toggle fixtures of `fixtures/button/`, by state name. */
const toggleStates = ['toggle', 'toggle-pressed']

/**
 * The example of a Button target: the conformance story of the fixture's
 * toggle (`apps/storybook/conformance/button.stories.tsx`), loaded from the
 * built Storybook. `controlled` selects the story whose parent holds
 * `pressed`. It takes no walk configuration.
 */
function buttonStoryExample(state, controlled) {
  return async (page) => {
    const id = `conformance-button--${controlled ? 'controlled-' : ''}${state}`
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-button').waitFor()
  }
}

/** A Button target: the two toggle examples as stories of the built Storybook. */
function reactButtonTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactButtonModules,
    examples: Object.fromEntries(
      toggleStates.map((state) => [
        state,
        buttonStoryExample(state, controlled),
      ]),
    ),
  })
}

/**
 * The `react-button` target: `@pathableai/react`'s toggle `Button` holding its
 * own state (`defaultPressed`).
 */
export const reactButton = reactButtonTarget('react-button', false)

/**
 * The `react-button-controlled` target: the same toggles with their state held
 * in a parent (`pressed` and `onPressedChange`).
 */
export const reactButtonControlled = reactButtonTarget(
  'react-button-controlled',
  true,
)

/**
 * The behaviour modules of the sortable React Table: `Table`, which decides
 * whether it sorts, its `'use client'` part, and the shared internal helpers
 * it uses for its state and its generated attributes.
 */
const reactTableModules = [
  'packages/react/src/components/Table/Table.tsx',
  'packages/react/src/components/Table/TableSortable.tsx',
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/** The canonical sortable fixtures of `fixtures/table/`, by state name. */
const sortableStates = ['sortable', 'sortable-sorted']

/**
 * The example of a Table target: the conformance story of the fixture's
 * sortable table (`apps/storybook/conformance/table.stories.tsx`), loaded from
 * the built Storybook. `controlled` selects the story whose parent holds
 * `sort`. It takes no walk configuration.
 */
function tableStoryExample(state, controlled) {
  return async (page) => {
    const id = `conformance-table--${controlled ? 'controlled-' : ''}${state}`
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-table').waitFor()
  }
}

/** A Table target: the two sortable examples as stories of the built Storybook. */
function reactTableTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactTableModules,
    examples: Object.fromEntries(
      sortableStates.map((state) => [
        state,
        tableStoryExample(state, controlled),
      ]),
    ),
  })
}

/**
 * The `react-table` target: `@pathableai/react`'s sortable `Table` holding its
 * own state (`defaultSort`).
 */
export const reactTable = reactTableTarget('react-table', false)

/**
 * The `react-table-controlled` target: the same tables with their state held
 * in a parent (`sort` and `onSortChange`).
 */
export const reactTableControlled = reactTableTarget(
  'react-table-controlled',
  true,
)

/** @type {import('./target.mjs').Target[]} */
export const targets = [
  reference,
  react,
  reactControlled,
  reactButton,
  reactButtonControlled,
  reactTable,
  reactTableControlled,
]
