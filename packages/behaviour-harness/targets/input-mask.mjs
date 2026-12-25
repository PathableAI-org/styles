/**
 * The conformance targets of the input mask.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React input mask: its field part. */
const reactInputMaskClientModules = [
  'packages/react/src/components/InputMask/InputMaskField.tsx',
]

/**
 * The behaviour modules of the React input mask: `InputMask`, which drops the
 * generated attributes, its `'use client'` part, and the shared internal
 * helpers they use for the state and the generated attributes.
 */
const reactInputMaskModules = [
  'packages/react/src/components/InputMask/InputMask.tsx',
  ...reactInputMaskClientModules,
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/**
 * An example of an input mask target: the conformance story of the example
 * (`apps/storybook/conformance/input-mask.stories.tsx`), loaded from the built
 * Storybook. `controlled` selects the story whose parent holds `value`. It
 * takes no walk configuration.
 */
function inputMaskStoryExample(example, controlled) {
  return async (page) => {
    const id = `conformance-input-mask--${controlled ? 'controlled-' : ''}${example}`
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-input-mask').waitFor()
  }
}

/** An input mask target: the examples as stories of the built Storybook. */
function reactInputMaskTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactInputMaskModules,
    clientModules: reactInputMaskClientModules,
    examples: {
      default: inputMaskStoryExample('default', controlled),
      alphanumeric: inputMaskStoryExample('alphanumeric', controlled),
    },
  })
}

/**
 * The `react-input-mask` target: `@pathableai/react`'s `InputMask` holding its
 * own state (uncontrolled, `defaultValue`).
 */
export const reactInputMask = reactInputMaskTarget('react-input-mask', false)

/**
 * The `react-input-mask-controlled` target: the same field with its value held
 * in a parent (`value` and `onValueChange`).
 */
export const reactInputMaskControlled = reactInputMaskTarget(
  'react-input-mask-controlled',
  true,
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactInputMask, reactInputMaskControlled]
