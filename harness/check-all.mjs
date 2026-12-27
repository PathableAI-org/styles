/**
 * Runs the four fixture checks side by side: contract, axe, modules and
 * dark-background.
 *
 *   node harness/check-all.mjs [--fixtures <dir>] [folder …]
 *
 * Each part gets the arguments as given, and each line it prints starts with
 * its id. Exits 1 when any part does not exit 0, after all have ended, and
 * names each such part with the command that runs it alone. Nothing is
 * retried.
 */

import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import process from 'node:process'

import { takeFixtures } from './fixtures-root.mjs'
import { quoted, start, stopWithParent } from './side-by-side.mjs'

// Each id names the package script `check:<id>`, which runs the same file.
const PARTS = [
  ['contract', 'contract.mjs'],
  ['axe', 'axe.mjs'],
  ['modules', 'modules-check.mjs'],
  ['dark-background', 'dark-background.mjs'],
]

/**
 * The parts the command line starts: each has its script, the arguments it
 * gets and the command that runs it alone.
 */
export function plannedParts(argv) {
  // pnpm runs the script from the harness folder, so the command to run a part
  // alone names the fixtures folder by its resolved path.
  const { fixtures, rest } = takeFixtures(argv)
  const alone = [
    ...rest,
    ...(fixtures === undefined ? [] : ['--fixtures', fixtures]),
  ].map(quoted)
  return PARTS.map(([id, file]) => ({
    id,
    script: join(import.meta.dirname, file),
    args: argv,
    command: [`pnpm --filter @pathableai/harness check:${id}`, ...alone].join(
      ' ',
    ),
  }))
}

/**
 * The exit code, and the closing lines, for the ended parts (`code` and
 * `signal` as the child process gave them).
 */
export function outcomeSummary(outcomes) {
  const lines = outcomes
    .filter(({ code }) => code !== 0)
    .map(({ id, command }) => `failed: ${id}; run it alone: ${command}`)
  return { exitCode: lines.length > 0 ? 1 : 0, lines }
}

async function main(argv) {
  const parts = plannedParts(argv)
  const children = []
  stopWithParent(children)
  const outcomes = await Promise.all(
    parts.map((part) =>
      start(part, { script: part.script, label: 'check' }, children),
    ),
  )
  const { exitCode, lines } = outcomeSummary(outcomes)
  for (const line of lines) process.stderr.write(`[check] ${line}\n`)
  process.exitCode = exitCode
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`[check] ${error.message}\n`)
    process.exitCode = 1
  })
}
