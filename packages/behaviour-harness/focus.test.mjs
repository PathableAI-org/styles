import assert from 'node:assert/strict'
import { basename } from 'node:path'
import { test } from 'node:test'
import { repositoryFeaturePaths } from './check.mjs'
import { definitions } from './definitions.mjs'
import { createRunner } from './runner.mjs'

/** A fake page whose focused element is whatever `state.focused` says. */
const fakePage = (state) => ({
  evaluate: async (fn) => {
    globalThis.document = {
      body: 'body',
      activeElement: state.focused ? 'element' : 'body',
    }
    try {
      return await fn()
    } finally {
      delete globalThis.document
    }
  },
  keyboard: { press: async () => {} },
})

const focusDefinition = definitions['focus is not lost']

test('check discovery finds the accordion behaviour specification', () => {
  const names = repositoryFeaturePaths().map((path) => basename(path))
  assert.ok(names.includes('accordion.feature'))
})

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

const cases = [
  ['no action yet', undefined, false, true],
  [
    'nothing was focused before',
    { pattern: 'I press {key}', args: ['Enter'], focusedBefore: false },
    false,
    true,
  ],
  [
    'focus kept',
    { pattern: 'I press {key}', args: ['Enter'], focusedBefore: true },
    true,
    true,
  ],
  [
    'focus lost after Enter',
    { pattern: 'I press {key}', args: ['Enter'], focusedBefore: true },
    false,
    false,
  ],
  [
    'Tab out is allowed',
    { pattern: 'I press {key}', args: ['Tab'], focusedBefore: true },
    false,
    true,
  ],
  [
    'Shift+Tab out of a named button is allowed',
    {
      pattern: 'I press {key} on the {string} button',
      args: ['Shift+Tab', 'A'],
      focusedBefore: true,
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
