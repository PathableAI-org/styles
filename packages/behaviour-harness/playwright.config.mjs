import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from '@playwright/test'

/**
 * The browser tests, in three projects. `pnpm test:browser` runs `reference`:
 * every spec file except `react.spec.mjs` and `mutation.spec.mjs`, so a new
 * spec file lands there by default. `pnpm test:browser:react` runs `react`: the React targets' tests,
 * which need the built Storybook. `pnpm test:mutation` runs `mutation`, the
 * tests StrykerJS runs against each mutant. The node:test unit tests (`pnpm test`)
 * launch no browser.
 */
export default defineConfig({
  testDir: 'browser',
  outputDir: join(tmpdir(), 'behaviour-harness-test-results'),
  timeout: 10 * 60 * 1000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  projects: [
    {
      name: 'reference',
      testMatch: '*.spec.mjs',
      testIgnore: ['react.spec.mjs', 'mutation.spec.mjs'],
    },
    { name: 'react', testMatch: 'react.spec.mjs' },
    { name: 'mutation', testMatch: 'mutation.spec.mjs' },
  ],
})
