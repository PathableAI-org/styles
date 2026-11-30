import { defineConfig } from 'vitest/config'

const testFiles = ['src/**/*.test.ts', 'src/**/*.test.tsx']

export default defineConfig({
  test: {
    environment: 'jsdom',
    coverage: {
      provider: 'v8',
      include: ['src/internal/resolvers/**/*.ts'],
      exclude: ['src/internal/resolvers/__tests__/**'],
      thresholds: {
        functions: 100,
      },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: testFiles,
        },
      },
    ],
  },
})
