/**
 * The conformance targets of the date range picker.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/**
 * The `'use client'` modules of the React date range picker: its two fields and
 * the date picker's control, which each field is.
 */
const reactDateRangePickerClientModules = [
  'packages/react/src/components/DateRangePicker/DateRangePickerControl.tsx',
  'packages/react/src/components/DatePicker/DatePickerControl.tsx',
]

/**
 * The behaviour modules of the React date range picker: `DateRangePicker`,
 * which drops the generated attributes, its `'use client'` parts, the date
 * picker's calendar and date arithmetic, and the shared internal helpers for
 * the state and the generated attributes.
 */
const reactDateRangePickerModules = [
  'packages/react/src/components/DateRangePicker/DateRangePicker.tsx',
  ...reactDateRangePickerClientModules,
  'packages/react/src/components/DatePicker/DatePickerCalendar.tsx',
  'packages/react/src/components/DatePicker/dates.ts',
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/** The day every example takes as today: 22 June 2026, at local noon. */
const TODAY = '2026-06-22T12:00:00'

/**
 * An example of a date range picker target: the conformance story of the
 * example (`apps/storybook/conformance/date-range-picker.stories.tsx`), loaded
 * from the built Storybook with today fixed. `controlled` selects the story
 * whose parent holds both values. It takes no walk configuration.
 */
function dateRangePickerStoryExample(example, controlled) {
  return async (page) => {
    const id = `conformance-date-range-picker--${controlled ? 'controlled-' : ''}${example}`
    await page.clock.setFixedTime(new Date(TODAY))
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-date-range-picker').waitFor()
  }
}

/** A date range picker target: the examples as stories of the built Storybook. */
function reactDateRangePickerTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    shards: 2,
    modules: reactDateRangePickerModules,
    clientModules: reactDateRangePickerClientModules,
    examples: {
      default: dateRangePickerStoryExample('default', controlled),
      'both-dates': dateRangePickerStoryExample('both-dates', controlled),
    },
  })
}

/**
 * The `react-date-range-picker` target: `@pathableai/react`'s
 * `DateRangePicker` holding its own state (uncontrolled).
 */
export const reactDateRangePicker = reactDateRangePickerTarget(
  'react-date-range-picker',
  false,
)

/**
 * The `react-date-range-picker-controlled` target: the same fields with their
 * values held in a parent.
 */
export const reactDateRangePickerControlled = reactDateRangePickerTarget(
  'react-date-range-picker-controlled',
  true,
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactDateRangePicker, reactDateRangePickerControlled]
