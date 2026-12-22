/**
 * Plants a fault in a test's own target: a copy of `base` whose examples run
 * `fault` in the page after they render. The fault lives in the test, never
 * as a branch in `reference/` or the harness code.
 */

import { defineTarget } from '../target.mjs'

/**
 * @param {import('../target.mjs').Target} base
 * @param {() => void} fault Run in the page, so it uses nothing from outside.
 */
export function withFault(base, fault) {
  return defineTarget({
    name: base.name,
    package: base.package,
    modules: base.modules,
    configurable: base.configurable,
    examples: Object.fromEntries(
      Object.entries(base.examples).map(([name, render]) => [
        name,
        async (page, options) => {
          await render(page, options)
          await page.evaluate(fault)
        },
      ]),
    ),
    maxOpen: base.maxOpen,
  })
}
