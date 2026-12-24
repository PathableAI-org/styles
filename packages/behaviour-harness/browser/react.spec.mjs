import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { expect, test } from '@playwright/test'
import { repositoryFeaturePaths } from '../check.mjs'
import { loadFeature } from '../feature.mjs'
import { createRunner } from '../runner.mjs'
import { createAxeChecker } from '../a11y.mjs'
import { runFeature, runScenarios } from '../run.mjs'
import { walkFeature } from '../walk.mjs'
import { walkNeeds } from '../walk-plan.mjs'
import { defineTarget } from '../target.mjs'
import { react, reactControlled } from '../targets/accordion.mjs'
import { walkBounds } from '../walk-config.mjs'
import { withFault } from './plant-fault.mjs'

// The React targets load the built Storybook (`pnpm --filter @pathable/storybook
// build`) over HTTP. They run every repository behaviour specification on each
// `@pathableai/react` target it declares, as the reference target runs the
// accordion's in accordion.spec.mjs, split into one test per part for the
// reason given there. On the accordion, V-001 covers `react`, V-002
// `react-controlled`.

/** Each repository behaviour specification, with every declared target. */
const specifications = repositoryFeaturePaths().map((path) => ({
  path,
  slug: basename(path, '.feature'),
  model: loadFeature(readFileSync(path, 'utf8'), path),
}))

/** The repository accordion specification, with every declared target. */
function repositoryAccordion() {
  const found = specifications.filter(({ slug }) => slug === 'accordion')
  expect(found).toHaveLength(1)
  return found[0].model
}

/** `model` governing `targets` alone. */
const governingOf = (model, ...targets) => ({ ...model, targets })

/** The accordion specification governing `targets` alone. */
const governing = (...targets) => governingOf(repositoryAccordion(), ...targets)

/** `target` with only `example`. */
const only = (target, example) =>
  defineTarget({
    name: target.name,
    package: target.package,
    modules: target.modules,
    configurable: target.configurable,
    examples: { [example]: target.examples[example] },
    maxOpen: Object.hasOwn(target.maxOpen ?? {}, example)
      ? { [example]: target.maxOpen[example] }
      : {},
  })

/** The accordion's claim for each of its React targets. */
const ACCORDION_CLAIMS = { react: 'V-001', 'react-controlled': 'V-002' }

for (const target of [react, reactControlled]) {
  test(`${ACCORDION_CLAIMS[target.name]}: the repository accordion specification declares the ${target.name} target`, () => {
    expect(repositoryAccordion().targets).toContain(target)
  })
}

for (const { slug, model } of specifications) {
  for (const target of model.targets.filter(
    (each) => each.package === '@pathableai/react',
  )) {
    const claim = slug === 'accordion' && ACCORDION_CLAIMS[target.name]
    const prefix = claim ? `${claim}: ` : ''
    // Titles must be unique; the accordion's name no specification in them.
    const of = slug === 'accordion' ? '' : ` of the ${slug} specification`

    test(`${prefix}the repository ${slug} scenarios pass on the ${target.name} target`, async ({
      page,
    }) => {
      test.setTimeout(1_800_000)
      expect(await runScenarios(page, governingOf(model, target))).toEqual([])
    })

    for (const example of Object.keys(target.examples)) {
      test(`${prefix}the exhaustive walk on the "${example}" example${of} passes on the ${target.name} target with default bounds`, async ({
        page,
      }) => {
        test.setTimeout(1_800_000)
        const services = { runner: createRunner(), axe: createAxeChecker() }
        expect(
          await walkFeature(
            page,
            governingOf(model, only(target, example)),
            { ...walkBounds(), runs: 0 },
            services,
            ['default'],
          ),
        ).toEqual([])
      })
    }

    // A narrow walk is its own test, so that `--shard` can split a target.
    const { narrow } = walkNeeds(model.scenarios, createRunner().match)
    for (const example of narrow) {
      test(`${prefix}the narrow walk on the "${example}" example${of} passes on the ${target.name} target with default bounds`, async ({
        page,
      }) => {
        test.setTimeout(1_800_000)
        const services = { runner: createRunner(), axe: createAxeChecker() }
        expect(
          await walkFeature(
            page,
            governingOf(model, only(target, example)),
            { ...walkBounds(), runs: 0 },
            services,
            ['narrow'],
          ),
        ).toEqual([])
      })
    }

    if (!target.configurable) continue

    test(`${prefix}the seeded random runs${of} pass on the ${target.name} target with default bounds`, async ({
      page,
    }) => {
      test.setTimeout(1_800_000)
      // Length 0 walks only each example's initial state, which the exhaustive
      // walks above cover, so this test adds only the random runs.
      const services = { runner: createRunner(), axe: createAxeChecker() }
      expect(
        await walkFeature(
          page,
          governingOf(model, target),
          { ...walkBounds(), length: 0 },
          services,
          ['default'],
        ),
      ).toEqual([])
    })
  }
}

