/**
 * The StrykerJS configuration: mutation testing of the behaviour code, killed
 * only by the behaviour harness's specification scenarios and invariant walks
 * on the React targets (`browser/mutation.spec.mjs`). An oracle path
 * (oracle.mjs): a person approves every change here, including the threshold
 * and the equivalent-mutant list.
 *
 * Run from the repository root (Stryker mutates only files under its working
 * directory), with `pnpm --filter @pathableai/behaviour-harness test:mutation`,
 * after `pnpm --filter @pathableai/styles build`. docs/testing/behaviour-specifications.md
 * (Mutation testing) says what runs when.
 *
 * The built Storybook is the one build: `buildCommand` instruments the
 * sources in place, builds `@pathableai/react` and Storybook from them once,
 * and the Playwright run picks the active mutant in the browser
 * (`__stryker__.activeMutant`, set from `__STRYKER_ACTIVE_MUTANT__`).
 */

import process from 'node:process'
import { assertBoundsNotLowered } from './mutation-bounds.mjs'
import { allMutatorNames } from './mutator-names.mjs'
import { behaviourCode } from './target.mjs'
import { targets } from './targets.mjs'

// The mutation run never uses lower bounds than the conformance runs.
assertBoundsNotLowered()

/**
 * Mutants that cannot change behaviour, excluded with the reason. This is the
 * only place an equivalent mutant is recorded: an inline `Stryker disable`
 * comment in source is a suppression and is forbidden (AGENTS.md, "No check
 * suppressions"; `equivalent-mutants.test.mjs`). Each entry matches exactly
 * one mutant of Stryker's JSON report: its `location` (1-based `start` and
 * `end`), `mutatorName` and `replacement`, in the repository-relative `file`.
 * `mutation-summary.mjs` leaves a matched mutant out of the score, lists it
 * with its reason, and fails when an entry matches no mutant or more than one.
 *
 * @type {{
 *   file: string,
 *   mutator: string,
 *   replacement: string,
 *   start: { line: number, column: number },
 *   end: { line: number, column: number },
 *   reason: string,
 * }[]}
 */
export const equivalentMutants = []

// The maintainer set 55 from the first full run (issue #1168), which scored
// 55.88% (57 of 102 mutants detected). `mutation-summary.mjs` fails the job
// when the score, recomputed without the equivalent mutants, is below it.
export const breakThreshold = 55

// `STRYKER_MUTATE` (a JSON array of `path` or `path:start-end` patterns, from
// mutation-scope.mjs) narrows a run to the changed lines; unset, every
// behaviour-code file is mutated.
const allCode = behaviourCode(targets)
const mutate = process.env.STRYKER_MUTATE
  ? JSON.parse(process.env.STRYKER_MUTATE)
  : allCode
for (const pattern of mutate) {
  const file = pattern.replace(/:\d+(?:-\d+)?$/, '')
  if (!allCode.includes(file)) {
    throw new Error(`STRYKER_MUTATE: ${pattern} is not behaviour code`)
  }
}

// `STRYKER_MUTATORS` (a JSON array of mutator names) is a shard's own group of
// mutators; every other mutator Stryker knows is excluded. Shards split a run
// by mutator; a mutator over the shard cap is split further by line ranges cut
// where none of its mutants crosses, so no mutant is lost at a range's edge.
const knownMutators = allMutatorNames()
const mutators = process.env.STRYKER_MUTATORS
  ? JSON.parse(process.env.STRYKER_MUTATORS)
  : knownMutators
const unknownMutators = mutators.filter((name) => !knownMutators.includes(name))
if (unknownMutators.length > 0) {
  throw new Error(
    `STRYKER_MUTATORS: unknown mutator ${unknownMutators.join(', ')}`,
  )
}

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'command',
  commandRunner: {
    command:
      'pnpm --filter @pathableai/behaviour-harness exec playwright test --project=mutation --max-failures=1',
  },
  coverageAnalysis: 'off',
  // The sources are the packages' own: pnpm keeps per-package node_modules,
  // which Stryker's sandbox does not copy. Stryker puts the originals back
  // when it ends.
  inPlace: true,
  // Two workers per runner, each with its own Playwright and Storybook server.
  concurrency: 2,
  buildCommand: 'pnpm --filter @pathable/storybook build',
  mutate,
  mutator: {
    excludedMutations: knownMutators.filter((name) => !mutators.includes(name)),
  },
  // Stryker's default glob also reaches fixtures/**/*.jsx, which the Storybook
  // generator reads; mark only the mutated files, which the React build
  // type-checks after instrumentation.
  disableTypeChecks: `{${allCode.join(',')}}`,
  tempDirName: '.stryker-tmp',
  reporters: ['json', 'clear-text', 'progress'],
  jsonReporter: { fileName: 'reports/mutation/mutation.json' },
  // A run is long: the dry run is one whole conformance run.
  dryRunTimeoutMinutes: 120,
  timeoutMS: 5 * 60 * 1000,
  // Stryker's own gate stays off: `breakThreshold` above is the gate, applied
  // by mutation-summary.mjs after the equivalent mutants are left out.
  thresholds: { high: 90, low: 70, break: null },
}
