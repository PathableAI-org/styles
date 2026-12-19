/**
 * StrykerJS configuration for the React unit-test mutation check
 * (docs/testing/mutation-testing.md). One run mutates one unit: MUTATION_UNIT
 * names its folder under src (for example `components/Accordion`) and
 * MUTATION_REPORT the JSON report to write. The unit's own runtime tests, run
 * by the Vitest unit project in jsdom, are what kill mutants.
 *
 * There is no score threshold, no incremental mode and no mutator exclusion.
 * disableBail keeps every killing test in `killedBy`, which the kill rule
 * counts.
 */
const unit = process.env.MUTATION_UNIT
if (!unit) {
  throw new Error(
    'Set MUTATION_UNIT to a unit folder under src, such as components/Accordion.',
  )
}
const report =
  process.env.MUTATION_REPORT ??
  `reports/mutation/${unit.replaceAll('/', '-')}/mutation.json`

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'vitest',
  plugins: ['@stryker-mutator/vitest-runner'],
  vitest: {
    configFile: 'vitest.mutation.config.ts',
    related: false,
  },
  coverageAnalysis: 'perTest',
  disableBail: true,
  incremental: false,
  mutate: [
    `src/${unit}/**/*.ts`,
    `src/${unit}/**/*.tsx`,
    `!src/${unit}/__tests__/**`,
  ],
  reporters: ['clear-text', 'progress', 'json'],
  jsonReporter: { fileName: report },
  tempDirName: '.stryker-tmp',
  cleanTempDir: true,
}
