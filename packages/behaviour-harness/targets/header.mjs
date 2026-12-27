/**
 * The conformance targets of the header.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React header: its markup and behaviour. */
const reactHeaderClientModules = [
  'packages/react/src/components/Header/HeaderClient.tsx',
]

/**
 * The behaviour modules of the React header: `Header`, which drops the
 * generated attributes, its `'use client'` part, and the shared internal
 * helpers they use for the state and the generated attributes.
 */
const reactHeaderModules = [
  'packages/react/src/components/Header/Header.tsx',
  ...reactHeaderClientModules,
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/**
 * An example of a header target: the conformance story of the example
 * (`apps/storybook/conformance/header.stories.tsx`), loaded from the built
 * Storybook. `controlled` selects the story whose parent holds both states.
 * It takes no walk configuration.
 */
function headerStoryExample(example, controlled) {
  return async (page) => {
    const id = `conformance-header--${controlled ? 'controlled-' : ''}${example}`
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-header').waitFor()
  }
}

/** A header target: the examples as stories of the built Storybook. */
function reactHeaderTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    shards: 2,
    modules: reactHeaderModules,
    clientModules: reactHeaderClientModules,
    examples: Object.fromEntries(
      ['basic', 'extended', 'megamenu', 'two-submenus'].map((example) => [
        example,
        headerStoryExample(example, controlled),
      ]),
    ),
  })
}

/**
 * The `react-header` target: `@pathableai/react`'s `Header` holding its own
 * state (`defaultOpenSubmenu`, `defaultMenuOpen`).
 */
export const reactHeader = reactHeaderTarget('react-header', false)

/**
 * The `react-header-controlled` target: the same header with both states held
 * in a parent (`openSubmenu` and `menuOpen`).
 */
export const reactHeaderControlled = reactHeaderTarget(
  'react-header-controlled',
  true,
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactHeader, reactHeaderControlled]
