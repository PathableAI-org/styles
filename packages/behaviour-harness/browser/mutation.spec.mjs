import process from 'node:process'
import { test } from '@playwright/test'
import { react, reactControlled } from '../targets.mjs'
import { assertBoundsNotLowered } from '../mutation-bounds.mjs'
import { defineConformanceTests } from './accordion-specification.mjs'

// The tests StrykerJS runs against every mutant (`pnpm test:mutation`,
// stryker.config.mjs): the specification's scenarios, the exhaustive walk of
// each example and the seeded random runs on the React targets, at the
// conformance bounds. Nothing else may kill a mutant: no React unit test, no
// planted-fault self-test. Run with `--max-failures=1`, the first failure
// kills the mutant.
//
// Stryker instruments every mutant into the built Storybook once and picks the
// active one in the page from `globalThis.__stryker__.activeMutant`. In Node
// Stryker sets `__STRYKER_ACTIVE_MUTANT__`; the init script below hands it to
// every page before the bundle loads. Unset (the dry run), the page is left
// alone and the instrumented code runs unmutated.

assertBoundsNotLowered()

const activeMutant = process.env.__STRYKER_ACTIVE_MUTANT__

test.beforeEach(async ({ page }) => {
  if (activeMutant === undefined || activeMutant === '') return
  await page.addInitScript((mutant) => {
    globalThis.__stryker__ = { ...globalThis.__stryker__, activeMutant: mutant }
  }, activeMutant)
})

for (const target of [react, reactControlled]) {
  defineConformanceTests(target, {
    scenarios: `scenarios pass on the ${target.name} target`,
    walk: (example) =>
      `the exhaustive walk on the "${example}" example passes on the ${target.name} target`,
    random: `the seeded random runs pass on the ${target.name} target`,
  })
}
