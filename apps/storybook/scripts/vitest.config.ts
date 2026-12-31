import { defineConfig } from 'vitest/config'

// Here, not in the app's root folder, so that only the scripts' tsconfig sees it.
export default defineConfig({
  test: {
    include: ['scripts/**/*.test.ts'],
  },
})
