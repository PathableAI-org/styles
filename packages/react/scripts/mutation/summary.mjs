/**
 * The job summary of the Mutation testing workflow, and its verdict. Reads the
 * plan and each unit's result.json and exits 1 when the plan failed, a planned
 * unit job did not succeed or left no result, or a kill rule failed.
 *
 *   node scripts/mutation/summary.mjs --mode <m> --reason <r> --units <json>
 *     --plan-result <r> --unit-result <r> --results-dir <dir>
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

// No import from lib.mjs: the summary job installs nothing.
const unitSlug = (unit) => unit.replaceAll('/', '-')

const { values } = parseArgs({
  options: {
    mode: { type: 'string', default: '' },
    reason: { type: 'string', default: '' },
    units: { type: 'string', default: '[]' },
    'plan-result': { type: 'string', default: '' },
    'unit-result': { type: 'string', default: '' },
    'results-dir': { type: 'string', default: 'results' },
  },
})

const lines = ['# Mutation testing', '']
const problems = []
const planned = values.units ? JSON.parse(values.units) : []

const escape = (text) =>
  String(text).replaceAll('|', '\\|').replaceAll('\n', ' ')
const testLine = (test) =>
  `- \`${test.file}\` > ${escape(test.name)}${test.reason ? `: ${test.reason}` : ''}`

if (values['plan-result'] !== 'success') {
  problems.push(`The plan job ${values['plan-result'] || 'did not run'}.`)
  lines.push(
    `The plan job ${values['plan-result'] || 'did not run'}, so nothing was checked.`,
  )
} else if (values.mode === 'skip') {
  lines.push(`**Skipped.** ${values.reason}`)
} else {
  lines.push(`**Mode: ${values.mode}.** ${values.reason}`, '')
  if (values['unit-result'] !== 'success') {
    problems.push(
      `The unit jobs finished as ${values['unit-result'] || 'not run'}; a failed unit job also fails this check.`,
    )
  }
  // download-artifact extracts each artifact into its own folder, except
  // when the pattern matches a single artifact, which it extracts straight
  // into the results folder. That result names its unit.
  const singlePath = join(values['results-dir'], 'result.json')
  const singleUnit = existsSync(singlePath)
    ? JSON.parse(readFileSync(singlePath, 'utf8')).unit
    : null
  for (const { unit, base } of planned) {
    const ownFolder = join(
      values['results-dir'],
      `mutation-${unitSlug(unit)}`,
      'result.json',
    )
    const path =
      !existsSync(ownFolder) && singleUnit === unit ? singlePath : ownFolder
    lines.push(`## ${unit}`, '')
    if (!existsSync(path)) {
      problems.push(`${unit}: no result was produced.`)
      lines.push('No result: the unit job failed before it finished.', '')
      continue
    }
    const result = JSON.parse(readFileSync(path, 'utf8'))
    const skipped = base
      ? ''
      : values.mode === 'units'
        ? ' (not needed: only tests changed)'
        : ' (not run: manual dispatch compares nothing)'
    lines.push(
      `Base run: ${result.baseNote}${skipped}.`,
      `Wall-clock: ${result.seconds}s of the ${result.budgetSeconds}s soft budget${result.overBudget ? ' (**over budget**)' : ''}.`,
      `Score: ${result.score ?? 'n/a'}% (killed ${result.killed}, timeout ${result.timeout}, survived ${result.survived}, no coverage ${result.noCoverage}, errors ${result.errors}). No threshold applies.`,
      '',
    )
    if (result.failures.length > 0) {
      problems.push(
        `${unit}: ${result.failures.length} test case(s) fail the kill rule.`,
      )
      lines.push(
        '**Test cases that fail the kill rule**',
        '',
        ...result.failures.map(testLine),
        '',
      )
    } else {
      lines.push('No test case fails the kill rule.', '')
    }
    lines.push(
      '**Unchanged test cases that killed nothing** (listed, not failed)',
      '',
    )
    lines.push(
      ...(result.zeroKillUnchanged.length > 0
        ? result.zeroKillUnchanged.map(testLine)
        : ['None.']),
      '',
    )
    lines.push('<details><summary>Surviving mutants</summary>', '')
    lines.push(
      ...(result.survivors.length > 0
        ? result.survivors.map(
            (survivor) =>
              `- \`${survivor.file}:${survivor.line}\` ${survivor.status} ${survivor.mutator}: \`${escape(survivor.replacement)}\``,
          )
        : ['None.']),
      '',
      '</details>',
      '',
    )
  }
}

if (problems.length > 0)
  lines.push('## Result', '', 'Failed:', ...problems.map((p) => `- ${p}`))
else lines.push('## Result', '', 'Passed.')
const markdown = `${lines.join('\n')}\n`
console.log(markdown)
if (process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown)
process.exit(problems.length > 0 ? 1 : 0)
