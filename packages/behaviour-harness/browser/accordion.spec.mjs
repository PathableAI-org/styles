import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { repositoryFeaturePaths } from '../check.mjs'
import { focusFacts } from '../focus-facts.mjs'
import { loadFeature } from '../feature.mjs'
import { createMarkupContract } from '../markup-contract.mjs'
import { createRunner } from '../runner.mjs'
import { createAxeChecker } from '../a11y.mjs'
import { runFeature, runScenarios } from '../run.mjs'
import { walkFeature } from '../walk.mjs'
import { defineTarget } from '../target.mjs'
import { react, reactControlled } from '../targets/accordion.mjs'
import { reference as declared } from '../targets/reference.mjs'
import { withFault } from './plant-fault.mjs'
import { selfTest as reference } from './self-test-target.mjs'
import { walkBounds } from '../walk-config.mjs'

const FOCUS = `@target:reference
Feature: Planted focus

  @invariant
  Scenario: Focus never leaves the page without a cause
    Given the "Accordion" example
    Then focus is not lost
`

/** The planted markup is the accordion's: it has the fixtures' classes and attributes. */
const contract = createMarkupContract('accordion')

const BOUNDS = { length: 2, seed: 1, runs: 0, runLength: 2, maxPanels: 3 }

/** The self-test target with `fault` planted. */
const faulty = (fault) => withFault(reference, fault)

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

/**
 * The whole repository accordion specification, with every target it
 * declares: `targets` (the reference target, faulty or not) in place of the
 * declared reference, plus the declared React targets. Loading needs no
 * Storybook build: a React target starts its server only when it renders.
 */
function loadAccordion(targets = [declared]) {
  const paths = repositoryFeaturePaths().filter((path) =>
    path.endsWith('accordion.feature'),
  )
  expect(paths).toHaveLength(1)
  return loadFeature(readFileSync(paths[0], 'utf8'), paths[0], [
    ...targets,
    react,
    reactControlled,
  ])
}

/**
 * The accordion specification narrowed to the reference-named target. These
 * tests cover the reference target; the React targets have their own tests
 * (`react.spec.mjs`), run in their own CI jobs.
 */
function repositoryAccordion(targets) {
  const model = loadAccordion(targets)
  return {
    ...model,
    targets: model.targets.filter((target) => target.name === declared.name),
  }
}

// V-001 runs what `runFeature` runs, the scenarios and then the walks, split
// into one test per part. Under the Playwright test runner each page call
// costs a little more than the one before it in the same test, so one test
// for the whole specification grows quadratically: at the default bounds it
// ran for more than an hour, against about nine minutes outside the runner.

test('V-001: the repository accordion specification declares the reference target over the canonical fixtures, beside the two React targets', () => {
  expect(loadAccordion().targets).toEqual([declared, react, reactControlled])
  expect(repositoryAccordion().targets).toEqual([declared])
})

test('V-001: the repository accordion scenarios pass on the reference target', async ({
  page,
}) => {
  expect(await runScenarios(page, repositoryAccordion())).toEqual([])
})

for (const example of Object.keys(declared.examples)) {
  test(`V-001: the exhaustive walk on the "${example}" example passes with default bounds`, async ({
    page,
  }) => {
    test.setTimeout(1_800_000)
    const model = repositoryAccordion()
    const only = defineTarget({
      name: declared.name,
      package: declared.package,
      modules: declared.modules,
      configurable: declared.configurable,
      examples: { [example]: declared.examples[example] },
      maxOpen: Object.hasOwn(declared.maxOpen, example)
        ? { [example]: declared.maxOpen[example] }
        : {},
    })
    const services = { runner: createRunner(), axe: createAxeChecker() }
    expect(
      await walkFeature(
        page,
        { ...model, targets: [only] },
        { ...walkBounds(), runs: 0 },
        services,
      ),
    ).toEqual([])
  })
}

test('V-001: the seeded random runs pass with default bounds', async ({
  page,
}) => {
  test.setTimeout(1_800_000)
  // Length 0 walks only each example's initial state, which the exhaustive
  // walks above cover, so this test adds only the random runs.
  const services = { runner: createRunner(), axe: createAxeChecker() }
  expect(
    await walkFeature(
      page,
      repositoryAccordion(),
      { ...walkBounds(), length: 0 },
      services,
    ),
  ).toEqual([])
})

/** The declared reference target with `fault` planted. */
const declaredWith = (fault) => withFault(declared, fault)

// Planted after the reference behaviour: in a single-open accordion, every
// other section goes back to the state it had before the press.
function singleOpenKeepsOthers() {
  for (const accordion of document.querySelectorAll('.pathable-accordion')) {
    if (accordion.hasAttribute('data-allow-multiple')) continue
    const buttons = [...accordion.querySelectorAll('button[aria-controls]')]
    let before = []
    accordion.addEventListener(
      'click',
      () => {
        before = buttons.map((each) => each.getAttribute('aria-expanded'))
      },
      true,
    )
    for (const [index, button] of buttons.entries()) {
      button.addEventListener('click', () => {
        for (const [other, state] of before.entries()) {
          if (other === index) continue
          buttons[other].setAttribute('aria-expanded', state)
          document.getElementById(
            buttons[other].getAttribute('aria-controls'),
          ).hidden = state !== 'true'
        }
      })
    }
  }
}

