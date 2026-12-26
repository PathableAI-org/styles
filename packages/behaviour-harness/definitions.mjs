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
import { Buffer } from 'node:buffer'
import { focusFacts } from './focus-facts.mjs'

/**
 * The viewport sizes, in CSS pixels, that examples render in. The Given steps
 * and the walks set one before each render.
 */
export const VIEWPORTS = Object.freeze({
  default: Object.freeze({ width: 1280, height: 720 }),
  narrow: Object.freeze({ width: 320, height: 720 }),
})

/**
 * Renders the named example in a viewport of the given size, set first so that
 * a component reading the width as it initialises sees it.
 */
async function renderExample(world, example, viewport) {
  const render = world.target.examples[example]
  assert.ok(
    render,
    `the target "${world.target.name}" does not provide the example "${example}"`,
  )
  await world.page.setViewportSize(viewport)
  // An earlier step may have left the pointer where the new render puts an
  // element, which would then be hovered.
  await world.page.mouse.move(0, 0)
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
}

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

/**
 * The button the panel steps read: the one shown button whose accessible name
 * is exactly `name`. Only when none is shown, the one such button hidden from
 * the accessibility tree whose aria-expanded is "true", since an open drawer
 * can hide the button that opened it. A step that acts on a button uses
 * `button`, which refuses a hidden one.
 */
