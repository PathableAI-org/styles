/**
 * The conformance targets of the big Footer's collapsing link groups.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React Footer: one group's client part. */
const reactFooterClientModules = [
  'packages/react/src/components/Footer/FooterGroup.tsx',
]

/**
 * The behaviour modules of the React collapsing Footer: `Footer`, which
 * decides whether its groups collapse, the `'use client'` group part, the
 * `List` it renders each group's links with, and the shared internal helpers
 * it uses for its state and its generated attributes.
 */
const reactFooterModules = [
  'packages/react/src/components/Footer/Footer.tsx',
  ...reactFooterClientModules,
  'packages/react/src/components/List/List.tsx',
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/**
 * The example of a Footer target: the conformance story of the big footer
 * fixture (`apps/storybook/conformance/footer.stories.tsx`), loaded from the
 * built Storybook. `controlled` selects the story whose parent holds each
 * group's `expanded`. It takes no walk configuration.
 */
function footerStoryExample(controlled) {
  return async (page) => {
    const id = `conformance-footer--${controlled ? 'controlled-' : ''}big`
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-footer').waitFor()
  }
}

/** A Footer target: the big footer as a story of the built Storybook. */
function reactFooterTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactFooterModules,
    clientModules: reactFooterClientModules,
    examples: { big: footerStoryExample(controlled) },
  })
}

/**
 * The `react-footer` target: `@pathableai/react`'s big `Footer` whose groups
 * each hold their own state.
 */
export const reactFooter = reactFooterTarget('react-footer', false)

/**
 * The `react-footer-controlled` target: the same footer with each group's state
 * held in a parent (`expanded` and `onExpandedChange`).
 */
export const reactFooterControlled = reactFooterTarget(
  'react-footer-controlled',
  true,
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactFooter, reactFooterControlled]
