import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { repositoryFeaturePaths } from '../check.mjs'
import { loadFeature } from '../feature.mjs'
import { createAxeChecker } from '../a11y.mjs'
import { runScenarios } from '../run.mjs'
import { createRunner } from '../runner.mjs'
import { defineTarget } from '../target.mjs'
import { walkFeature } from '../walk.mjs'
import { walkBounds } from '../walk-config.mjs'

// Shared by react.spec.mjs and mutation.spec.mjs.

/** The repository accordion specification, with every declared target. */
export function repositoryAccordion() {
  const paths = repositoryFeaturePaths().filter((path) =>
    path.endsWith('accordion.feature'),
  )
  expect(paths).toHaveLength(1)
  return loadFeature(readFileSync(paths[0], 'utf8'), paths[0])
}

/** The specification governing `targets` alone. */
export const governing = (...targets) => ({ ...repositoryAccordion(), targets })

/** `target` with only `example`. */
export const only = (target, example) =>
  defineTarget({
    name: target.name,
    modules: target.modules,
    examples: { [example]: target.examples[example] },
    maxOpen: Object.hasOwn(target.maxOpen, example)
      ? { [example]: target.maxOpen[example] }
      : {},
  })

/**
 * Defines the conformance tests of one target: the specification's scenarios,
 * the exhaustive walk of each example and the seeded random runs, at
 * `walkBounds()`. `react.spec.mjs` and `mutation.spec.mjs` both call it, so
 * the tests that kill mutants are the conformance tests.
 *
 * @param {import('../target.mjs').Target} target
 * @param {{ scenarios: string, walk: (example: string) => string, random: string }} titles
 */
export function defineConformanceTests(target, titles) {
  test(titles.scenarios, async ({ page }) => {
    test.setTimeout(1_800_000)
    expect(await runScenarios(page, governing(target))).toEqual([])
  })

  for (const example of Object.keys(target.examples)) {
    test(titles.walk(example), async ({ page }) => {
      test.setTimeout(1_800_000)
      const services = { runner: createRunner(), axe: createAxeChecker() }
      expect(
        await walkFeature(
          page,
          governing(only(target, example)),
          { ...walkBounds(), runs: 0 },
          services,
        ),
      ).toEqual([])
    })
  }

  test(titles.random, async ({ page }) => {
    test.setTimeout(1_800_000)
    // Length 0 walks only each example's initial state, which the exhaustive
    // walks cover, so this test adds only the random runs.
    const services = { runner: createRunner(), axe: createAxeChecker() }
    expect(
      await walkFeature(
        page,
        governing(target),
        { ...walkBounds(), length: 0 },
        services,
      ),
    ).toEqual([])
  })
}
