import assert from 'node:assert/strict'
import { test } from 'node:test'
import { definitions } from './definitions.mjs'
import { createRunner } from './runner.mjs'

const tabbable = () => ({
  tabIndex: 0,
  disabled: false,
  getClientRects: () => [1],
})

/**
 * A fake page whose focused element is whatever `state.focused` says: the
 * last of two tabbable elements, or the body.
 */
const fakePage = (state) => ({
  evaluate: async (fn) => {
    const [first, last] = [tabbable(), tabbable()]
    globalThis.document = {
      body: 'body',
      activeElement: state.focused ? last : 'body',
      querySelectorAll: () => [first, last],
    }
    globalThis.getComputedStyle = () => ({ visibility: 'visible' })
    try {
      return await fn()
    } finally {
      delete globalThis.document
      delete globalThis.getComputedStyle
    }
  },
  keyboard: { press: async () => {} },
})

const focusDefinition = definitions['focus is not lost']

test('the runner records lastAction for action steps only', async () => {
  const state = { focused: true }
  const world = { page: fakePage(state), target: {}, example: undefined }
  const runner = createRunner()
  await runner.run(world, 'I press Enter')
  assert.deepEqual(world.lastAction, {
    text: 'I press Enter',
    pattern: 'I press {key}',
    args: ['Enter'],
    focusedBefore: true,
    firstTabbable: false,
    lastTabbable: true,
  })
  const recorded = world.lastAction
  await runner.run(world, 'focus is not lost')
  assert.equal(world.lastAction, recorded)
  state.focused = false
  await runner.run(world, 'I press Space')
  assert.equal(world.lastAction.focusedBefore, false)
})

test('the runner leaves lastAction unset for a step that is not an action', async () => {
  const world = {
    page: fakePage({ focused: true }),
    target: {},
    example: undefined,
  }
  await createRunner().run(world, 'focus is not lost')
  assert.equal(world.lastAction, undefined)
})

const press = (key, facts) => ({
  pattern: 'I press {key}',
  args: [key],
  focusedBefore: true,
  firstTabbable: false,
  lastTabbable: false,
  ...facts,
})

const cases = [
  ['no action yet', undefined, false, true],
  [
    'nothing was focused before',
    press('Enter', { focusedBefore: false }),
    false,
    true,
  ],
  ['focus kept', press('Enter'), true, true],
  ['focus lost after Enter', press('Enter'), false, false],
  [
    'Tab out of the last tabbable element is allowed',
    press('Tab', { lastTabbable: true }),
    false,
    true,
  ],
  ['Tab from a middle element must keep focus', press('Tab'), false, false],
  [
    'Tab from the first element must keep focus',
    press('Tab', { firstTabbable: true }),
    false,
    false,
  ],
  [
    'Shift+Tab out of the first tabbable element is allowed',
    press('Shift+Tab', { firstTabbable: true }),
    false,
    true,
  ],
  [
    'Shift+Tab from the last element must keep focus',
    press('Shift+Tab', { lastTabbable: true }),
    false,
    false,
  ],
  [
    'Shift+Tab out of the first named button is allowed',
    {
      pattern: 'I press {key} on the {string} button',
      args: ['Shift+Tab', 'A'],
      focusedBefore: true,
      firstTabbable: true,
    },
    false,
    true,
  ],
  [
    'a button named Tab is not the Tab key',
    {
      pattern: 'I press the {string} button',
      args: ['Tab'],
      focusedBefore: true,
      lastTabbable: true,
    },
    false,
    false,
  ],
]

for (const [name, lastAction, focusedNow, passes] of cases) {
  test(`focus is not lost: ${name}`, async () => {
    const world = {
      page: fakePage({ focused: focusedNow }),
      lastAction: lastAction && { text: 'the action', ...lastAction },
    }
    if (passes) await focusDefinition(world)
    else {
      await assert.rejects(focusDefinition(world), /the action/)
    }
  })
}
