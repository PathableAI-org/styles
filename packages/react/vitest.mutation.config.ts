import { defineConfig } from 'vitest/config'
import base from './vitest.config.ts'

/**
 * The Vitest configuration Stryker runs: the package's own configuration with
 * the unit project narrowed to the runtime tests of one unit, named by
 * MUTATION_UNIT (for example `components/Accordion`). Type tests never run
 * here, because they can never kill a mutant.
 */
const unit = process.env.MUTATION_UNIT
if (!unit) {
  throw new Error(
    'Set MUTATION_UNIT to a unit folder under src, such as components/Accordion.',
  )
}

const { projects, ...test } = base.test ?? {}

export default defineConfig({
  ...base,
  test: {
    ...test,
    projects: (projects ?? []).map((project) => {
      const config = project as { test?: Record<string, unknown> }
      return {
        ...config,
        test: {
          ...config.test,
          include: [
            `src/${unit}/__tests__/**/*.test.ts`,
            `src/${unit}/__tests__/**/*.test.tsx`,
          ],
          exclude: ['**/*.types.test.ts', '**/node_modules/**'],
        },
      }
    }),
  },
})
