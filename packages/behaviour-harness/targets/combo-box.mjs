/**
 * The conformance targets of the combo box.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React combo box: its control. */
const reactComboBoxClientModules = [
  'packages/react/src/components/ComboBox/ComboBoxControl.tsx',
]

/**
 * The behaviour modules of the React combo box: `ComboBox`, which drops the
 * generated attributes, its `'use client'` part, the shared filtered list field
 * that part renders, and the shared internal helpers they use for the state
 * and the generated attributes.
 */
const reactComboBoxModules = [
  'packages/react/src/components/ComboBox/ComboBox.tsx',
  ...reactComboBoxClientModules,
  'packages/react/src/internal/filtered-list-field/filtered-list-field.tsx',
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/**
 * An example of a combo box target: the conformance story of the example
 * (`apps/storybook/conformance/combo-box.stories.tsx`), loaded from the built
 * Storybook. `controlled` selects the story whose parent holds `value`. It
 * takes no walk configuration.
 */
function comboBoxStoryExample(example, controlled) {
  return async (page) => {
    const id = `conformance-combo-box--${controlled ? 'controlled-' : ''}${example}`
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-combo-box').waitFor()
  }
}

/** A combo box target: the examples as stories of the built Storybook. */
function reactComboBoxTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactComboBoxModules,
    clientModules: reactComboBoxClientModules,
    examples: {
      default: comboBoxStoryExample('default', controlled),
      selected: comboBoxStoryExample('selected', controlled),
    },
  })
}

/**
 * The `react-combo-box` target: `@pathableai/react`'s `ComboBox` holding its
 * own state (uncontrolled, `defaultValue`).
 */
export const reactComboBox = reactComboBoxTarget('react-combo-box', false)

/**
 * The `react-combo-box-controlled` target: the same field with its value held
 * in a parent (`value` and `onValueChange`).
 */
export const reactComboBoxControlled = reactComboBoxTarget(
  'react-combo-box-controlled',
  true,
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactComboBox, reactComboBoxControlled]
