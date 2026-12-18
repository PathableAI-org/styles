/**
 * The oracle guard's decision. A pull request is flagged when it changes an
 * oracle path (`oracle.mjs`) and behaviour code (the modules the declared
 * targets name) together. A flagged pull request passes only when a person
 * added the `oracle-approved` label after the latest push and the label is
 * still present. The `Oracle guard` workflow
 * (.github/workflows/oracle-guard.yml) gathers the inputs from GitHub's REST
 * API, runs this, and applies the result.
 *
 * Run as `node oracle-guard.mjs <input.json>` it prints the decision as JSON.
 */

import { readFileSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { oracleMatches } from './oracle.mjs'
import { behaviourCode } from './target.mjs'
import { targets } from './targets.mjs'

export const APPROVED_LABEL = 'oracle-approved'
export const CHANGE_LABEL = 'oracle-change'
/** The hidden marker that identifies the guard's one sticky comment. */
export const MARKER = '<!-- oracle-guard -->'

/**
 * @typedef {{
 *   event: { name: 'pull_request' | 'merge_group', action?: string },
 *   files: string[],
 *   labels: string[],
 *   timeline: { event: 'labeled' | 'unlabeled', label: string, at: string, actorType: string }[],
 *   pushedAt: string,
 *   headSha?: string,
 *   hasComment?: boolean,
 *   behaviourCode?: string[],
 * }} GuardInput
 */

/**
 * @param {GuardInput} input
 */
export function decide(input) {
  const {
    event,
    files = [],
    labels = [],
    timeline = [],
    pushedAt,
    headSha = 'unknown',
    hasComment = false,
  } = input
  const code = new Set(input.behaviourCode ?? behaviourCode(targets))
  const oracleFiles = [...new Set(files)].filter(
    (file) => oracleMatches(file).length > 0,
  )
  const codeFiles = [...new Set(files)].filter((file) => code.has(file))
  const flagged = oracleFiles.length > 0 && codeFiles.length > 0
  const present = labels.includes(APPROVED_LABEL)
  const last = timeline
    .filter((entry) => entry.label === APPROVED_LABEL)
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .at(-1)
  const approved =
    flagged &&
    present &&
    last?.event === 'labeled' &&
    last.actorType === 'User' &&
    Date.parse(last.at) > Date.parse(pushedAt)
  const merging = event.name === 'merge_group'
  const pass = merging || !flagged || approved

  const labelsToAdd = []
  const labelsToRemove = []
  if (!merging) {
    if (flagged && !labels.includes(CHANGE_LABEL))
      labelsToAdd.push(CHANGE_LABEL)
    if (!flagged && labels.includes(CHANGE_LABEL))
      labelsToRemove.push(CHANGE_LABEL)
    if (event.action === 'synchronize' && present)
      labelsToRemove.push(APPROVED_LABEL)
  }

  let reason
  if (merging) reason = 'merge queue: approval was checked on the pull request'
  else if (!flagged)
    reason = 'no oracle path and behaviour code change together'
  else if (approved)
    reason = `a person added ${APPROVED_LABEL} after the latest push`
  else if (!present) reason = `${APPROVED_LABEL} is not on the pull request`
  else if (last?.actorType !== 'User')
    reason = `${APPROVED_LABEL} was not added by a person`
  else reason = `${APPROVED_LABEL} was added before the latest push`

  let comment = null
  if (!merging && flagged) {
    comment = [
      MARKER,
      '**Oracle guard:** this pull request changes the behaviour oracle and behaviour code together.',
      '',
      'Oracle files:',
      ...oracleFiles.map((file) => `- \`${file}\``),
      '',
      'Behaviour code:',
      ...codeFiles.map((file) => `- \`${file}\``),
      '',
      `A person must review the oracle change and add the \`${APPROVED_LABEL}\` label after the latest push. A new push removes it.`,
    ].join('\n')
  } else if (!merging && hasComment) {
    comment = `${MARKER}\n**Oracle guard:** this pull request no longer changes the behaviour oracle and behaviour code together.`
  }

  const summary = [
    '## Oracle guard',
    '',
    `- Head SHA: \`${headSha}\``,
    `- Flagged: ${flagged ? 'yes' : 'no'}`,
    `- Oracle files: ${oracleFiles.length ? oracleFiles.map((f) => `\`${f}\``).join(', ') : 'none'}`,
    `- Behaviour code: ${codeFiles.length ? codeFiles.map((f) => `\`${f}\``).join(', ') : 'none'}`,
    `- Decision: ${pass ? 'pass' : 'fail'} (${reason})`,
    '',
  ].join('\n')

  return {
    flagged,
    oracleFiles,
    codeFiles,
    approved,
    pass,
    labelsToAdd,
    labelsToRemove,
    comment,
    summary,
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const input = JSON.parse(readFileSync(process.argv[2], 'utf8'))
  process.stdout.write(`${JSON.stringify(decide(input))}\n`)
}
