/**
 * The implementing definition of each step in `registry.mjs`, keyed by the
 * step's pattern. A definition receives the world and the step's arguments,
 * in pattern order, and throws when its outcome does not hold.
 *
 * The world is `{ page, target, example, lastAction }`: a Playwright page, the
 * conformance target under test (see `target.mjs`), once a Given step has
 * named one the current example's name, and, once an action step has run, its
 * `lastAction`, which the runner sets before each action step:
 * `{ text, pattern, args, focusedBefore, firstTabbable, lastTabbable }`, the
 * step's text, matched pattern and arguments, whether an element other than
 * the body had focus just before the step acted, and whether that element was
 * the first or the last tabbable element of the page. For
 * `I press {key} on the {string} button` the step acts when it presses the
 * key, after it has focused the named button, so the definition refreshes
 * those facts then and they describe that button. Definitions work at the DOM and ARIA
 * level only: they find controls by role and accessible name and never by an
 * implementation's classes or structure.
 */

import assert from 'node:assert/strict'
import { focusFacts } from './focus-facts.mjs'

// Each `{key}` value the registry accepts is already Playwright's name for
// that key, so definitions pass it to `page.keyboard.press` unchanged.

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

/** The one element with `role` whose accessible name is exactly `name`. */
async function container(page, role, name) {
  const found = page.getByRole(role, { name, exact: true })
  const count = await found.count()
  assert.equal(
    count,
    1,
    `expected exactly one ${role} named "${name}", found ${count}`,
  )
  return found
}

/**
 * The one tabbable element inside the container, as a handle. Tabbable is the
 * rule of `focusFacts` (focus-facts.mjs), which runs in the page and so cannot
 * share it: keep the two the same.
 */
async function tabStop(found, role, name) {
  const stops = await found.evaluateHandle((root) =>
    [...root.querySelectorAll('*')].filter(
      (element) =>
        element.tabIndex >= 0 &&
        !element.matches(':disabled') &&
        !element.closest('[inert]') &&
        !(
          element.matches('a, area') &&
          !element.hasAttribute('href') &&
          !element.hasAttribute('tabindex')
        ) &&
        element.getClientRects().length > 0 &&
        getComputedStyle(element).visibility !== 'hidden',
    ),
  )
  const labels = await stops.evaluate((elements) =>
    elements.map(
      (element) =>
        `<${element.localName}>${
          element.getAttribute('aria-label') ?? element.textContent.trim()
        }`,
    ),
  )
  assert.equal(
    labels.length,
    1,
    `expected one tab stop in the ${role} named "${name}", found ${labels.length}${
      labels.length ? `: ${labels.join(', ')}` : ''
    }`,
  )
  const element = await stops.evaluateHandle((elements) => elements[0])
  return { element, label: labels[0] }
}

/**
 * The one live region whose accessible name is exactly `name` and which is not
 * hidden, with its text (whitespace collapsed and trimmed) and politeness. A
 * live region has an aria-live attribute or a live-region role, the first token
 * of `role`. A visually hidden (clipped) region is not hidden.
 */