// Each fault is planted after React commits, in a listener on the document
// that runs after React's own listener on its root, because React owns the
// DOM and its next render would overwrite an earlier change. A plant uses
// nothing from outside the function: Playwright serializes it into the page.

// Planted after React: in a single-open accordion, every other section goes
// back to the state it had before the press.
function singleOpenKeepsOthers() {
  let before = []
  document.addEventListener(
    'click',
    () => {
      before = [...document.querySelectorAll('button[aria-controls]')].map(
        (button) => [button, button.getAttribute('aria-expanded')],
      )
    },
    true,
  )
  document.addEventListener('click', (event) => {
    const pressed = event.target.closest('button[aria-controls]')
    const accordion = pressed?.closest('.pathable-accordion')
    if (!accordion || accordion.hasAttribute('data-allow-multiple')) return
    for (const [button, state] of before) {
      if (button === pressed || !accordion.contains(button)) continue
      button.setAttribute('aria-expanded', state)
      document.getElementById(button.getAttribute('aria-controls')).hidden =
        state !== 'true'
    }
  })
}

// Plants the variant where the DOM does not follow a changed `expanded`. The
// variant that falls back to the accordion's own state renders the same DOM as
// a working accordion under any parent that stores what the accordion reports,
// so no behaviour step can see it; `packages/react/src/components/Accordion/__tests__/Accordion.test.tsx`
// ('follows expanded and does not change by itself') covers it.
// Planted after React: whatever the parent's `expanded` value becomes, the
// accordion keeps showing the state it had before the press.
function ignoresChangedExpanded() {
  let before = []
  document.addEventListener(
    'click',
    () => {
      before = [...document.querySelectorAll('button[aria-controls]')].map(
        (button) => [button, button.getAttribute('aria-expanded')],
      )
    },
    true,
  )
  document.addEventListener('click', () => {
    for (const [button, state] of before) {
      button.setAttribute('aria-expanded', state)
      document.getElementById(button.getAttribute('aria-controls')).hidden =
        state !== 'true'
    }
  })
}

// Planted after React: a button reports expanded while its panel keeps hidden.
function expandedPanelKeepsHidden() {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('button[aria-controls]')
    if (button?.getAttribute('aria-expanded') === 'true') {
      document.getElementById(button.getAttribute('aria-controls')).hidden =
        true
    }
  })
}

// Planted after React: pressing a button points its aria-controls at an id
// that no element has.
function controlsMissingPanel() {
  document.addEventListener('click', (event) => {
    event.target
      .closest('button[aria-controls]')
      ?.setAttribute('aria-controls', 'no-such-panel')
  })
}

const FAULT_BOUNDS = { length: 1, seed: 1, runs: 0, runLength: 1, maxPanels: 3 }

/** The failures of the specification on `target` with `fault` planted. */
const failuresWith = (page, target, fault) =>
  runFeature(page, governing(withFault(target, fault)), {
    bounds: FAULT_BOUNDS,
  })

test('V-003: single-open that does not close the other sections fails the specification on the react target', async ({
  page,
}) => {
  const failures = (
    await failuresWith(page, react, singleOpenKeepsOthers)
  ).join('\n')
  expect(failures).toContain(
    'Opening a section in a single-open accordion closes the others',
  )
  expect(failures).toContain('at most one panel is expanded')
})

test('V-003: controlled mode that ignores a changed expanded prop fails the specification on the react-controlled target', async ({
  page,
}) => {
  const failures = (
    await failuresWith(page, reactControlled, ignoresChangedExpanded)
  ).join('\n')
  expect(failures).toContain('A click toggles a section')
})

for (const target of [react, reactControlled]) {
  test(`V-003: a button that reports expanded while its panel keeps hidden fails the specification on the ${target.name} target`, async ({
    page,
  }) => {
    const failures = (
      await failuresWith(page, target, expandedPanelKeepsHidden)
    ).join('\n')
    expect(failures).toContain('A click toggles a section')
    expect(failures).toContain(
      'every panel is visible exactly when its button is expanded',
    )
  })

  test(`V-003: aria-controls that names a missing ID fails the specification on the ${target.name} target`, async ({
    page,
  }) => {
    const failures = await failuresWith(page, target, controlsMissingPanel)
    const walks = failures.filter((each) => each.startsWith('walk failed'))
    expect(walks.length).toBeGreaterThan(0)
    for (const walk of walks) {
      expect(walk).toContain('every button names an existing panel')
    }
  })
}
