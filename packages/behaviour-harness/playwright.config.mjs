import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from '@playwright/test'

/**
 * The browser tests, run by `pnpm test:browser` (the reference target and the
 * harness's own tests) and `pnpm test:browser:react` (the React targets, which
 * need the built Storybook). The node:test unit tests (`pnpm test`) launch no
 * browser.
 */
export default defineConfig({
  testDir: 'browser',
  outputDir: join(tmpdir(), 'behaviour-harness-test-results'),
  testMatch: '*.spec.mjs',
  timeout: 10 * 60 * 1000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
})
