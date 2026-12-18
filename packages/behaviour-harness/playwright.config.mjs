import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from '@playwright/test'

/**
 * The browser tests, in two projects. `pnpm test:browser` runs `reference`:
 * every spec file except `react.spec.mjs`, so a new spec file lands there by
 * default. `pnpm test:browser:react` runs `react`: the React targets' tests,
 * which need the built Storybook. The node:test unit tests (`pnpm test`)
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
      testIgnore: 'react.spec.mjs',
    },
    { name: 'react', testMatch: 'react.spec.mjs' },
  ],
})
