import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Some tests run every rule over every real page, which takes seconds and
    // passes the 5 s default on a busy machine.
    testTimeout: 60_000,
  },
})
