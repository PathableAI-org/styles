import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['*.test.ts'],
    // Some tests render every real page or type-check real declarations, which
    // takes seconds and passes the 5 s default on a busy machine.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
})