async function liveRegion(page, name) {
  // getByLabel matches aria-label and aria-labelledby on any element, and
  // hidden ones too, so a hidden region is reported as hidden.
  const named = await page
    .getByLabel(name, { exact: true })
    .evaluateAll((elements) =>
      elements.map((element) => {
        const implicit = {
          alert: 'assertive',
          status: 'polite',
          log: 'polite',
          marquee: 'off',
          timer: 'off',
        }
        const role = element.getAttribute('role')?.trim().split(/\s+/)[0]
        const politeness =
          element.getAttribute('aria-live') ??
          (Object.hasOwn(implicit, role) ? implicit[role] : null)
        // display does not inherit, so each ancestor is asked, through any
        // shadow host.
        let hidden = getComputedStyle(element).visibility === 'hidden'
        for (
          let node = element;
          node;
          node = node.parentElement ?? node.getRootNode().host
        ) {
          hidden ||=
            node.hasAttribute('hidden') ||
            node.getAttribute('aria-hidden') === 'true' ||
            getComputedStyle(node).display === 'none'
        }
        return {
          politeness,
          hidden,
          text: element.textContent.replace(/\s+/g, ' ').trim(),
        }
      }),
    )
  const found = named.filter(({ politeness }) => politeness !== null)
  assert.ok(
    found.length > 0,
    `found no live region named "${name}"${
      named.length
        ? `; ${named.length} element(s) with that name are not live regions`
        : ''
    }`,
  )
  assert.equal(
    found.length,
    1,
    `expected exactly one live region named "${name}", found ${found.length}`,
  )
  assert.ok(!found[0].hidden, `the live region named "${name}" is hidden`)
  return found[0]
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

/**
 * Each button with aria-expanded, with its state, a label for messages and the
 * one element it names in aria-controls. Throws when a button names no id,
 * several ids, or an id that no element, or more than one, has.
 */
async function controlledPanels(page) {
  const controls = page.locator('button[aria-expanded]')
  const count = await controls.count()
  const found = []
  for (let index = 0; index < count; index += 1) {
    const control = controls.nth(index)
    const state = await control.getAttribute('aria-expanded')
    const ids = ((await control.getAttribute('aria-controls')) ?? '')
      .split(/\s+/)
      .filter(Boolean)
    const label = `the button ${index + 1} with aria-expanded ("${(
      await control.textContent()
    ).trim()}")`
    assert.equal(
      ids.length,
      1,
      `expected ${label} to name exactly one panel in aria-controls, found ${ids.length}`,
    )
    const panel = page.locator(`id=${ids[0]}`)
    assert.equal(
      await panel.count(),
      1,
      `expected exactly one element with id "${ids[0]}", the panel of ${label}`,
    )
    found.push({ state, label, panel })
  }
  return found
}

async function expanded(page, name) {
  const control = await button(page, name)
  return control.getAttribute('aria-expanded')
}

async function pressed(page, name) {
  const control = await button(page, name)
  return control.getAttribute('aria-pressed')
}

export const definitions = {
  'the {example} example': async (world, example) => {
    const render = world.target.examples[example]
    assert.ok(
      render,
      `the target "${world.target.name}" does not provide the example "${example}"`,
    )
    await render(world.page)
    const focused = await world.page.evaluate(() => {
      const active = document.activeElement
      return active && active !== document.body ? active.outerHTML : null
    })
    assert.equal(
      focused,
      null,
      `the example "${example}" of the target "${world.target.name}" must render with nothing focused`,
    )
    world.example = example
  },

  'I press the {string} button': async ({ page }, name) => {
    await (await button(page, name)).click()
  },

  'I press {key} on the {string} button': async (world, key, name) => {
    const { page } = world
    await (await button(page, name)).focus()
    // The key is pressed on the named button, so the facts describe it.
    assert.ok(
      world.lastAction,
      'the runner records the last action before it runs an action step',
    )
    Object.assign(world.lastAction, await page.evaluate(focusFacts))
    await page.keyboard.press(key)
  },

  'I press {key}': async ({ page }, key) => {
    await page.keyboard.press(key)
  },

  'focus is on the {string} button': async ({ page }, name) => {
    const control = await button(page, name)
    const focused = await control.evaluate(
      (element) => element === element.ownerDocument.activeElement,
    )
    assert.ok(focused, `expected focus on the button named "${name}"`)
  },

  'focus is inside the {string} {container}': async ({ page }, name, role) => {
    const found = await container(page, role, name)
    const state = await found.evaluate((element) => {
      const active = element.ownerDocument.activeElement
      if (!active || active === element.ownerDocument.body) {
        return { inside: false, focus: 'nothing (the body)' }
      }
      return {
        inside: element.contains(active),
        focus: `<${active.localName}>${
          active.getAttribute('aria-label') ?? active.textContent.trim()
        }`,
      }
    })
    assert.ok(
      state.inside,
      `expected focus inside the ${role} named "${name}", but focus is on ${state.focus}`,
    )
  },

  'the {string} {container} has one tab stop': async ({ page }, name, role) => {
    await tabStop(await container(page, role, name), role, name)
  },

  'the tab stop of the {string} {container} is the {string} button': async (
    { page },
    name,
    role,
    buttonName,
  ) => {
    const found = await container(page, role, name)
    const stop = await tabStop(found, role, name)
    const named = found.getByRole('button', { name: buttonName, exact: true })
    const isNamed =
      (await named.count()) === 1 &&
      (await named.evaluate(
        (element, other) => element === other,
        stop.element,
      ))
    assert.ok(
      isNamed,
      `expected the tab stop of the ${role} named "${name}" to be the button named "${buttonName}", but it is ${stop.label}`,
    )
  },

  'the {string} button is pressed': async ({ page }, name) => {
    assert.equal(
      await pressed(page, name),
      'true',
      `expected the button named "${name}" to have aria-pressed="true"`,
    )
  },

  'the {string} button is not pressed': async ({ page }, name) => {
    assert.equal(
      await pressed(page, name),
      'false',
      `expected the button named "${name}" to have aria-pressed="false"`,
    )
  },

  'every toggle button is pressed or not pressed': async ({ page }) => {
    const toggles = await page.getByRole('button').evaluateAll((elements) =>
      elements
        .filter((element) => element.hasAttribute('aria-pressed'))
        .map((element) => ({
          name:
            element.getAttribute('aria-label') ?? element.textContent.trim(),
          value: element.getAttribute('aria-pressed'),
        })),
    )
    for (const { name, value } of toggles) {
      assert.ok(
        value === 'true' || value === 'false',
        `expected every button with aria-pressed to have aria-pressed="true" or "false", but the button "${name}" has aria-pressed="${value}"`,
      )
    }
  },

  'the {string} live region says {string}': async ({ page }, name, text) => {
    const region = await liveRegion(page, name)
    assert.equal(
      region.text,
      text,
      `expected the live region named "${name}" to say "${text}", but it says "${region.text}"`,
    )
  },

  'the {string} live region is empty': async ({ page }, name) => {
    const region = await liveRegion(page, name)
    assert.equal(
      region.text,
      '',
      `expected the live region named "${name}" to be empty, but it says "${region.text}"`,
    )
  },

  'the {string} live region is {politeness}': async (
    { page },
    name,
    politeness,
  ) => {
    const region = await liveRegion(page, name)
    assert.equal(
      region.politeness,
      politeness,
      `expected the live region named "${name}" to be ${politeness}, but it is "${region.politeness}"`,
    )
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

  'every panel is visible exactly when its button is expanded': async ({
    page,
  }) => {
    for (const { state, label, panel } of await controlledPanels(page)) {
      const visible = await panel.isVisible()
      assert.equal(
        visible,
        state === 'true',
        `the panel of ${label} is ${visible ? 'visible' : 'hidden'} while aria-expanded is "${state}"`,
      )
    }
  },

  'every button names an existing panel': async ({ page }) => {
    await controlledPanels(page)
  },

  'every panel has hidden exactly when its button is collapsed': async ({
    page,
  }) => {
    for (const { state, label, panel } of await controlledPanels(page)) {
      const hidden = await panel.evaluate((element) =>
        element.hasAttribute('hidden'),
      )
      assert.equal(
        hidden,
        state !== 'true',
        `the panel of ${label} ${hidden ? 'has' : 'does not have'} the hidden attribute while aria-expanded is "${state}"`,
      )
    }
  },

  'at most one panel is expanded': async ({ page }) => {
    const count = await page.getByRole('button', { expanded: true }).count()
    assert.ok(
      count <= 1,
      `expected at most one button with aria-expanded="true", found ${count}`,
    )
  },
  'focus is not lost': async ({ page, lastAction }) => {
    if (!lastAction?.focusedBefore) return
    const [key] = lastAction.args
    const pressedKey =
      lastAction.pattern === 'I press {key}' ||
      lastAction.pattern === 'I press {key} on the {string} button'
    if (pressedKey && key === 'Tab' && lastAction.lastTabbable) return
    if (pressedKey && key === 'Shift+Tab' && lastAction.firstTabbable) return
    const focused = await page.evaluate(() => {
      const active = document.activeElement
      return Boolean(active) && active !== document.body
    })
    assert.ok(
      focused,
      `focus was on an element before the action "${lastAction.text}" and is on none now`,
    )
  },
}
