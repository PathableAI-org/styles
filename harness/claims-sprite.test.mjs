import assert from 'node:assert/strict'
import { join } from 'node:path'
import test from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'

import { readPages } from '@pathableai/component-pages'
import { chromium } from 'playwright'

import { scratchOf } from './claims-probes.mjs'
import { planRuns, runWork, selectTargets } from './claims.mjs'

const SPRITE = '/assets/img/sprite.svg'

/** An icon the published sprite draws. */
const icon = (id, glyph) =>
  `<svg id="${id}" width="24" height="24" aria-hidden="true" focusable="false"><use href="${SPRITE}#${glyph}"></use></svg>`

/** The checks that read the icons' pixels: one on its own, and the two compared. */
const CHECKERS = ['colour-alone/distinct', 'forced-colours/regions']

/**
 * Runs two icons' claims through the real runner, with each request for the
 * sprite handled by `answer(route)`, and returns the results of `CHECKERS`.
 */
async function runIcon(t, answer) {
  const launch = chromium.launch.bind(chromium)
  t.mock.method(chromium, 'launch', async (...options) => {
    const browser = await launch(...options)
    const newContext = browser.newContext.bind(browser)
    browser.newContext = async (...settings) => {
      const context = await newContext(...settings)
      const newPage = context.newPage.bind(context)
      context.newPage = async () => {
        const page = await newPage()
        await page.route(`**${SPRITE}`, answer)
        return page
      }
      return context
    }
    return browser
  })
  const scratch = scratchOf({
    icon: {
      fixtures: { pair: `${icon('one', 'schedule')} ${icon('two', 'close')}` },
      regions: [
        { id: 'one-icon', fixture: 'pair', selector: '#one' },
        { id: 'two-icon', fixture: 'pair', selector: '#two' },
      ],
      claims: {
        'colour-alone': {
          cases: ['pair'],
          cues: { pair: 'The glyphs differ.' },
          distinct: [['one-icon', 'two-icon']],
        },
        'forced-colours': {
          cases: ['pair'],
          regions: ['one-icon', 'two-icon'],
        },
      },
    },
  })
  const root = join(scratch, 'fx')
  const pages = readPages(join(scratch, 'components', 'pages'))
  const { work } = planRuns(selectTargets(pages, [], root), root)
  const { results } = await runWork(
    work.filter(
      ({ condition, checks }) =>
        ['width-1280', 'forced-colours-light-width-1280'].includes(condition) &&
        checks.some((checker) => CHECKERS.includes(checker)),
    ),
    root,
  )
  const rows = results.filter(({ checker }) => CHECKERS.includes(checker))
  assert.deepEqual(rows.map(({ checker }) => checker).sort(), CHECKERS)
  return rows
}

test('an icon whose sprite arrives late is measured once it is drawn', async (t) => {
  const rows = await runIcon(t, async (route) => {
    await sleep(800)
    await route.fallback()
  })

  for (const row of rows) assert.equal(row.result, 'pass', JSON.stringify(row))
})

for (const [name, answer, reason] of [
  ['fails', (route) => route.abort(), 'failed to load'],
  ['never ends', () => {}, 'did not load within 10 s'],
]) {
  test(`an icon whose sprite request ${name} is indeterminate and names the sprite`, async (t) => {
    const rows = await runIcon(t, answer)

    for (const row of rows) {
      assert.equal(row.result, 'indeterminate', JSON.stringify(row))
      assert.ok(
        row.detail.includes(`the sprite ${SPRITE} ${reason}`),
        JSON.stringify(row),
      )
    }
  })
}