// Planted after the reference behaviour: in a multiple-open accordion,
// expanding a section collapses every other one.
function multipleOpenClosesOthers() {
  for (const accordion of document.querySelectorAll(
    '.pathable-accordion[data-allow-multiple]',
  )) {
    const buttons = [...accordion.querySelectorAll('button[aria-controls]')]
    for (const button of buttons) {
      button.addEventListener('click', () => {
        if (button.getAttribute('aria-expanded') !== 'true') return
        for (const other of buttons) {
          if (other === button) continue
          other.setAttribute('aria-expanded', 'false')
          document.getElementById(other.getAttribute('aria-controls')).hidden =
            true
        }
      })
    }
  }
}

// Planted after the reference behaviour: a button reports expanded while its
// panel keeps hidden.
function expandedPanelKeepsHidden() {
  for (const button of document.querySelectorAll('button[aria-controls]')) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-expanded') === 'true') {
        document.getElementById(button.getAttribute('aria-controls')).hidden =
          true
      }
    })
  }
}

const FAULT_BOUNDS = { length: 1, seed: 1, runs: 0, runLength: 1, maxPanels: 3 }

test('V-003: single-open that does not close the other sections fails the specification', async ({
  page,
}) => {
  const failures = await runFeature(
    page,
    repositoryAccordion([declaredWith(singleOpenKeepsOthers)]),
    { bounds: FAULT_BOUNDS },
  )
  expect(failures.join('\n')).toContain(
    'Opening a section in a single-open accordion closes the others',
  )
  expect(failures.join('\n')).toContain('at most one panel is expanded')
})

test('V-003: multiple-open that closes the other sections fails the specification', async ({
  page,
}) => {
  const failures = await runFeature(
    page,
    repositoryAccordion([declaredWith(multipleOpenClosesOthers)]),
    { bounds: FAULT_BOUNDS },
  )
  expect(failures.join('\n')).toContain(
    'Opening a section in a multiple-open accordion leaves the others',
  )
})

test('V-003: a button that reports expanded while its panel keeps hidden fails the specification', async ({
  page,
}) => {
  const failures = await runFeature(
    page,
    repositoryAccordion([declaredWith(expandedPanelKeepsHidden)]),
    { bounds: FAULT_BOUNDS },
  )
  const all = failures.join('\n')
  expect(all).toContain('A click toggles a section')
  expect(all).toContain(
    'every panel is visible exactly when its button is expanded',
  )
})

// Planted after the reference behaviour: a collapsed panel is hidden by a rule
// in a style element in the head, not by the hidden attribute, so it is still
// not visible. The fault keeps the ids of the panels it hides: a panel's id
// joins the set when it collapses and leaves it, alone, when it expands, and
// the sheet is written from the set.
function collapsedPanelHiddenByStyle() {
  const sheet = document.createElement('style')
  document.head.append(sheet)
  const hidden = new Set()
  for (const button of document.querySelectorAll('button[aria-controls]')) {
    button.addEventListener('click', () => {
      const panel = document.getElementById(
        button.getAttribute('aria-controls'),
      )
      if (button.getAttribute('aria-expanded') !== 'true') {
        panel.hidden = false
        hidden.add(panel.id)
      } else {
        hidden.delete(panel.id)
      }
      sheet.textContent = [...hidden]
        .map((id) => `#${CSS.escape(id)} { display: none; }`)
        .join('\n')
    })
  }
}

// Planted after the reference behaviour: pressing a button points its
// aria-controls at an id that no element has.
function controlsMissingPanel() {
  for (const button of document.querySelectorAll('button[aria-controls]')) {
    button.addEventListener('click', () => {
      button.setAttribute('aria-controls', 'no-such-panel')
    })
  }
}

test('a collapsed panel hidden without the hidden attribute fails only the hidden invariant', async ({
  page,
}) => {
  const failures = await runFeature(
    page,
    repositoryAccordion([declaredWith(collapsedPanelHiddenByStyle)]),
    { bounds: FAULT_BOUNDS },
  )
  expect(failures.length).toBeGreaterThan(0)
  for (const failure of failures) {
    expect(failure).toContain(
      'every panel has hidden exactly when its button is collapsed',
    )
  }
})

test('a button whose aria-controls names no element fails the existing-panel invariant', async ({
  page,
}) => {
  const failures = await runFeature(
    page,
    repositoryAccordion([declaredWith(controlsMissingPanel)]),
    { bounds: FAULT_BOUNDS },
  )
  const walks = failures.filter((each) => each.startsWith('walk failed'))
  expect(walks.length).toBeGreaterThan(0)
  for (const walk of walks) {
    expect(walk).toContain('every button names an existing panel')
  }
})

test('a target that drops focus to the body fails the focus invariant', async ({
  page,
}) => {
  const failures = await runFeature(page, load(faulty(replacesFocusedButton)), {
    bounds: BOUNDS,
    contract,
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
      contract,
    }),
  ).toEqual([])
  expect(
    await runFeature(page, load(reference), { bounds: BOUNDS, contract }),
  ).toEqual([])
})

test('a target where Tab on a middle button drops focus to the body fails the focus invariant', async ({
  page,
}) => {
  const failures = await runFeature(
    page,
    load(faulty(tabDropsFocusFromMiddleButton)),
    { bounds: BOUNDS, contract },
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
    /focus was on an element/u,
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
