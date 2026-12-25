/**
 * The conformance target of the file input.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React file input: its field part. */
const reactFileInputClientModules = [
  'packages/react/src/components/FileInput/FileInputField.tsx',
]

/**
 * The behaviour modules of the React file input: `FileInput`, which drops the
 * generated attributes, its `'use client'` part, and the shared internal helper
 * they use for those attributes.
 */
const reactFileInputModules = [
  'packages/react/src/components/FileInput/FileInput.tsx',
  ...reactFileInputClientModules,
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/**
 * An example of the file input target: the conformance story of the example
 * (`apps/storybook/conformance/file-input.stories.tsx`), loaded from the built
 * Storybook. It takes no walk configuration.
 */
function fileInputStoryExample(example) {
  return async (page) => {
    const id = `conformance-file-input--${example}`
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-file-input').waitFor()
  }
}

/**
 * The `react-file-input` target: `@pathableai/react`'s `FileInput`. It has no
 * controlled target, since no application can set the files a reader chose.
 */
export const reactFileInput = defineTarget({
  name: 'react-file-input',
  package: '@pathableai/react',
  modules: reactFileInputModules,
  clientModules: reactFileInputClientModules,
  examples: {
    default: fileInputStoryExample('default'),
    multiple: fileInputStoryExample('multiple'),
    'accepted-types': fileInputStoryExample('accepted-types'),
  },
})

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactFileInput]
