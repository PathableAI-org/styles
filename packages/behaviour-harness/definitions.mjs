/**
 * The implementing definition of each step in `registry.mjs`, keyed by the
 * step's pattern. A definition receives the world and the step's arguments,
 * in pattern order, and throws when its outcome does not hold.
 *
 * The world is `{ page, target, example }`: a Playwright page, the
 * conformance target under test (see `target.mjs`) and, once a Given step has
 * named one, the current example's name. Definitions work at the DOM and ARIA
 * level only: they find controls by role and accessible name and never by an
 * implementation's classes or structure.
 */

import assert from 'node:assert/strict'

/** Playwright's name for each `{key}` the registry accepts. */
const KEYS = {
  Enter: 'Enter',
  Space: 'Space',
  Tab: 'Tab',
  'Shift+Tab': 'Shift+Tab',
}

/** The one button whose accessible name is exactly `name`. */
async function button(page, name) {
  const found = page.getByRole('button', { name, exact: true })
  const count = await found.count()
  assert.equal(
    count,
    1,
    `expected exactly one button named "${name}", found ${count}`,
  )
  return found
}

/** The one element the button named `name` controls through aria-controls. */
async function panel(page, name) {
  const control = await button(page, name)
  const ids = ((await control.getAttribute('aria-controls')) ?? '')
    .split(/\s+/)
    .filter(Boolean)
  assert.equal(
    ids.length,
    1,
    `expected the button named "${name}" to name exactly one panel in aria-controls, found ${ids.length}`,
  )
  const found = page.locator(`id=${ids[0]}`)
  const count = await found.count()
  assert.equal(
    count,
    1,
    `expected exactly one element with id "${ids[0]}", the panel of the button named "${name}", found ${count}`,
  )
  return found
}

async function expanded(page, name) {
  const control = await button(page, name)
  return control.getAttribute('aria-expanded')
}

export const definitions = {
  'the {example} example': async (world, example) => {
    const render = world.target.examples[example]
    assert.ok(
      render,
      `the target "${world.target.name}" does not provide the example "${example}"`,
    )
    await render(world.page)
    world.example = example
  },

  'I press the {string} button': async ({ page }, name) => {
    await (await button(page, name)).click()
  },

  'I press {key} on the {string} button': async ({ page }, key, name) => {
    await (await button(page, name)).focus()
    await page.keyboard.press(KEYS[key])
  },

  'I press {key}': async ({ page }, key) => {
    await page.keyboard.press(KEYS[key])
  },

  'focus is on the {string} button': async ({ page }, name) => {
    const control = await button(page, name)
    const focused = await control.evaluate(
      (element) => element === element.ownerDocument.activeElement,
    )
    assert.ok(focused, `expected focus on the button named "${name}"`)
  },

  'the {string} panel is expanded': async ({ page }, name) => {
    assert.equal(
      await expanded(page, name),
      'true',
      `expected the button named "${name}" to have aria-expanded="true"`,
    )
  },

  'the {string} panel is collapsed': async ({ page }, name) => {
    assert.equal(
      await expanded(page, name),
      'false',
      `expected the button named "${name}" to have aria-expanded="false"`,
    )
  },

  'the {string} panel is visible': async ({ page }, name) => {
    assert.ok(
      await (await panel(page, name)).isVisible(),
      `expected the panel of the button named "${name}" to be visible`,
    )
  },

  'the {string} panel is hidden': async ({ page }, name) => {
    assert.ok(
      !(await (await panel(page, name)).isVisible()),
      `expected the panel of the button named "${name}" to be hidden`,
    )
  },
}
