import { expect, test } from '@playwright/test'
import { createRunner } from '../runner.mjs'
import { defineTarget } from '../target.mjs'

// A test-owned target: a button hidden with visibility:hidden, as one under an
// open drawer is, beside the open panel it controls.
const covered = defineTarget({
  name: 'reference',
  examples: {
    Covered: async (page) => {
      await page.setContent(`<main>
        <button type="button" aria-expanded="true" aria-controls="drawer" style="visibility: hidden">Menu</button>
        <div id="drawer">Roster</div>
      </main>`)
    },
  },
})

test('a panel step finds a hidden button, and the press step refuses it', async ({
  page,
}) => {
  const runner = createRunner()
  const world = { page, target: covered }
  await runner.run(world, 'the "Covered" example')

  await runner.run(world, 'the "Menu" panel is expanded')
  await runner.run(world, 'the "Menu" panel is visible')
  await runner.run(
    world,
    'the "Menu" panel is visible exactly when its button is expanded',
  )
  await runner.run(world, 'I press outside the "Menu" panel')

  await expect(runner.run(world, 'I press the "Menu" button')).rejects.toThrow(
    'expected exactly one button named "Menu", found 0',
  )
})