async function panelButton(page, name) {
  let found = await page.getByRole('button', { name, exact: true }).all()
  if (found.length === 0) {
    found = []
    for (const hidden of await namedElements(page, 'button', name)) {
      if ((await hidden.getAttribute('aria-expanded')) === 'true') {
        found.push(hidden)
      }
    }
  }
  assert.equal(
    found.length,
    1,
    `expected exactly one button named "${name}", found ${found.length}`,
  )
  return found[0]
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

/** The live-region roles, each with its implicit politeness. */
const LIVE_ROLES = {
  status: 'polite',
  alert: 'assertive',
  log: 'polite',
  marquee: 'off',
  timer: 'off',
}

/** Each element with a live-region role and exactly that accessible name. */
async function liveRegions(page, name, includeHidden) {
  const found = []
  for (const role of Object.keys(LIVE_ROLES)) {
    const query = page.getByRole(role, { name, exact: true, includeHidden })
    for (const region of await query.all()) found.push({ role, region })
  }
  return found
}

/**
 * The one live region, among those not hidden from the accessibility tree,
 * whose accessible name is exactly `name`, with its text (whitespace collapsed
 * and trimmed) and politeness. A live region is an element with one of the
 * live-region roles, explicit or implicit, as Playwright's role queries compute
 * it.
 */
async function liveRegion(page, name) {
  const found = await liveRegions(page, name, false)
  if (found.length === 0) {
    // These queries choose the message only, never the region a step reads.
    // Their names count hidden content, so they also find a shown region whose
    // name matches only with its hidden part.
    const hidden = await liveRegions(page, name, true)
    assert.fail(
      hidden.length > 0
        ? `the live region named "${name}" is hidden, or has that name only when hidden content is counted`
        : `found no live region named "${name}": no element with the role ${Object.keys(LIVE_ROLES).join(', ')} has that accessible name`,
    )
  }
  assert.equal(
    found.length,
    1,
    `expected exactly one live region named "${name}", found ${found.length}`,
  )
  const [{ role, region }] = found
  return {
    region,
    politeness: (await region.getAttribute('aria-live')) ?? LIVE_ROLES[role],
    text: (await region.textContent()).replace(/\s+/g, ' ').trim(),
  }
}

/** The ids an element lists in the id-reference attribute `attribute`. */
async function idReferences(element, attribute) {
  return ((await element.getAttribute(attribute)) ?? '')
    .split(/\s+/)
    .filter(Boolean)
}

/**
 * Each element with `role` and exactly that accessible name, hidden or not,
 * wherever it is rendered. A shown element's name is read without hidden
 * content; only a hidden one's counts it.
 */
async function namedElements(page, role, name) {
  const found = await page.getByRole(role, { name, exact: true }).all()
  const all = page.getByRole(role, { name, exact: true, includeHidden: true })
  for (const element of await all.all()) {
    if ((await element.and(page.getByRole(role)).count()) === 0) {
      found.push(element)
    }
  }
  return found
}

/**
 * The one visible element with the popup `role` and the accessible name `name`,
 * among those not hidden from the accessibility tree.
 */
async function openPopup(page, role, name) {
  const found = page.getByRole(role, { name, exact: true })
  const count = await found.count()
  if (count === 0) {
    const hidden = await namedElements(page, role, name)
    assert.fail(
      hidden.length > 0
        ? `the ${role} named "${name}" is closed: it is hidden from the accessibility tree`
        : `found no ${role} named "${name}"`,
    )
  }
  assert.equal(
    count,
    1,
    `expected exactly one ${role} named "${name}", found ${count}`,
  )
  assert.ok(
    await found.isVisible(),
    `expected the ${role} named "${name}" to be open, but it is not visible`,
  )
  return found
}

/** The one element the button named `name` controls through aria-controls. */
async function panel(page, name) {
  const control = await panelButton(page, name)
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
  const control = await panelButton(page, name)
  return control.getAttribute('aria-expanded')
}

async function pressed(page, name) {
  const control = await button(page, name)
  return control.getAttribute('aria-pressed')
}

/** Text content with runs of whitespace collapsed to one space, trimmed. */
const collapsed = (text) => text.replace(/\s+/g, ' ').trim()

/** The one header cell in a table head whose collapsed text is exactly `name`. */
async function columnHeader(page, name) {
  const headers = page.locator('thead th')
  const texts = (await headers.allTextContents()).map(collapsed)
  const found = texts.flatMap((text, index) => (text === name ? [index] : []))
  assert.equal(
    found.length,
    1,
    `expected exactly one column headed "${name}", found ${found.length === 0 ? 'none' : `more than one (${found.length})`}`,
  )
  return headers.nth(found[0])
}

async function sortState(page, name) {
  return (await columnHeader(page, name)).getAttribute('aria-sort')
}

/** Asserts that the header of the column `name` has that aria-sort value. */
async function sortedAs(page, name, value) {
  const state = await sortState(page, name)
  assert.equal(
    state,
    value,
    `expected the header of the "${name}" column to have aria-sort="${value}", but it ${state === null ? 'has no aria-sort' : `has aria-sort="${state}"`}`,
  )
}

/**
 * For each table, the header cells in its head, each with its text and its
 * aria-sort value, or null without one.
 */
async function headerSortStates(page) {
  const tables = await page.locator('table').evaluateAll((elements) =>
    elements.map((table) =>
      [...(table.tHead?.rows ?? [])]
        .flatMap((row) => [...row.cells])
        .filter((cell) => cell.localName === 'th')
        .map((cell) => ({
          text: cell.textContent,
          value: cell.getAttribute('aria-sort'),
        })),
    ),
  )
  return tables.map((headers) =>
    headers.map(({ text, value }) => ({ name: collapsed(text), value })),
  )
}

/**
 * A handle on the rule, in the page, for whether an element is hidden from the
 * accessibility tree. The live-region steps find their regions with
 * Playwright's role queries, so this is that rule of Playwright's, for the
 * steps that cannot use a role query: keep the two the same.
 */
function hiddenRule(page) {
  return page.evaluateHandle(() => {
    const textShows = (node) => {
      const range = document.createRange()
      range.selectNode(node)
      const box = range.getBoundingClientRect()
      return box.width > 0 && box.height > 0
    }
    const inHiddenTree = (element) => {
      if (element.parentElement?.shadowRoot && !element.assignedSlot) {
        return true
      }
      if (
        getComputedStyle(element).display === 'none' ||
        element.getAttribute('aria-hidden')?.toLowerCase() === 'true'
      ) {
        return true
      }
      const parent = element.parentElement ?? element.parentNode?.host
      return Boolean(parent) && inHiddenTree(parent)
    }
    const hidden = (element) => {
      if (element.matches('style, script, noscript, template')) return true
      const style = getComputedStyle(element)
      const slot = element.localName === 'slot'
      if (style.display === 'contents' && !slot) {
        return ![...element.childNodes].some(
          (child) =>
            (child.nodeType === 1 && !hidden(child)) ||
            (child.nodeType === 3 && textShows(child)),
        )
      }
      const option =
        element.localName === 'option' && Boolean(element.closest('select'))
      if (
        !option &&
        !slot &&
        !(element.checkVisibility() && style.visibility === 'visible')
      ) {
        return true
      }
      return inHiddenTree(element)
    }
    return hidden
  })
}

/**
 * The accessible name, as the browser computes it, of each element of the array
 * that `list` holds. Each name is read from the element object itself, so it
 * cannot be another element's.
 */
async function accessibleNames(page, list, count) {
  const cdp = await page.context().newCDPSession(page)
  try {
    // A window property, not the DOM, hands the same objects to CDP.
    await list.evaluate((elements) => {
      window.behaviourFields = elements
    })
    const names = []
    for (let index = 0; index < count; index += 1) {
      const { result } = await cdp.send('Runtime.evaluate', {
        expression: `window.behaviourFields[${index}]`,
      })
      const { nodes } = await cdp.send('Accessibility.getPartialAXTree', {
        objectId: result.objectId,
        fetchRelatives: false,
      })
      names.push(collapsed(String(nodes[0]?.name?.value ?? '')))
    }
    return names
  } finally {
    await list.evaluate(() => {
      delete window.behaviourFields
    })
    await cdp.detach()
  }
}

/** Fails when the field a step read has left the document meanwhile. */
async function stillAttached(found, name) {
  assert.ok(
    await found.evaluate((element) => element.isConnected),
    `the field named "${name}" was removed while the step read it`,
  )
}

/** What `read` returns for the field, which must still be in the document. */
async function fromField(page, name, read) {
  const found = await field(page, name)
  const value = await found.evaluate(read)
  await stillAttached(found, name)
  return value
}

/**
 * The one field whose accessible name is exactly `name`: an `input` or
 * `textarea`, not hidden from the accessibility tree as a role query decides
 * it (`hiddenRule`). It is not a role query, because a password input has no
 * role.
 * Returns a handle on that one element, so a later change to the page cannot
 * make the step act on another.
 */
async function field(page, name) {
  const list = await page.evaluateHandle(() => [
    ...document.querySelectorAll('input, textarea'),
  ])
  const hidden = await list.evaluate(
    (elements, isHidden) => elements.map(isHidden),
    await hiddenRule(page),
  )
  // Flags and names pair by index: both are read from the elements of `list`,
  // one for each.
  const names = await accessibleNames(page, list, hidden.length)
  const found = names.flatMap((each, index) =>
    each === name && !hidden[index] ? [index] : [],
  )
  assert.equal(
    found.length,
    1,
    `expected exactly one field named "${name}", found ${found.length === 0 ? 'none' : `several (${found.length})`}`,
  )
  const chosen = (await list.getProperty(String(found[0]))).asElement()
  await stillAttached(chosen, name)
  return chosen
}

/**
 * Moves focus to the field named `name`, and records that the action acts with
 * focus there.
 */
async function focusField(world, name) {
  const found = await field(world.page, name)
  await found.focus()
  assert.ok(
    await found.evaluate(
      (element) => element === element.ownerDocument.activeElement,
    ),
    `cannot move focus to the field named "${name}"`,
  )
  assert.ok(
    world.lastAction,
    'the runner records the last action before it runs an action step',
  )
  Object.assign(world.lastAction, await world.page.evaluate(focusFacts))
  return found
}

/**
 * Presses the key of one character that the keyboard layout Playwright types
 * with does not hold, which `keyboard.type` would insert with no key events.
 */
async function pressCharacter(page, character) {
  const cdp = await page.context().newCDPSession(page)
  try {
    await cdp.send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: character,
      text: character,
    })
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: character })
  } finally {
    await cdp.detach()
  }
}

