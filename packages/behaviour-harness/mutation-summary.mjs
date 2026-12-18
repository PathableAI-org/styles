/**
 * The mutation-testing job summary. It reads the JSON report Stryker writes
 * (mutation-testing-report-schema) and renders Markdown: the score, the
 * counts, every surviving mutant and the wall-clock time against the
 * 20-minute budget. The `Mutation testing` workflow appends it to the job
 * summary whether Stryker passed or failed.
 *
 * Run as `node mutation-summary.mjs <report.json> <seconds>`, with the run's
 * wall-clock seconds, it prints the Markdown.
 */

import { readFileSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

/** The wall-clock budget of one mutation run, in minutes. */
export const BUDGET_MINUTES = 20

/**
 * @param {any} report A Stryker JSON report.
 */
export function summarize(report) {
  const counts = {
    killed: 0,
    survived: 0,
    timeout: 0,
    noCoverage: 0,
    errors: 0,
    ignored: 0,
  }
  const survivors = []
  for (const [file, result] of Object.entries(report.files ?? {})) {
    for (const mutant of result.mutants ?? []) {
      switch (mutant.status) {
        case 'Killed':
          counts.killed++
          break
        case 'Survived':
          counts.survived++
          survivors.push({
            file,
            line: mutant.location.start.line,
            mutator: mutant.mutatorName,
            replacement: mutant.replacement ?? '',
          })
          break
        case 'Timeout':
          counts.timeout++
          break
        case 'NoCoverage':
          counts.noCoverage++
          survivors.push({
            file,
            line: mutant.location.start.line,
            mutator: mutant.mutatorName,
            replacement: mutant.replacement ?? '',
          })
          break
        case 'CompileError':
        case 'RuntimeError':
          counts.errors++
          break
        default:
          counts.ignored++
      }
    }
  }
  // Stryker's score: detected (killed and timed out) of those that count,
  // which leaves out ignored and errored mutants.
  const detected = counts.killed + counts.timeout
  const valid = detected + counts.survived + counts.noCoverage
  const score = valid === 0 ? null : (detected / valid) * 100
  survivors.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)
  return { score, counts, survivors }
}

/**
 * @param {any} report
 * @param {number} seconds The run's wall-clock time.
 */
export function renderSummary(report, seconds) {
  const { score, counts, survivors } = summarize(report)
  const minutes = seconds / 60
  const within = minutes <= BUDGET_MINUTES
  const lines = [
    '## Mutation testing',
    '',
    `- Mutation score: ${score === null ? 'none (no mutants)' : `${score.toFixed(2)}%`}`,
    `- Killed: ${counts.killed}`,
    `- Survived: ${counts.survived}`,
    `- Timeout: ${counts.timeout}`,
    `- No coverage: ${counts.noCoverage}`,
    `- Errors: ${counts.errors}`,
    `- Wall-clock time: ${minutes.toFixed(1)} minutes, ${within ? 'within' : 'over'} the ${BUDGET_MINUTES}-minute budget`,
    '',
    '### Surviving mutants',
    '',
  ]
  if (survivors.length === 0) lines.push('None.')
  else {
    for (const { file, line, mutator, replacement } of survivors) {
      lines.push(
        `- \`${file}:${line}\` ${mutator}: \`${replacement.replaceAll('`', "'").replaceAll('\n', ' ')}\``,
      )
    }
  }
  return `${lines.join('\n')}\n`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const report = JSON.parse(readFileSync(process.argv[2], 'utf8'))
  process.stdout.write(renderSummary(report, Number(process.argv[3])))
}
