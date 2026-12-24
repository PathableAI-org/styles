/**
 * The conformance targets of the modal component.
 */

import { defineTarget } from '../target.mjs'
import { storybookUrl } from '../browser/storybook-server.mjs'

/** The `'use client'` module of the React modal component. */
const reactModalClientModules = [
  'packages/react/src/components/Modal/ModalDialog.tsx',
]

/**
 * The behaviour modules of the React modal component: `Modal`, its
 * `'use client'` part, and the shared internal helpers it uses for its state
 * and its generated attributes.
 */
const reactModalModules = [
  'packages/react/src/components/Modal/Modal.tsx',
  ...reactModalClientModules,
  'packages/react/src/internal/controllable-state/controllable-state.tsx',
  'packages/react/src/internal/generated-attributes/generated-attributes.tsx',
]

/**
 * A renderer that loads the story `id` of the built Storybook and waits for the
 * modal's closed dialog.
 */
function story(id) {
  return async (page) => {
    await page.goto(
      `${await storybookUrl()}/iframe.html?viewMode=story&id=${id}`,
    )
    await page.locator('.pathable-modal').waitFor({ state: 'attached' })
  }
}

/**
 * A React target: the `closed` and `forced-action-closed` examples as stories of
 * the built Storybook, the generated stories for the uncontrolled one and
 * conformance stories (`apps/storybook/conformance/modal.stories.tsx`) for the
 * controlled one. It takes no walk configuration.
 */
function reactModalTarget(name, prefix) {
  return defineTarget({
    name,
    package: '@pathableai/react',
    modules: reactModalModules,
    clientModules: reactModalClientModules,
    examples: {
      closed: story(`${prefix}closed`),
      'forced-action-closed': story(`${prefix}forced-action-closed`),
    },
  })
}

/**
 * The `react-modal` target: `@pathableai/react`'s `Modal` holding its own
 * state, as the generated stories mount it.
 */
export const reactModal = reactModalTarget(
  'react-modal',
  'component-examples-modal--',
)

/**
 * The `react-modal-controlled` target: the same modals with their state held in
 * a parent (`open` and `onOpenChange`).
 */
export const reactModalControlled = reactModalTarget(
  'react-modal-controlled',
  'conformance-modal--controlled-',
)

/** @type {import('../target.mjs').Target[]} */
export const targets = [reactModal, reactModalControlled]