/** The type of an `input`, or the element name of anything else. */
const inputType = (element) =>
  element.localName === 'input' ? element.type : element.localName

/** The names of a file input's files; null when the field is not one. */
const fileNames = (element) =>
  element.type === 'file' ? [...element.files].map((file) => file.name) : null

/** The value of the field's aria-invalid attribute, or null. */
const ariaInvalid = (element) => element.getAttribute('aria-invalid')

const FILE_TYPES = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  jpg: 'image/jpeg',
  png: 'image/png',
  txt: 'text/plain',
}

/** A file of a few bytes, typed by the extension of its name. */
function fileNamed(name) {
  const extension = name.slice(name.lastIndexOf('.') + 1).toLowerCase()
  assert.ok(
    Object.hasOwn(FILE_TYPES, extension),
    `cannot choose the file "${name}": its extension is not one of ${Object.keys(FILE_TYPES).join(', ')}`,
  )
  return { name, mimeType: FILE_TYPES[extension], buffer: Buffer.from('file') }
}

/** The one link, field or heading whose accessible name is exactly `name`. */
function named(page, kind, name) {
  return kind === 'field' ? field(page, name) : container(page, kind, name)
}

/**
 * The elements whose collapsed text is exactly `text`, with no element child
 * of the same text, that are shown and not visually hidden. Returns how many.
 */
function countVisibleText(page, text) {
  return page.evaluate((wanted) => {
    const says = (element) =>
      element.textContent.replace(/\s+/g, ' ').trim() === wanted
    // A box of at most 1 by 1 pixel that clips, or a clip to nothing.
    const clips = (element) => {
      const style = getComputedStyle(element)
      const box = element.getBoundingClientRect()
      const small =
        box.width <= 1 &&
        box.height <= 1 &&
        (style.overflow !== 'visible' ||
          style.clipPath !== 'none' ||
          style.clip !== 'auto')
      return (
        small ||
        /^inset\((?:50|100)%\)$/.test(style.clipPath) ||
        (['absolute', 'fixed'].includes(style.position) &&
          /^rect\([01]px(?:, [01]px){3}\)$/.test(style.clip))
      )
    }
    const visible = (element) => {
      const box = element.getBoundingClientRect()
      if (box.width === 0 || box.height === 0) return false
      if (getComputedStyle(element).visibility === 'hidden') return false
      for (let each = element; each; each = each.parentElement) {
        if (clips(each)) return false
      }
      return true
    }
    return [document.body, ...document.body.querySelectorAll('*')].filter(
      (element) =>
        says(element) && ![...element.children].some(says) && visible(element),
    ).length
  }, text)
}

/** How long `comes to say` waits, in milliseconds. */
const COMES_TO_SAY = 2000

/**
 * Watches the live region `region` until it says `text` while shown, it leaves
 * the document or `limit` milliseconds pass. One observer runs without a break,
 * so that a text shown only for a moment is seen. CSS alone can also show the
 * region, with no mutation to observe, so it is looked at on an interval and
 * once more when the time runs out. Resolves to
 * `{ said, removed, last, hidden }`: `last` and `hidden` describe the region
 * when the time runs out.
 */
function watchForText(region, isHidden, text, limit) {
  return region.evaluate(
    (element, { isHidden, text, limit }) =>
      new Promise((resolve) => {
        const last = () => element.textContent.replace(/\s+/g, ' ').trim()
        let timer
        let interval
        let done = false
        const observer = new MutationObserver(() => look())
        const finish = (outcome) => {
          done = true
          observer.disconnect()
          clearTimeout(timer)
          clearInterval(interval)
          resolve(outcome)
        }
        const look = () => {
          if (done) return
          if (!element.isConnected) finish({ removed: true })
          else if (last() === text && !isHidden(element)) {
            finish({ said: true })
          }
        }
        // The document, so that a removal or a change to an ancestor is seen.
        for (const root of new Set([document, element.getRootNode()])) {
          observer.observe(root, {
            attributes: true,
            childList: true,
            characterData: true,
            subtree: true,
          })
        }
        interval = setInterval(look, 50)
        timer = setTimeout(() => {
          look()
          if (!done) finish({ last: last(), hidden: isHidden(element) })
        }, limit)
        look()
      }),
    { isHidden, text, limit },
  )
}

/**
 * Moves the pointer to the centre of the element `found`, which must be
 * visible. It moves the pointer itself, so it never waits for the element to
 * be reachable.
 */
async function hover(page, found, description) {
  assert.ok(
    await found.isVisible(),
    `cannot hover over ${description}: it is not visible`,
  )
  await found.scrollIntoViewIfNeeded()
  const box = await found.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
}

/**
 * The whole CSS pixel point of the viewport nearest its top-left corner that
 * no box of `elements` covers, or null. Runs in the page.
 */
function uncoveredPoint(elements) {
  const boxes = elements
    .map((element) => element.getBoundingClientRect())
    .filter((box) => box.width > 0 && box.height > 0)
  // The nearest uncovered point has each coordinate 0 or just past a box.
  const xs = [0, ...boxes.map((box) => Math.ceil(box.right))]
  const ys = [0, ...boxes.map((box) => Math.ceil(box.bottom))]
  const free = xs
    .flatMap((x) => ys.map((y) => ({ x, y })))
    .filter(
      ({ x, y }) =>
        x >= 0 &&
        y >= 0 &&
        x < window.innerWidth &&
        y < window.innerHeight &&
        !boxes.some(
          (box) =>
            x >= box.left && x < box.right && y >= box.top && y < box.bottom,
        ),
    )
    .sort((a, b) => a.x ** 2 + a.y ** 2 - (b.x ** 2 + b.y ** 2))
  return free[0] ?? null
}

