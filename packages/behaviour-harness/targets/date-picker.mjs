/**
 * The conformance targets of the date picker.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React date picker: its control. */
const reactDatePickerClientModules = [
  'packages/react/src/components/DatePicker/DatePickerControl.tsx',
]

/**
 * The behaviour modules of the React date picker: `DatePicker`, which drops the
 * generated attributes, its `'use client'` part with the calendar and the date
 * arithmetic, and the shared internal helpers they use for the state and the
 * generated attributes.
 */
const reactDatePickerModules = [
  'packages/react/src/components/DatePicker/DatePicker.tsx',
  ...reactDatePickerClientModules,
  'packages/react/src/components/DatePicker/DatePickerCalendar.tsx',
  'packages/react/src/components/DatePicker/dates.ts',
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/** The day every example takes as today: 22 June 2026, at local noon. */
const TODAY = '2026-06-22T12:00:00'

/**
 * An example of a date picker target: the conformance story of the example
 * (`apps/storybook/conformance/date-picker.stories.tsx`), loaded from the built
 * Storybook with today fixed. `controlled` selects the story whose parent holds
 * `value`. It takes no walk configuration.
 */
function datePickerStoryExample(example, controlled) {
  return async (page) => {
    const id = `conformance-date-picker--${controlled ? 'controlled-' : ''}${example}`
    await page.clock.setFixedTime(new Date(TODAY))
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-date-picker').waitFor()
  }
}

/** A date picker target: the examples as stories of the built Storybook. */
function reactDatePickerTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    shards: 2,
    modules: reactDatePickerModules,
    clientModules: reactDatePickerClientModules,
    examples: {
      default: datePickerStoryExample('default', controlled),
      'default-date': datePickerStoryExample('default-date', controlled),
      'restricted-range': datePickerStoryExample(
        'restricted-range',
        controlled,
      ),
    },
  })
}

/**
 * The `react-date-picker` target: `@pathableai/react`'s `DatePicker` holding
 * its own state (uncontrolled, `defaultValue`).
 */
export const reactDatePicker = reactDatePickerTarget('react-date-picker', false)

/**
 * The `react-date-picker-controlled` target: the same field with its value held
 * in a parent (`value` and `onValueChange`).
 */
export const reactDatePickerControlled = reactDatePickerTarget(
  'react-date-picker-controlled',
  true,
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactDatePicker, reactDatePickerControlled]
