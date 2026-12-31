import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['scripts/**/*.test.ts'],
    // The component docs generator runs its own tests, with its own config.
    exclude: [...configDefaults.exclude, 'scripts/component-docs/**'],
  },
})
