/**
 * The conformance targets of the time picker.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React time picker: its control. */
const reactTimePickerClientModules = [
  'packages/react/src/components/TimePicker/TimePickerControl.tsx',
]

/**
 * The behaviour modules of the React time picker: `TimePicker`, which drops the
 * generated attributes, its `'use client'` part, its times and matching rule,
 * the field it shares with the combo box, and the shared internal helpers for
 * the state and the generated attributes.
 */
const reactTimePickerModules = [
  'packages/react/src/components/TimePicker/TimePicker.tsx',
  ...reactTimePickerClientModules,
  'packages/react/src/components/TimePicker/times.ts',
  'packages/react/src/internal/filtered-list-field/filtered-list-field.tsx',
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/**
 * An example of a time picker target: the conformance story of the example
 * (`apps/storybook/conformance/time-picker.stories.tsx`), loaded from the built
 * Storybook. `controlled` selects the story whose parent holds `value`. It
 * takes no walk configuration.
 */
function timePickerStoryExample(example, controlled) {
  return async (page) => {
    const id = `conformance-time-picker--${controlled ? 'controlled-' : ''}${example}`
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-time-picker').waitFor()
  }
}

/** A time picker target: the examples as stories of the built Storybook. */
function reactTimePickerTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactTimePickerModules,
    clientModules: reactTimePickerClientModules,
    examples: {
      default: timePickerStoryExample('default', controlled),
      selected: timePickerStoryExample('selected', controlled),
    },
  })
}

/**
 * The `react-time-picker` target: `@pathableai/react`'s `TimePicker` holding
 * its own state (uncontrolled, `defaultValue`).
 */
export const reactTimePicker = reactTimePickerTarget('react-time-picker', false)

/**
 * The `react-time-picker-controlled` target: the same field with its value held
 * in a parent (`value` and `onValueChange`).
 */
export const reactTimePickerControlled = reactTimePickerTarget(
  'react-time-picker-controlled',
  true,
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactTimePicker, reactTimePickerControlled]
