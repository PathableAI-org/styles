import assert from 'node:assert/strict'
import test from 'node:test'

import { chromium } from 'playwright'

import { capture, installVisual } from './claims-visual.mjs'

// The link is not rendered below 40em. The page fits the viewport, so Chromium
// never shrinks it during a capture: only the disturbances a test injects occur.
const PAGE = `<style>
  body { margin: 0; background: #ffffff }
  nav { display: none; padding: 16px }
  @media (min-width: 40em) { nav { display: block } }
  a:focus-visible { outline: 4px solid #ff0000; outline-offset: 0 }
</style>
<div id="fixture"><nav><a href="#x">Section one</a></nav></div>`

const VIEWPORT = { width: 1280, height: 800 }

/** Waits for a frame, so a pending resize event is dispatched. */
const nextFrame = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => resolve())),
  )

/** Gives the page another viewport size for one frame, then the old one. */
const resizeBriefly = (size) => async (page) => {
  await page.setViewportSize(size)
  await nextFrame(page)
  await page.setViewportSize(VIEWPORT)
}

/**
 * A tab-focused link and a kit whose screenshot number `n` is preceded by
 * `disturb` when `disturbs(n)`; by default Chromium's transient viewport.
 */
async function focusedKit(
  t,
  disturbs,
  disturb = resizeBriefly({ width: 1, height: 1 }),
) {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
  })
  await page.setContent(PAGE)
  await page.evaluate(installVisual)
  await page.keyboard.press('Tab')
  let shots = 0
  const wrapped = {
    evaluate: (...args) => page.evaluate(...args),
    mouse: page.mouse,
    screenshot: async (options) => {
      shots += 1
      if (disturbs(shots)) await disturb(page)
      return page.screenshot(options)
    },
  }
  return {
    page,
    kit: { page: wrapped, condition: {}, pointer: null },
    shots: () => shots,
  }
}

test('a capture that Chromium disturbs is taken again with the link focused and its ring drawn', async (t) => {
  const { page, kit } = await focusedKit(t, (shot) => shot === 1)

  const image = await capture(kit)

  assert.equal(
    await page.evaluate(() => document.activeElement.textContent),
    'Section one',
  )
  const box = await page.locator('a').boundingBox()
  const x = Math.floor(box.x + box.width / 2)
  const y = Math.floor(box.y - 2)
  const i = (y * image.width + x) * 4
  assert.deepEqual([...image.data.subarray(i, i + 3)], [255, 0, 0])
})

test('a capture during which the viewport only resizes is taken again', async (t) => {
  // Wider than 40em, so the link stays rendered and keeps focus.
  const { page, kit, shots } = await focusedKit(
    t,
    (shot) => shot === 1,
    resizeBriefly({ width: 1000, height: 800 }),
  )

  await capture(kit)

  assert.equal(shots(), 2)
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent),
    'Section one',
  )
})

test('a capture during which the focused link is only blurred is taken again with it focused', async (t) => {
  const { page, kit, shots } = await focusedKit(
    t,
    (shot) => shot === 1,
    (target) => target.evaluate(() => document.activeElement.blur()),
  )

  await capture(kit)

  assert.equal(shots(), 2)
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent),
    'Section one',
  )
})

test('a capture that is disturbed every time rejects and names the disturbance', async (t) => {
  const { kit } = await focusedKit(t, () => true)

  await assert.rejects(capture(kit), {
    name: 'Error',
    message: /resized or blurred the page during each of \d+ captures/,
  })
})
