/**
 * The conformance targets of the validation component.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React validation component. */
const reactValidationClientModules = [
  'packages/react/src/components/Validation/ValidationField.tsx',
]

/**
 * The behaviour modules of the React validation component: `Validation`, its
 * `'use client'` part, and the shared internal helpers it uses for its state
 * and its generated attributes.
 */
const reactValidationModules = [
  'packages/react/src/components/Validation/Validation.tsx',
  ...reactValidationClientModules,
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/**
 * A React target: the `default` example as a story of the built Storybook, the
 * generated story `id` for the uncontrolled one and a conformance story
 * (`apps/storybook/conformance/validation.stories.tsx`) for the controlled
 * one. It takes no walk configuration.
 */
function reactValidationTarget(name, id) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactValidationModules,
    clientModules: reactValidationClientModules,
    examples: {
      default: async (page) => {
        await page.goto(
          `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
        )
        await page.locator('.pathable-validation [role="status"]').waitFor({
          state: 'attached',
        })
      },
    },
  })
}

/**
 * The `react-validation` target: `@pathableai/react`'s `Validation` holding its
 * own value, as the generated story mounts it.
 */
export const reactValidation = reactValidationTarget(
  'react-validation',
  'component-examples-validation--default',
)

/**
 * The `react-validation-controlled` target: the same field with its value held
 * in a parent (`value` and `onValueChange`).
 */
export const reactValidationControlled = reactValidationTarget(
  'react-validation-controlled',
  'conformance-validation--controlled-default',
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactValidation, reactValidationControlled]
