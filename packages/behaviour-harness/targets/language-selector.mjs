/**
 * The conformance targets of the language selector.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React language selector: its menu part. */
const reactLanguageSelectorClientModules = [
  'packages/react/src/components/LanguageSelector/LanguageSelectorMenu.tsx',
]

/**
 * The behaviour modules of the React language selector: `LanguageSelector`,
 * which chooses between the single link and the menu, decides the list's ID
 * and strips the generated attributes, its `'use client'` part, and the
 * shared internal helpers it uses for its state and its generated attributes.
 */
const reactLanguageSelectorModules = [
  'packages/react/src/components/LanguageSelector/LanguageSelector.tsx',
  ...reactLanguageSelectorClientModules,
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/**
 * The canonical fixtures of `fixtures/language-selector/` that the
 * specification names, by state name. `two-languages` is a single link with
 * no behaviour, so no scenario names it.
 */
const languageSelectorStates = ['default', 'open']

/**
 * The example of a language selector target: the conformance story of the
 * fixture (`apps/storybook/conformance/language-selector.stories.tsx`),
 * loaded from the built Storybook. `controlled` selects the story whose
 * parent holds `expanded`. It takes no walk configuration.
 */
function languageSelectorStoryExample(state, controlled) {
  return async (page) => {
    const id = `conformance-language-selector--${controlled ? 'controlled-' : ''}${state}`
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-language-selector').waitFor()
  }
}

/** A language selector target: the two examples as stories of the built Storybook. */
function reactLanguageSelectorTarget(name, controlled) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactLanguageSelectorModules,
    clientModules: reactLanguageSelectorClientModules,
    examples: Object.fromEntries(
      languageSelectorStates.map((state) => [
        state,
        languageSelectorStoryExample(state, controlled),
      ]),
    ),
  })
}

/**
 * The `react-language-selector` target: `@pathableai/react`'s
 * `LanguageSelector` holding its own state (`defaultExpanded`).
 */
export const reactLanguageSelector = reactLanguageSelectorTarget(
  'react-language-selector',
  false,
)

/**
 * The `react-language-selector-controlled` target: the same selectors with
 * their state held in a parent (`expanded` and `onExpandedChange`).
 */
export const reactLanguageSelectorControlled = reactLanguageSelectorTarget(
  'react-language-selector-controlled',
  true,
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactLanguageSelector, reactLanguageSelectorControlled]
