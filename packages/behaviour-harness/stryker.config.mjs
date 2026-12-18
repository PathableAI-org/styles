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

import { fileURLToPath } from 'node:url'
import { assertBoundsNotLowered } from './mutation-bounds.mjs'
import { behaviourCode } from './target.mjs'
import { targets } from './targets.mjs'

// The mutation run never uses lower bounds than the conformance runs.
assertBoundsNotLowered()

/**
 * Mutants that cannot change behaviour, excluded with the reason. This is the
 * only place an equivalent mutant is recorded: an inline `Stryker disable`
 * comment in source is a suppression and is forbidden (AGENTS.md, "No check
 * suppressions"; `equivalent-mutants.test.mjs`). Each entry is
 * `{ file, line, column, mutator, reason }`: the repository-relative path, the
 * 1-based line and column where the mutated syntax node starts, the mutator
 * as the report names it (for the reader), and why no behaviour can differ.
 * Stryker skips the whole node at that position, so name the smallest one.
 *
 * @type {{ file: string, line: number, column: number, mutator: string, reason: string }[]}
 */
export const equivalentMutants = []

const here = fileURLToPath(import.meta.url)

/**
 * The Stryker ignorer plugin that applies `equivalentMutants`. It is a plugin
 * of this file: `plugins` below names the file itself.
 */
export const strykerPlugins = [
  {
    kind: 'Ignore',
    name: 'equivalent-mutants',
    value: {
      shouldIgnore(path) {
        const start = path.node?.loc?.start
        if (!start) return undefined
        const filename = String(
          path.hub?.file?.opts?.filename ?? '',
        ).replaceAll('\\', '/')
        const entry = equivalentMutants.find(
          (each) =>
            each.line === start.line &&
            each.column === start.column + 1 &&
            filename.endsWith(each.file),
        )
        return entry ? `equivalent mutant: ${entry.reason}` : undefined
      },
    },
  },
]

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  plugins: ['@stryker-mutator/*', here],
  ignorers: ['equivalent-mutants'],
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
  // One build, one Storybook, one browser at a time.
  concurrency: 1,
  buildCommand: 'pnpm --filter @pathable/storybook build',
  mutate: behaviourCode(targets),
  // Stryker's default glob also reaches fixtures/**/*.jsx, which the Storybook
  // generator reads; mark only the mutated files, which the React build
  // type-checks after instrumentation.
  disableTypeChecks: `{${behaviourCode(targets).join(',')}}`,
  tempDirName: '.stryker-tmp',
  reporters: ['json', 'clear-text', 'progress'],
  jsonReporter: { fileName: 'reports/mutation/mutation.json' },
  // A run is long: the dry run is one whole conformance run.
  dryRunTimeoutMinutes: 120,
  timeoutMS: 5 * 60 * 1000,
  // The maintainer sets `break` from the first full run (issue #1168).
  // Stryker exits non-zero below it, which fails the job.
  thresholds: { high: 90, low: 70, break: null },
}