/** Whether an element's aria-current value marks it as current. */
const isCurrent = (value) => value !== null && value !== '' && value !== 'false'

/**
 * The value of the aria-current attribute of the one `role`, link or button,
 * named `name`.
 */
async function currentValue(page, role, name) {
  return (await container(page, role, name)).getAttribute('aria-current')
}

/** Each link inside the one navigation named `name`, hidden ones included. */
async function navigationLinks(page, name) {
  const found = await container(page, 'navigation', name)
  return found.getByRole('link', { includeHidden: true })
}

/** The one combobox named `name`. */
const combobox = (page, name) => container(page, 'combobox', name)

/** Asserts that the combobox named `name` has that aria-expanded value. */
async function comboboxExpanded(page, name, value) {
  const found = await combobox(page, name)
  const state = await found.getAttribute('aria-expanded')
  assert.equal(
    state,
    value,
    `expected the combobox named "${name}" to have aria-expanded="${value}", but it ${state === null ? 'has no aria-expanded' : `has aria-expanded="${state}"`}`,
  )
}

/** Asserts that the cell around the button has that aria-selected value. */
async function cellSelected(page, name, value) {
  const control = await button(page, name)
  // Ancestors come in document order, so the last gridcell is the nearest.
  const cells = control
    .locator('xpath=ancestor::*')
    .and(page.getByRole('gridcell', { includeHidden: true }))
  assert.ok(
    (await cells.count()) > 0,
    `the button named "${name}" is in no gridcell`,
  )
  const state = await cells.last().getAttribute('aria-selected')
  assert.equal(
    state,
    value,
    `expected the cell of the button named "${name}" to have aria-selected="${value}", but it ${state === null ? 'has no aria-selected' : `has aria-selected="${state}"`}`,
  )
}

/**
 * Each grid not hidden from the accessibility tree, with a name for messages:
 * the text of the elements its aria-labelledby names, else its aria-label, else
 * its number, in the order the accessible name computation takes them.
 */
async function grids(page) {
  const found = await page.getByRole('grid').all()
  return Promise.all(
    found.map(async (grid, index) => ({
      grid,
      name: await grid.evaluate((element, number) => {
        const collapse = (text) => (text ?? '').replace(/\s+/g, ' ').trim()
        const labelledBy = collapse(element.getAttribute('aria-labelledby'))
          .split(' ')
          .map((id) => element.ownerDocument.getElementById(id)?.textContent)
          .join(' ')
        return (
          collapse(labelledBy) ||
          collapse(element.getAttribute('aria-label')) ||
          `number ${number}`
        )
      }, index + 1),
    })),
  )
}

/** Whether the button named `name` is disabled, natively or by ARIA. */
async function isDisabled(page, name) {
  const control = await button(page, name)
  return control.evaluate(
    (element) =>
      element.matches(':disabled') ||
      element.getAttribute('aria-disabled') === 'true',
  )
}

