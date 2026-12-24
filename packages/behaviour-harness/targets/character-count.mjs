/**
 * The conformance targets of the character count.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React character count: its field part. */
const reactCharacterCountClientModules = [
  'packages/react/src/components/CharacterCount/CharacterCountField.tsx',
]

/**
 * The behaviour modules of the React character count: `CharacterCount`, which
 * drops the generated attributes, its `'use client'` part, and the shared
 * internal helpers they use for the state and the generated attributes.
 */
const reactCharacterCountModules = [
  'packages/react/src/components/CharacterCount/CharacterCount.tsx',
  ...reactCharacterCountClientModules,
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/**
 * The example of a character count target: the conformance story of the
 * `default` example (`apps/storybook/conformance/character-count.stories.tsx`),
 * loaded from the built Storybook. `controlled` selects the story whose parent
 * holds `value`. It takes no walk configuration.
 */
function characterCountStoryExample(controlled) {
  return async (page) => {
    const id = `conformance-character-count--${controlled ? 'controlled-' : ''}default`
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-character-count').waitFor()
  }
}

/** A character count target: the example as a story of the built Storybook. */
function reactCharacterCountTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactCharacterCountModules,
    clientModules: reactCharacterCountClientModules,
    examples: { default: characterCountStoryExample(controlled) },
  })
}

/**
 * The `react-character-count` target: `@pathableai/react`'s `CharacterCount`
 * holding its own state (uncontrolled, `defaultValue`).
 */
export const reactCharacterCount = reactCharacterCountTarget(
  'react-character-count',
  false,
)

/**
 * The `react-character-count-controlled` target: the same field with its value
 * held in a parent (`value` and `onValueChange`).
 */
export const reactCharacterCountControlled = reactCharacterCountTarget(
  'react-character-count-controlled',
  true,
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactCharacterCount, reactCharacterCountControlled]
