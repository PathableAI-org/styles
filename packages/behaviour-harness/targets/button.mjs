/**
 * The conformance targets of the toggle Button.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React toggle Button: its toggle part. */
const reactButtonClientModules = [
  'packages/react/src/components/Button/ButtonToggle.tsx',
]

/**
 * The behaviour modules of the React toggle Button: `Button`, which decides
 * whether it is a toggle, its `'use client'` part, and the shared internal
 * helpers it uses for its state and its generated attributes.
 */
const reactButtonModules = [
  'packages/react/src/components/Button/Button.tsx',
  ...reactButtonClientModules,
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
    clientModules: reactButtonClientModules,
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

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactButton, reactButtonControlled]
