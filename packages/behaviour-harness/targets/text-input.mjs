/**
 * The conformance targets of the TextInput password toggle.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React password toggle: its client part. */
const reactTextInputClientModules = [
  'packages/react/src/components/TextInput/TextInputPasswordToggle.tsx',
]

/**
 * The behaviour modules of the React password toggle: `TextInput`, which
 * decides whether a field has the toggle, its `'use client'` part, and the
 * shared internal helpers it uses for its state and its generated attributes.
 */
const reactTextInputModules = [
  'packages/react/src/components/TextInput/TextInput.tsx',
  ...reactTextInputClientModules,
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/**
 * The example of a TextInput target: the conformance story of the password
 * field (`apps/storybook/conformance/text-input.stories.tsx`), loaded from the
 * built Storybook. `controlled` selects the story whose parent holds
 * `passwordShown`. It waits for the toggle, which only the client part
 * renders, so no walk starts before it is there. It takes no walk
 * configuration.
 */
function textInputStoryExample(controlled) {
  return async (page) => {
    const id = `conformance-text-input--${controlled ? 'controlled-' : ''}password`
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page
      .getByRole('button', { name: 'Show password', exact: true })
      .waitFor()
  }
}

/** A TextInput target: the password example as a story of the built Storybook. */
function reactTextInputTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactTextInputModules,
    clientModules: reactTextInputClientModules,
    examples: { password: textInputStoryExample(controlled) },
  })
}

/**
 * The `react-text-input` target: `@pathableai/react`'s password toggle holding
 * its own state.
 */
export const reactTextInput = reactTextInputTarget('react-text-input', false)

/**
 * The `react-text-input-controlled` target: the same field with its shown state
 * held in a parent (`passwordShown` and `onPasswordShownChange`).
 */
export const reactTextInputControlled = reactTextInputTarget(
  'react-text-input-controlled',
  true,
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactTextInput, reactTextInputControlled]
