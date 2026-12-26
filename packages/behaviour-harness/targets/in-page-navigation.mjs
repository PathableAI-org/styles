/**
 * The conformance targets of the in-page navigation.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React in-page navigation: its navigation. */
const reactClientModules = [
  'packages/react/src/components/InPageNavigation/InPageNavigationNav.tsx',
]

/**
 * The behaviour modules of the React in-page navigation: `InPageNavigation`,
 * which decides the heading's ID and strips the generated attributes, its
 * `'use client'` part, and the shared internal helpers it uses for its state
 * and its generated attributes.
 */
const reactModules = [
  'packages/react/src/components/InPageNavigation/InPageNavigation.tsx',
  ...reactClientModules,
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/** The canonical fixtures of `fixtures/in-page-navigation/`, by state name. */
const states = ['default', 'nested']

/**
 * The example of an in-page navigation target: the conformance story of the
 * fixture (`apps/storybook/conformance/in-page-navigation.stories.tsx`), loaded
 * from the built Storybook. `controlled` selects the story whose parent holds
 * `current`. It takes no walk configuration.
 */
function storyExample(state, controlled) {
  return async (page) => {
    const id = `conformance-in-page-navigation--${controlled ? 'controlled-' : ''}${state}`
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-in-page-navigation').waitFor()
  }
}

/** An in-page navigation target: the two examples as stories. */
function reactTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactModules,
    clientModules: reactClientModules,
    examples: Object.fromEntries(
      states.map((state) => [state, storyExample(state, controlled)]),
    ),
  })
}

/**
 * The `react-in-page-navigation` target: `@pathableai/react`'s
 * `InPageNavigation` holding its own state.
 */
export const reactInPageNavigation = reactTarget(
  'react-in-page-navigation',
  false,
)

/**
 * The `react-in-page-navigation-controlled` target: the same navigations with
 * their state held in a parent (`current` and `onCurrentChange`).
 */
export const reactInPageNavigationControlled = reactTarget(
  'react-in-page-navigation-controlled',
  true,
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactInPageNavigation, reactInPageNavigationControlled]
