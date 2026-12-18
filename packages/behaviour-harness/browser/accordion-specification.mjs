import { readFileSync } from 'node:fs'
import { expect } from '@playwright/test'
import { repositoryFeaturePaths } from '../check.mjs'
import { loadFeature } from '../feature.mjs'
import { defineTarget } from '../target.mjs'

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
