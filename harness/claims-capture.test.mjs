import assert from 'node:assert/strict'
import test from 'node:test'

import { chromium } from 'playwright'

import { capture, installVisual } from './claims-visual.mjs'

// The link is not rendered below 40em, and the page is taller than the viewport.
const PAGE = `<style>
  body { margin: 0; background: #ffffff }
  nav { display: none; padding: 16px }
  @media (min-width: 40em) { nav { display: block } }
  a:focus-visible { outline: 4px solid #ff0000; outline-offset: 0 }
</style>
<div id="fixture"><nav><a href="#x">Section one</a></nav></div>
<div style="height: 2000px"></div>`

/** A tab-focused link and a kit whose screenshots `disturbs(n)` precedes with Chromium's transient viewport. */
async function focusedKit(t, disturbs) {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const viewport = { width: 1280, height: 800 }
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 })
  await page.setContent(PAGE)
  await page.evaluate(installVisual)
  await page.keyboard.press('Tab')
  const nextFrame = () =>
    page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => resolve())),
    )
  let shots = 0
  const wrapped = {
    evaluate: (...args) => page.evaluate(...args),
    mouse: page.mouse,
    screenshot: async (options) => {
      shots += 1
      if (disturbs(shots)) {
        await page.setViewportSize({ width: 1, height: 1 })
        await nextFrame()
        await page.setViewportSize(viewport)
      }
      return page.screenshot(options)
    },
  }
  return { page, kit: { page: wrapped, condition: {}, pointer: null } }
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

test('a capture that is disturbed every time rejects and names the disturbance', async (t) => {
  const { kit } = await focusedKit(t, () => true)

  await assert.rejects(capture(kit), {
    name: 'Error',
    message: /resized or blurred the page during each of \d+ captures/,
  })
})
