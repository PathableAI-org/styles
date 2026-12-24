/**
 * The conformance targets of the banner.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React banner: its disclosure part. */
const reactBannerClientModules = [
  'packages/react/src/components/Banner/BannerDisclosure.tsx',
]

/**
 * The behaviour modules of the React banner: `Banner`, which decides the
 * panel's ID and strips the generated attributes, its `'use client'` part, and
 * the shared internal helpers it uses for its state and its generated
 * attributes.
 */
const reactBannerModules = [
  'packages/react/src/components/Banner/Banner.tsx',
  ...reactBannerClientModules,
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/** The canonical fixtures of `fixtures/banner/`, by state name. */
const bannerStates = ['default', 'expanded']

/**
 * The example of a banner target: the conformance story of the fixture
 * (`apps/storybook/conformance/banner.stories.tsx`), loaded from the built
 * Storybook. `controlled` selects the story whose parent holds `expanded`. It
 * takes no walk configuration.
 */
function bannerStoryExample(state, controlled) {
  return async (page) => {
    const id = `conformance-banner--${controlled ? 'controlled-' : ''}${state}`
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-banner').waitFor()
  }
}

/** A banner target: the two examples as stories of the built Storybook. */
function reactBannerTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactBannerModules,
    clientModules: reactBannerClientModules,
    examples: Object.fromEntries(
      bannerStates.map((state) => [
        state,
        bannerStoryExample(state, controlled),
      ]),
    ),
  })
}

/**
 * The `react-banner` target: `@pathableai/react`'s `Banner` holding its own
 * state (`defaultExpanded`).
 */
export const reactBanner = reactBannerTarget('react-banner', false)

/**
 * The `react-banner-controlled` target: the same banners with their state held
 * in a parent (`expanded` and `onExpandedChange`).
 */
export const reactBannerControlled = reactBannerTarget(
  'react-banner-controlled',
  true,
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactBanner, reactBannerControlled]
