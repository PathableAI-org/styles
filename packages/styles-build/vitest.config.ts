import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    // Some tests run the bin as a process, which passes the 5 s default on a
    // busy machine.
    testTimeout: 60_000,
  },
})
