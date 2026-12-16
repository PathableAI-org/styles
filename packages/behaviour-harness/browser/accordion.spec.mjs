import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { repositoryFeaturePaths } from '../check.mjs'
import { focusFacts } from '../focus-facts.mjs'
import { loadFeature } from '../feature.mjs'
import { createRunner } from '../runner.mjs'
import { runFeature } from '../run.mjs'
import { defineTarget } from '../target.mjs'
import { reference } from '../targets.mjs'
import { walkBounds } from '../walk-config.mjs'

const FOCUS = `@target:reference
Feature: Planted focus

  @invariant
  Scenario: Focus never leaves the page without a cause
    Given the "Accordion" example
    Then focus is not lost
`

const BOUNDS = { length: 2, seed: 1, runs: 0, runLength: 2, maxPanels: 3 }

/** A target whose examples run `fault` in the page after the reference render. */
function faulty(fault) {
  return defineTarget({
    name: 'reference',
    examples: Object.fromEntries(
      Object.entries(reference.examples).map(([name, render]) => [
        name,
        async (page, options) => {
          await render(page, options)
          await page.evaluate(fault)
        },
      ]),
    ),
    maxOpen: reference.maxOpen,
  })
}

const load = (target) => loadFeature(FOCUS, 'planted.feature', [target])

// Pressing a button replaces it with a fresh copy, so focus drops to the body.
function replacesFocusedButton() {
  for (const button of document.querySelectorAll('button[aria-controls]')) {
    button.addEventListener('click', () => {
      const copy = button.cloneNode(true)
      button.replaceWith(copy)
    })
  }
}

// Pressing a button moves focus to the main region, not to the body. A link
// before it keeps Shift+Tab from main on the page.
function movesFocusElsewhere() {
  const link = document.createElement('a')
  link.href = '#'
  link.textContent = 'Top'
  document.body.prepend(link)
  const main = document.querySelector('main')
  main.tabIndex = -1
  for (const button of document.querySelectorAll('button[aria-controls]')) {
    button.addEventListener('click', () => main.focus())
  }
}

// Tab on a middle button blurs it and stays on the page: focus drops to the body.
function tabDropsFocusFromMiddleButton() {
  const buttons = document.querySelectorAll('button[aria-controls]')
  buttons[1].addEventListener('keydown', (event) => {
    if (event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault()
      event.target.blur()
    }
  })
}

test('V-007: the repository accordion feature passes on the reference target with default bounds', async ({
  page,
}) => {
  test.setTimeout(900_000)
  const paths = repositoryFeaturePaths().filter((path) =>
    path.endsWith('accordion.feature'),
  )
  expect(paths).toHaveLength(1)
  const model = loadFeature(readFileSync(paths[0], 'utf8'), paths[0])
  expect(await runFeature(page, model, { bounds: walkBounds() })).toEqual([])
})

test('a target that drops focus to the body fails the focus invariant', async ({
  page,
}) => {
  const failures = await runFeature(page, load(faulty(replacesFocusedButton)), {
    bounds: BOUNDS,
  })
  expect(failures.length).toBeGreaterThan(0)
  expect(failures[0]).toContain('focus is not lost')
  expect(failures[0]).toContain('I press the')
})

test('a target that keeps focus passes the focus invariant', async ({
  page,
}) => {
  expect(
    await runFeature(page, load(faulty(movesFocusElsewhere)), {
      bounds: BOUNDS,
    }),
  ).toEqual([])
  expect(await runFeature(page, load(reference), { bounds: BOUNDS })).toEqual(
    [],
  )
})

test('a target where Tab on a middle button drops focus to the body fails the focus invariant', async ({
  page,
}) => {
  const failures = await runFeature(
    page,
    load(faulty(tabDropsFocusFromMiddleButton)),
    { bounds: BOUNDS },
  )
  expect(failures.length).toBeGreaterThan(0)
  expect(failures[0]).toContain('focus is not lost')
  expect(failures[0]).toContain('Tab')
})

test('Tab out of the last button on the reference passes the focus invariant', async ({
  page,
}) => {
  const world = { page, target: reference }
  const runner = createRunner()
  await reference.examples.Accordion(page, { panels: 3 })
  await page.getByRole('button').last().focus()
  await runner.run(world, 'I press Tab')
  await runner.run(world, 'focus is not lost')
})

const THREE = '<button>A</button><button>B</button><button>C</button>'

test('Shift+Tab on the first named button passes although focus was on the last', async ({
  page,
}) => {
  await page.setContent(THREE)
  await page.getByRole('button', { name: 'C' }).focus()
  const world = { page }
  const runner = createRunner()
  await runner.run(world, 'I press Shift+Tab on the "A" button')
  expect(world.lastAction).toMatchObject({
    focusedBefore: true,
    firstTabbable: true,
    lastTabbable: false,
  })
  await runner.run(world, 'focus is not lost')
})

test('the facts of a named button describe it, with nothing focused before', async ({
  page,
}) => {
  await page.setContent(
    '<button>Section 1</button><button id="m">Section 2</button><button>Section 3</button>',
  )
  await page.evaluate(() => {
    document.getElementById('m').addEventListener('keydown', (event) => {
      if (event.key === 'Tab') {
        event.preventDefault()
        event.target.blur()
      }
    })
  })
  const world = { page }
  const runner = createRunner()
  await runner.run(world, 'I press Tab on the "Section 2" button')
  expect(world.lastAction).toMatchObject({
    focusedBefore: true,
    firstTabbable: false,
    lastTabbable: false,
  })
  await expect(runner.run(world, 'focus is not lost')).rejects.toThrow(
    /focus is not lost|focus was on an element/u,
  )
})

test('links without href, disabled and inert elements are not tabbable', async ({
  page,
}) => {
  await page.setContent(
    '<button id=a>A</button><a id=x>no href</a><fieldset disabled><button id=f>F</button></fieldset><div inert><button id=i>I</button></div>',
  )
  await page.locator('#a').focus()
  expect(await page.evaluate(focusFacts)).toEqual({
    focusedBefore: true,
    firstTabbable: true,
    lastTabbable: true,
  })
})
