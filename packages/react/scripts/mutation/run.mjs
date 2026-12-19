/**
 * `pnpm test:mutation`: one Stryker run for the unit named by MUTATION_UNIT,
 * writing its JSON report to MUTATION_REPORT (default under reports/mutation).
 */
import { spawnSync } from 'node:child_process'

if (!process.env.MUTATION_UNIT) {
  console.error(
    'Set MUTATION_UNIT to a unit folder, such as components/Accordion.',
  )
  process.exit(2)
}

const result = spawnSync(
  'pnpm',
  ['exec', 'stryker', 'run', 'stryker.config.mjs'],
  {
    stdio: 'inherit',
    env: process.env,
  },
)
process.exit(result.status ?? 1)
