/**
 * The mutation-testing job summary. It reads the JSON report Stryker writes
 * (mutation-testing-report-schema) and renders Markdown: the score, the
 * counts, every surviving mutant and the wall-clock time against the
 * 20-minute budget. The `Mutation testing` workflow appends it to the job
 * summary whether Stryker passed or failed.
 *
 * Run as `node mutation-summary.mjs <seconds> <full|scoped> <report.json>...`,
 * with the run's wall-clock seconds and one report per shard (merged into
 * one), it prints the Markdown and exits 1 when the gate fails
 * (stale or ambiguous equivalent-mutant entry, or a score below
 * `breakThreshold` in stryker.config.mjs).
 */

import { readFileSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

/** The wall-clock budget of one mutation run, in minutes. */
export const BUDGET_MINUTES = 20

const SURVIVING = new Set(['Survived', 'NoCoverage'])

/**
 * The gate. Every entry of `equivalentMutants` must match exactly one mutant
 * of the report; a matched mutant is left out of the score and listed with its
 * reason. The score is Stryker's: (killed + timeout) of the valid mutants,
 * leaving out ignored, compile-error and runtime-error mutants.
 *
 * @param {any} report A Stryker JSON report.
 * @param {{ equivalentMutants?: any[], breakThreshold?: number | null }} [config]
 */
export function summarize(report, config = {}) {
  const { equivalentMutants = [], breakThreshold = null } = config
  const counts = {
    killed: 0,
    survived: 0,
    timeout: 0,
    noCoverage: 0,
    errors: 0,
    ignored: 0,
  }
  const survivors = []
  const excluded = []
  const problems = []
  const matches = equivalentMutants.map(() => 0)
  const sameSpot = (a, b) => a.line === b.line && a.column === b.column
  for (const [file, result] of Object.entries(report.files ?? {})) {
    for (const mutant of result.mutants ?? []) {
      const index = equivalentMutants.findIndex(
        (entry) =>
          entry.file === file &&
          entry.mutator === mutant.mutatorName &&
          entry.replacement === (mutant.replacement ?? '') &&
          sameSpot(entry.start, mutant.location.start) &&
          sameSpot(entry.end, mutant.location.end),
      )
      if (index >= 0) {
        matches[index]++
        excluded.push({
          file,
          line: mutant.location.start.line,
          mutator: mutant.mutatorName,
          replacement: mutant.replacement ?? '',
          reason: equivalentMutants[index].reason,
        })
        continue
      }
      const where = {
        file,
        line: mutant.location.start.line,
        mutator: mutant.mutatorName,
        replacement: mutant.replacement ?? '',
      }
      switch (mutant.status) {
        case 'Killed':
          counts.killed++
          break
        case 'Timeout':
          counts.timeout++
          break
        case 'Survived':
          counts.survived++
          break
        case 'NoCoverage':
          counts.noCoverage++
          break
        case 'CompileError':
        case 'RuntimeError':
          counts.errors++
          break
        default:
          counts.ignored++
      }
      if (SURVIVING.has(mutant.status)) survivors.push(where)
    }
  }
  equivalentMutants.forEach((entry, index) => {
    const name = `${entry.file}:${entry.start.line}:${entry.start.column} ${entry.mutator}`
    if (matches[index] === 0) {
      problems.push(
        `stale equivalent-mutant entry, it matches no mutant: ${name}`,
      )
    } else if (matches[index] > 1) {
      problems.push(
        `equivalent-mutant entry matches ${matches[index]} mutants, it must match one: ${name}`,
      )
    }
  })
  const detected = counts.killed + counts.timeout
  const valid = detected + counts.survived + counts.noCoverage
  const score = valid === 0 ? null : (detected / valid) * 100
  if (
    typeof breakThreshold === 'number' &&
    (score === null || score < breakThreshold)
  ) {
    problems.push(
      `the mutation score ${score === null ? 'is undefined' : `${score.toFixed(2)}%`} is below the break threshold ${breakThreshold}%`,
    )
  }
  survivors.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)
  return {
    score,
    counts,
    survivors,
    excluded,
    problems,
    pass: problems.length === 0,
    breakThreshold,
  }
}

/**
 * Merge the reports of shards: each file's mutants are concatenated.
 *
 * @param {any[]} reports
 */
export function mergeReports(reports) {
  /** @type {Record<string, any>} */
  const files = {}
  for (const report of reports) {
    for (const [file, result] of Object.entries(report.files ?? {})) {
      files[file] = {
        ...result,
        mutants: [...(files[file]?.mutants ?? []), ...(result.mutants ?? [])],
      }
    }
  }
  return { ...reports[0], files }
}

/**
 * @param {any} report
 * @param {number} seconds The run's wall-clock time.
 * @param {Parameters<typeof summarize>[1]} [config]
 * @param {{ mode?: string, shards?: number }} [run] Whether the run was full or
 *   scoped, and how many shard reports were merged.
 */
export function renderSummary(report, seconds, config, run = {}) {
  const result = summarize(report, config)
  const { score, counts, survivors, excluded, problems } = result
  const minutes = seconds / 60
  const within = minutes <= BUDGET_MINUTES
  const lines = [
    '## Mutation testing',
    '',
    ...(run.mode
      ? [
          `- Run: ${run.mode}, ${run.shards} shard${run.shards === 1 ? '' : 's'} merged`,
        ]
      : []),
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
  lines.push('', '### Equivalent mutants left out of the score', '')
  if (excluded.length === 0) lines.push('None.')
  for (const { file, line, mutator, replacement, reason } of excluded) {
    lines.push(
      `- \`${file}:${line}\` ${mutator}: \`${replacement}\`, ${reason}`,
    )
  }
  lines.push('', '### Threshold', '')
  lines.push(
    typeof result.breakThreshold === 'number'
      ? `Break threshold ${result.breakThreshold}%: ${result.pass ? 'met' : 'not met'}.`
      : 'No break threshold is set yet; the maintainer sets it from the first full run.',
  )
  if (problems.length > 0)
    lines.push('', '### Failures', '', ...problems.map((p) => `- ${p}`))
  return `${lines.join('\n')}\n`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { equivalentMutants, breakThreshold } =
    await import('./stryker.config.mjs')
  const [seconds, mode, ...paths] = process.argv.slice(2)
  const report = mergeReports(
    paths.map((path) => JSON.parse(readFileSync(path, 'utf8'))),
  )
  const config = { equivalentMutants, breakThreshold }
  process.stdout.write(
    renderSummary(report, Number(seconds), config, {
      mode,
      shards: paths.length,
    }),
  )
  if (!summarize(report, config).pass) process.exitCode = 1
}