export const definitions = {
  'I press {key} on the {string} {element}': async (world, key, name, kind) => {
    const { page } = world
    const found = await named(page, kind, name)
    await found.focus()
    assert.ok(
      await found.evaluate(
        (element) => element === element.ownerDocument.activeElement,
      ),
      `cannot move focus to the ${kind} named "${name}"`,
    )
    // The key is pressed on the named element, so the facts describe it.
    assert.ok(
      world.lastAction,
      'the runner records the last action before it runs an action step',
    )
    Object.assign(world.lastAction, await page.evaluate(focusFacts))
    await page.keyboard.press(key)
  },

  'I hover over the {string} button': async ({ page }, name) => {
    await hover(page, await button(page, name), `the button named "${name}"`)
  },

  'I hover over the {string} link': async ({ page }, name) => {
    const found = await container(page, 'link', name)
    await hover(page, found, `the link named "${name}"`)
  },

  'I hover over the {string} tooltip': async ({ page }, name) => {
    const found = await container(page, 'tooltip', name)
    await hover(page, found, `the tooltip named "${name}"`)
  },

  'I move the pointer away': async ({ page }) => {
    await page.mouse.move(0, 0)
    const covered = await page
      .getByRole('button')
      .or(page.getByRole('link'))
      .or(page.getByRole('tooltip'))
      .evaluateAll((elements) => {
        const hit = document.elementFromPoint(0, 0)
        return elements.find((element) => element.contains(hit))?.outerHTML
      })
    assert.equal(
      covered,
      undefined,
      `cannot move the pointer away: ${covered} is at the top-left corner of the viewport`,
    )
  },

  'I press outside the {string} {outside}': async ({ page }, name, outside) => {
    if (outside === 'dialog') {
      const found = await openPopup(page, 'dialog', name)
      const box = await found.boundingBox()
      assert.ok(
        !(
          box.x <= 1 &&
          1 < box.x + box.width &&
          box.y <= 1 &&
          1 < box.y + box.height
        ),
        `cannot press outside the dialog named "${name}": the point (1, 1) is inside it`,
      )
      await page.mouse.click(1, 1)
      return
    }
    const control = await (await panelButton(page, name)).elementHandle()
    const controlled = await (await panel(page, name)).elementHandle()
    const elements = await page.evaluateHandle(
      (both) => both,
      [control, controlled],
    )
    const point = await elements.evaluate(uncoveredPoint)
    assert.ok(
      point,
      `cannot press outside the panel of the button named "${name}": the two cover the viewport`,
    )
    await page.mouse.click(point.x, point.y)
  },

  'I follow the {string} link': async ({ page }, name) => {
    await (await container(page, 'link', name)).click()
  },

  'the {string} link is current': async ({ page }, name) => {
    const value = await currentValue(page, 'link', name)
    assert.ok(
      isCurrent(value),
      `expected the link named "${name}" to be current, but it ${value === null ? 'has no aria-current' : `has aria-current="${value}"`}`,
    )
  },

  'the {string} link is not current': async ({ page }, name) => {
    const value = await currentValue(page, 'link', name)
    assert.ok(
      !isCurrent(value),
      `expected the link named "${name}" not to be current, but it has aria-current="${value}"`,
    )
  },

  "the page's fragment is {string}": async ({ page }, text) => {
    const fragment = await page.evaluate(() => window.location.hash)
    assert.equal(
      fragment,
      text,
      `expected the page's fragment to be "${text}", but it is "${fragment}"`,
    )
  },

  'I scroll to the {string} heading': async ({ page }, name) => {
    const found = await container(page, 'heading', name)
    await found.evaluate(async (element) => {
      element.scrollIntoView({ block: 'start', behavior: 'instant' })
      await new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      })
    })
  },

  'at most one link in the {string} navigation is current': async (
    { page },
    name,
  ) => {
    const links = await navigationLinks(page, name)
    const current = await links.evaluateAll((elements) =>
      elements
        .filter((element) => {
          const value = element.getAttribute('aria-current')
          return value !== null && value !== '' && value !== 'false'
        })
        .map((element) => `"${element.textContent.trim()}"`),
    )
    assert.ok(
      current.length <= 1,
      `expected at most one current link in the "${name}" navigation, but ${current.join(', ')} are current`,
    )
  },

  'every link in the {string} navigation points to an element on the page':
    async ({ page }, name) => {
      const links = await navigationLinks(page, name)
      const astray = await links.evaluateAll((elements) =>
        elements
          .filter((element) => {
            const href = element.getAttribute('href') ?? ''
            const id = href.slice(1)
            return !(
              href.startsWith('#') &&
              id !== '' &&
              document.querySelectorAll(`[id="${CSS.escape(id)}"]`).length === 1
            )
          })
          .map(
            (element) =>
              `"${element.textContent.trim()}" (href="${element.getAttribute('href')}")`,
          ),
      )
      assert.equal(
        astray.length,
        0,
        `expected every link in the "${name}" navigation to point to one element on the page, but these do not: ${astray.join(', ')}`,
      )
    },

  'the page outside the {string} dialog is inert': async ({ page }, name) => {
    const found = await openPopup(page, 'dialog', name)
    const reachable = await found.evaluate((dialog) => {
      if (dialog.matches(':modal')) return []
      return [...document.body.querySelectorAll('*')]
        .filter(
          (element) =>
            !element.matches('script, style, template, noscript') &&
            !dialog.contains(element) &&
            !element.contains(dialog) &&
            !element.closest('[inert]'),
        )
        .map((element) => `<${element.localName}>`)
    })
    assert.equal(
      reachable.length,
      0,
      `expected the page outside the dialog named "${name}" to be inert, but the dialog is not modal and these are not inert: ${reachable.join(', ')}`,
    )
  },

  'while the {string} dialog is open, focus is inside it': async (
    { page },
    name,
  ) => {
    const visible = []
    for (const element of await namedElements(page, 'dialog', name)) {
      if (await element.isVisible()) visible.push(element)
    }
    if (visible.length === 0) return
    assert.equal(
      visible.length,
      1,
      `expected at most one visible dialog named "${name}", found ${visible.length}`,
    )
    assert.ok(
      await visible[0].evaluate((element) =>
        element.contains(element.ownerDocument.activeElement),
      ),
      `expected focus inside the open dialog named "${name}"`,
    )
  },

  'the {string} panel is visible exactly when its button is expanded': async (
    { page },
    name,
  ) => {
    const state = await expanded(page, name)
    const visible = await (await panel(page, name)).isVisible()
    assert.equal(
      visible,
      state === 'true',
      `the panel of the button named "${name}" is ${visible ? 'visible' : 'hidden'} while aria-expanded is "${state}"`,
    )
  },

  'the {string} panel has hidden exactly when its button is collapsed': async (
    { page },
    name,
  ) => {
    const state = await expanded(page, name)
    const hidden = await (
      await panel(page, name)
    ).evaluate((element) => element.hasAttribute('hidden'))
    assert.equal(
      hidden,
      state !== 'true',
      `the panel of the button named "${name}" ${hidden ? 'has' : 'does not have'} the hidden attribute while aria-expanded is "${state}"`,
    )
  },

  'I type {string} into the {string} field': async (world, text, name) => {
    const found = await focusField(world, name)
    const placed = await found.evaluate((element) => {
      // An input type without a text selection, such as email, throws.
      try {
        element.setSelectionRange(element.value.length, element.value.length)
        return true
      } catch {
        return false
      }
    })
    const { keyboard } = world.page
    if (!placed) await keyboard.press('End')
    for (const character of text) {
      if (/^[ -~\n]$/.test(character)) await keyboard.type(character)
      else await pressCharacter(world.page, character)
    }
  },

  'I clear the {string} field': async (world, name) => {
    await focusField(world, name)
    await world.page.keyboard.press('ControlOrMeta+a')
    await world.page.keyboard.press('Delete')
  },

  'the {string} field has the value {string}': async ({ page }, name, text) => {
    const value = await fromField(page, name, (element) => element.value)
    assert.equal(
      value,
      text,
      `expected the field named "${name}" to have the value "${text}", but it has "${value}"`,
    )
  },

  'the {string} field is masked': async ({ page }, name) => {
    const type = await fromField(page, name, inputType)
    assert.equal(
      type,
      'password',
      `expected the field named "${name}" to be masked, but it is "${type}"`,
    )
  },

  'the {string} field is not masked': async ({ page }, name) => {
    const type = await fromField(page, name, inputType)
    assert.ok(
      type !== 'password' && type !== 'textarea',
      `expected the field named "${name}" to be an input that is not masked, but it is "${type}"`,
    )
  },

  'the {string} button controls the {string} field': async (
    { page },
    buttonName,
    name,
  ) => {
    const control = await button(page, buttonName)
    const target = await field(page, name)
    const subject = `the button named "${buttonName}"`
    const ids = await idReferences(control, 'aria-controls')
    assert.equal(
      ids.length,
      1,
      `expected ${subject} to name exactly one id in aria-controls, found ${ids.length}`,
    )
    const controlled = page.locator(`id=${ids[0]}`)
    const count = await controlled.count()
    assert.equal(
      count,
      1,
      `expected exactly one element with id "${ids[0]}", which ${subject} controls, found ${count}`,
    )
    assert.ok(
      await controlled.evaluate((element, other) => element === other, target),
      `expected the element with id "${ids[0]}", which ${subject} controls, to be the field named "${name}"`,
    )
  },

  'the {string} field is masked exactly when the {string} button is not pressed':
    async ({ page }, name, buttonName) => {
      const type = await fromField(page, name, inputType)
      const state = await pressed(page, buttonName)
      assert.ok(
        state === 'true' || state === 'false',
        `expected the button named "${buttonName}" to have aria-pressed="true" or "false", but it has ${state === null ? 'no aria-pressed' : `aria-pressed="${state}"`}`,
      )
      assert.equal(
        type === 'password',
        state === 'false',
        `the field named "${name}" has the type "${type}" while the button named "${buttonName}" has aria-pressed="${state}"`,
      )
    },

  'the {string} field is invalid': async ({ page }, name) => {
    const value = await fromField(page, name, ariaInvalid)
    assert.equal(
      value,
      'true',
      `expected the field named "${name}" to have aria-invalid="true", but it ${value === null ? 'has no aria-invalid' : `has aria-invalid="${value}"`}`,
    )
  },

  'the {string} field is not invalid': async ({ page }, name) => {
    const value = await fromField(page, name, ariaInvalid)
    assert.ok(
      value === null || value === 'false',
      `expected the field named "${name}" to have no aria-invalid or aria-invalid="false", but it has aria-invalid="${value}"`,
    )
  },

  'I choose the file(s) {string} in the {string} field': async (
    { page },
    files,
    name,
  ) => {
    const found = await field(page, name)
    assert.equal(
      await found.evaluate(inputType),
      'file',
      `cannot choose files in the field named "${name}": it is not a file input`,
    )
    assert.ok(
      !(await found.evaluate((element) => element.matches(':disabled'))),
      `cannot choose files in the field named "${name}": it is disabled`,
    )
    await found.setInputFiles(files.split(', ').map(fileNamed))
  },

  'the {string} field holds the file(s) {string}': async (
    { page },
    name,
    text,
  ) => {
    const names = await fromField(page, name, fileNames)
    assert.ok(names, `the field named "${name}" is not a file input`)
    assert.equal(
      names.join(', '),
      text,
      `expected the field named "${name}" to hold "${text}", but it holds "${names.join(', ')}"`,
    )
  },

  'the {string} field holds no files': async ({ page }, name) => {
    const names = await fromField(page, name, fileNames)
    assert.ok(names, `the field named "${name}" is not a file input`)
    assert.equal(
      names.length,
      0,
      `expected the field named "${name}" to hold no files, but it holds "${names.join(', ')}"`,
    )
  },

  'focus is on the {string} {element}': async ({ page }, name, kind) => {
    const found = await named(page, kind, name)
    const state = await found.evaluate((element) => {
      const active = element.ownerDocument.activeElement
      const body = !active || active === element.ownerDocument.body
      return {
        focused: element === active,
        focus: body
          ? 'nothing (the body)'
          : `<${active.localName}>${
              active.getAttribute('aria-label') ??
              (active.labels?.[0] ?? active).textContent.trim()
            }`,
      }
    })
    if (kind === 'field') await stillAttached(found, name)
    assert.ok(
      state.focused,
      `expected focus on the ${kind} named "${name}", but focus is on ${state.focus}`,
    )
  },

  'the text {string} is visible': async ({ page }, text) => {
    const count = await countVisibleText(page, text)
    assert.equal(
      count,
      1,
      `expected exactly one visible element with the text "${text}", found ${count}`,
    )
  },

  'the {string} live region comes to say {string}': async (
    { page },
    name,
    text,
  ) => {
    const deadline = Date.now() + COMES_TO_SAY
    const expected = `expected the live region named "${name}" to come to say "${text}", but after ${COMES_TO_SAY / 1000} seconds`
    const isHidden = await hiddenRule(page)
    let failure = `${expected} it was removed`
    do {
      let region
      try {
        region = (await liveRegion(page, name)).region
      } catch (error) {
        if (!(error instanceof assert.AssertionError)) throw error
        // The region is not there yet: look again until the time is up.
        failure = error.message
        await page.waitForTimeout(50)
        continue
      }
      // Does not wait: none when the region was removed since it was found.
      const [handle] = await region.elementHandles()
      if (!handle) continue
      const outcome = await watchForText(
        handle,
        isHidden,
        text,
        Math.max(0, deadline - Date.now()),
      )
      if (outcome.said) return
      // A removed region is looked up again.
      if (!outcome.removed) {
        failure = `${expected} it says "${outcome.last}"${outcome.hidden ? ' and is hidden' : ''}`
      }
    } while (Date.now() < deadline)
    assert.fail(failure)
  },

  'the items of the {string} list read {string}': async (
    { page },
    name,
    text,
  ) => {
    const list = await container(page, 'list', name)
    const items = await list.evaluate((element) =>
      [...element.children]
        .filter((child) =>
          child.hasAttribute('role')
            ? child.getAttribute('role') === 'listitem'
            : child.localName === 'li',
        )
        .map((child) => child.textContent),
    )
    const read = items.map(collapsed).join(', ')
    assert.equal(
      read,
      text,
      `expected the items of the "${name}" list to read "${text}", but they read "${read}"`,
    )
  },

  'the {example} example': (world, example) =>
    renderExample(world, example, VIEWPORTS.default),

  'the {example} example at a narrow viewport': (world, example) =>
    renderExample(world, example, VIEWPORTS.narrow),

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

  'the {string} column is sorted ascending': async ({ page }, name) => {
    await sortedAs(page, name, 'ascending')
  },

  'the {string} column is sorted descending': async ({ page }, name) => {
    await sortedAs(page, name, 'descending')
  },

  'the {string} column is not sorted': async ({ page }, name) => {
    const state = await sortState(page, name)
    assert.ok(
      state === null || state === 'none',
      `expected the header of the "${name}" column to have no aria-sort or aria-sort="none", but it has aria-sort="${state}"`,
    )
  },

  'the cells of the {string} column read {string}': async (
    { page },
    name,
    text,
  ) => {
    const header = await columnHeader(page, name)
    const { spans, cells } = await header.evaluate((cell) => {
      const table = cell.closest('table')
      const bodyRows = [...table.tBodies].flatMap((body) => [...body.rows])
      return {
        // A rowSpan of 0 spans the rest of its row group.
        spans: [...(table.tHead?.rows ?? []), ...bodyRows]
          .flatMap((row) => [...row.cells])
          .some((each) => each.colSpan > 1 || each.rowSpan !== 1),
        cells: bodyRows.map(
          (row) => row.cells[cell.cellIndex]?.textContent ?? null,
        ),
      }
    })
    assert.ok(
      !spans,
      `cannot read the cells of the "${name}" column: its table has a cell with colspan or rowspan greater than 1 (or rowspan 0), so a cell's position does not give its column`,
    )
    const missing = cells.indexOf(null)
    assert.equal(
      missing,
      -1,
      `body row ${missing + 1} of the table has no cell in the "${name}" column`,
    )
    const read = cells.map(collapsed).join(', ')
    assert.equal(
      read,
      text,
      `expected the cells of the "${name}" column to read "${text}", but they read "${read}"`,
    )
  },

  'at most one column of each table is sorted': async ({ page }) => {
    for (const headers of await headerSortStates(page)) {
      const sorted = headers.filter(
        ({ value }) => value === 'ascending' || value === 'descending',
      )
      assert.ok(
        sorted.length <= 1,
        `expected at most one sorted column in each table, but ${sorted.map(({ name }) => `"${name}"`).join(', ')} are sorted`,
      )
    }
  },

  "every column header's sort state is ascending, descending or none": async ({
    page,
  }) => {
    for (const { name, value } of (await headerSortStates(page)).flat()) {
      assert.ok(
        value === null || ['ascending', 'descending', 'none'].includes(value),
        `expected every column header's aria-sort to be "ascending", "descending" or "none", but the header of the "${name}" column has aria-sort="${value}"`,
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

  'the {string} {owner} controls the {string} {popup}': async (
    { page },
    name,
    ownerRole,
    popupName,
    popupRole,
  ) => {
    const popup = `the ${popupRole} named "${popupName}"`
    const control = await container(page, ownerRole, name)
    const subject = `the ${ownerRole} named "${name}"`
    const ids = await idReferences(control, 'aria-controls')
    assert.equal(
      ids.length,
      1,
      `expected ${subject} to name exactly one id in aria-controls, that of ${popup}, found ${ids.length}`,
    )
    const controlled = page.locator(`id=${ids[0]}`)
    const count = await controlled.count()
    assert.equal(
      count,
      1,
      `expected exactly one element with id "${ids[0]}", which ${subject} names as ${popup}, found ${count}`,
    )
    let matches = false
    for (const element of await namedElements(page, popupRole, popupName)) {
      matches ||= (await element.and(controlled).count()) === 1
    }
    assert.ok(
      matches,
      `expected the element with id "${ids[0]}", which ${subject} controls, to be ${popup}`,
    )
  },

  'the {string} {owner} is described by the {string} tooltip': async (
    { page },
    name,
    ownerRole,
    tooltipName,
  ) => {
    const tooltip = `the tooltip named "${tooltipName}"`
    const control = await container(page, ownerRole, name)
    const tooltips = await namedElements(page, 'tooltip', tooltipName)
    assert.equal(
      tooltips.length,
      1,
      `expected exactly one tooltip named "${tooltipName}" to describe the ${ownerRole} named "${name}", found ${tooltips.length}`,
    )
    const id = await tooltips[0].getAttribute('id')
    const ids = await idReferences(control, 'aria-describedby')
    assert.ok(
      id && ids.includes(id),
      `expected the ${ownerRole} named "${name}" to list the id of ${tooltip} ("${id ?? ''}") in aria-describedby, but it lists "${ids.join(' ')}"`,
    )
    const count = await page.locator(`id=${id}`).count()
    assert.equal(
      count,
      1,
      `expected exactly one element with id "${id}", ${tooltip}, found ${count}`,
    )
  },

  'the {string} {popup} is open': async ({ page }, name, role) => {
    await openPopup(page, role, name)
  },

  'the {string} {popup} is closed': async ({ page }, name, role) => {
    for (const element of await namedElements(page, role, name)) {
      assert.ok(
        !(await element.isVisible()),
        `expected the ${role} named "${name}" to be closed, but it is visible`,
      )
    }
  },

  'the {string} {popup} is in the top layer': async ({ page }, name, role) => {
    const found = await openPopup(page, role, name)
    const inTopLayer = await found.evaluate((element) =>
      element.matches(':popover-open, :modal'),
    )
    assert.ok(
      inTopLayer,
      `expected the ${role} named "${name}" to be in the top layer, but it is neither a shown popover nor a modal dialog`,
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
      lastAction.pattern === 'I press {key} on the {string} button' ||
      lastAction.pattern === 'I press {key} on the {string} {element}'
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

  'the {string} combobox is expanded': async ({ page }, name) => {
    await comboboxExpanded(page, name, 'true')
  },

  'the {string} combobox is collapsed': async ({ page }, name) => {
    await comboboxExpanded(page, name, 'false')
  },

  'the active option of the {string} combobox is {string}': async (
    { page },
    name,
    optionName,
  ) => {
    const found = await combobox(page, name)
    const subject = `the combobox named "${name}"`
    const ids = await idReferences(found, 'aria-activedescendant')
    assert.equal(
      ids.length,
      1,
      `expected ${subject} to name exactly one id in aria-activedescendant, found ${ids.length}`,
    )
    const active = page.locator(`id=${ids[0]}`)
    const count = await active.count()
    assert.equal(
      count,
      1,
      `expected exactly one element with id "${ids[0]}", the active option of ${subject}, found ${count}`,
    )
    const option = page
      .getByRole('option', { name: optionName, exact: true })
      .and(active)
      .filter({ visible: true })
    assert.equal(
      await option.count(),
      1,
      `expected the active option of ${subject} to be a shown option named "${optionName}", but it is "${collapsed(await active.textContent())}" (id "${ids[0]}"), ${(await active.isVisible()) ? 'shown' : 'not shown'}`,
    )
  },

  'the {string} combobox has no active option': async ({ page }, name) => {
    const found = await combobox(page, name)
    const id = await found.getAttribute('aria-activedescendant')
    assert.ok(
      id === null || id === '',
      `expected the combobox named "${name}" to have no active option, but aria-activedescendant is "${id}"`,
    )
  },

  'the options of the {string} listbox read {string}': async (
    { page },
    name,
    text,
  ) => {
    const listbox = await container(page, 'listbox', name)
    const texts = await listbox.getByRole('option').allTextContents()
    const read = texts.map(collapsed).join(', ')
    assert.equal(
      read,
      text,
      `expected the options of the "${name}" listbox to read "${text}", but they read "${read}"`,
    )
  },

  'I press the {string} option': async ({ page }, name) => {
    const found = page
      .getByRole('option', { name, exact: true })
      .filter({ visible: true })
    const count = await found.count()
    assert.equal(
      count,
      1,
      `expected exactly one shown option named "${name}", found ${count}`,
    )
    await found.click()
  },

  'the {string} combobox is expanded exactly when the {string} listbox is open':
    async ({ page }, name, listboxName) => {
      const found = await combobox(page, name)
      const state = await found.getAttribute('aria-expanded')
      const listbox = page.getByRole('listbox', {
        name: listboxName,
        exact: true,
      })
      const count = await listbox.count()
      assert.ok(
        count <= 1,
        `expected at most one listbox named "${listboxName}", found ${count}`,
      )
      const open = count === 1 && (await listbox.isVisible())
      assert.equal(
        open,
        state === 'true',
        `the listbox named "${listboxName}" is ${open ? 'open' : 'not open'} while the combobox named "${name}" has aria-expanded="${state}"`,
      )
    },

  'only the active option of the {string} combobox is selected': async (
    { page },
    name,
  ) => {
    const found = await combobox(page, name)
    const subject = `the combobox named "${name}"`
    const active = (await found.getAttribute('aria-activedescendant')) || null
    const ids = await idReferences(found, 'aria-controls')
    const controlled = ids.length === 1 ? page.locator(`id=${ids[0]}`) : null
    const count = controlled ? await controlled.count() : 0
    const absent = ids.length <= 1 && count === 0
    if (
      absent &&
      active === null &&
      (await found.getAttribute('aria-expanded')) !== 'true'
    ) {
      return
    }
    assert.equal(
      ids.length,
      1,
      `expected ${subject} to name exactly one listbox in aria-controls, found ${ids.length}`,
    )
    assert.equal(
      count,
      1,
      `expected exactly one element with id "${ids[0]}", which ${subject} controls, found ${count}`,
    )
    assert.equal(
      await controlled
        .and(page.getByRole('listbox', { includeHidden: true }))
        .count(),
      1,
      `expected the element with id "${ids[0]}", which ${subject} controls, to be a listbox`,
    )
    const selected = await controlled
      .getByRole('option', { selected: true, includeHidden: true })
      .evaluateAll((elements) => elements.map((element) => element.id))
    assert.deepEqual(
      selected,
      active === null ? [] : [active],
      `expected ${active === null ? 'no option' : `only the active option (id "${active}")`} of ${subject} to be selected, but the selected options have the ids ${JSON.stringify(selected)}`,
    )
  },

  'the cell of the {string} button is selected': async ({ page }, name) => {
    await cellSelected(page, name, 'true')
  },

  'the cell of the {string} button is not selected': async ({ page }, name) => {
    await cellSelected(page, name, 'false')
  },

  'every grid has at most one selected cell': async ({ page }) => {
    for (const { grid, name } of await grids(page)) {
      const count = await grid
        .locator('[aria-selected="true"]')
        .and(page.getByRole('gridcell', { includeHidden: true }))
        .count()
      assert.ok(
        count <= 1,
        `expected at most one selected cell in each grid, but the grid "${name}" has ${count}`,
      )
    }
  },

  'the {string} button is current': async ({ page }, name) => {
    const value = await currentValue(page, 'button', name)
    assert.ok(
      isCurrent(value),
      `expected the button named "${name}" to be current, but it ${value === null ? 'has no aria-current' : `has aria-current="${value}"`}`,
    )
  },

  'the {string} button is not current': async ({ page }, name) => {
    const value = await currentValue(page, 'button', name)
    assert.ok(
      !isCurrent(value),
      `expected the button named "${name}" not to be current, but it has aria-current="${value}"`,
    )
  },

  'the {string} button is disabled': async ({ page }, name) => {
    assert.ok(
      await isDisabled(page, name),
      `expected the button named "${name}" to be disabled`,
    )
  },

  'the {string} button is not disabled': async ({ page }, name) => {
    assert.ok(
      !(await isDisabled(page, name)),
      `expected the button named "${name}" not to be disabled`,
    )
  },

  'every grid has one tab stop': async ({ page }) => {
    for (const { grid, name } of await grids(page)) {
      await tabStop(grid, 'grid', name)
    }
  },
}
