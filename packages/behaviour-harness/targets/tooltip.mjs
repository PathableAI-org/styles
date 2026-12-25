/**
 * The conformance target of the tooltip.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React tooltip: its button and body. */
const reactTooltipClientModules = [
  'packages/react/src/components/Tooltip/TooltipControl.tsx',
]

/**
 * The behaviour modules of the React tooltip: `Tooltip`, which drops the
 * generated attributes, its `'use client'` part, and the shared internal helper
 * for the generated attributes.
 */
const reactTooltipModules = [
  'packages/react/src/components/Tooltip/Tooltip.tsx',
  ...reactTooltipClientModules,
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/**
 * The example of the tooltip target: the conformance story of the `default`
 * example (`apps/storybook/conformance/tooltip.stories.tsx`), loaded from the
 * built Storybook. It takes no walk configuration.
 */
async function tooltipStoryExample(page) {
  const id = 'conformance-tooltip--default'
  await page.goto(`${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`)
  await page.locator('.pathable-tooltip').waitFor()
}

/**
 * The `react-tooltip` target: `@pathableai/react`'s `Tooltip`, whose open state
 * belongs to the pointer and focus, so it has no controlled target.
 */
export const reactTooltip = defineTarget({
  name: 'react-tooltip',
  package: '@pathableai/react',
  modules: reactTooltipModules,
  clientModules: reactTooltipClientModules,
  examples: { default: tooltipStoryExample },
})

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactTooltip]
