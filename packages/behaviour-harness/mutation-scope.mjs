/**
 * The mutation-testing scope decision. The `Mutation testing` workflow
 * (.github/workflows/mutation-testing.yml) mutates the behaviour code only
 * when a pull request changes behaviour code (the modules the declared targets
 * name) or an oracle path (`oracle.mjs`); otherwise it passes with the reason
 * this module gives. The workflow gathers the changed paths from GitHub's REST
 * API and applies the result.
 *
 * Run as `node mutation-scope.mjs <changed-files.json>` it prints the decision
 * as JSON. The file holds the paths, or the `{ filename, previous_filename }`
 * records the pull request files API returns.
 */

import { readFileSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { oracleMatches } from './oracle.mjs'
import { behaviourCode } from './target.mjs'
import { targets } from './targets.mjs'

/**
 * @typedef {string | { filename: string, previous_filename?: string }} ChangedFile
 */

/**
 * @param {{ files?: ChangedFile[], behaviourCode?: string[] }} input
 *   `behaviourCode` replaces the declared targets' modules (for tests).
 * @returns {{ mutate: boolean, reason: string, behaviourCode: string[], oracle: string[] }}
 */
export function decide(input) {
  const { files: changed = [] } = input
  // A renamed file counts by both its names: moving a file out of the
  // behaviour code or the oracle is a change to it.
  const paths = [
    ...new Set(
      changed.flatMap((file) =>
        typeof file === 'string'
          ? [file]
          : [file.filename, file.previous_filename ?? file.filename],
      ),
    ),
  ].sort()
  const code = new Set(input.behaviourCode ?? behaviourCode(targets))
  const codeFiles = paths.filter((path) => code.has(path))
  const oracleFiles = paths.filter((path) => oracleMatches(path).length > 0)
  const mutate = codeFiles.length > 0 || oracleFiles.length > 0
  const reason = mutate
    ? `the pull request changes ${[
        codeFiles.length > 0 ? 'behaviour code' : null,
        oracleFiles.length > 0 ? 'an oracle path' : null,
      ]
        .filter(Boolean)
        .join(' and ')}`
    : 'no behaviour code or oracle path changed'
  return { mutate, reason, behaviourCode: codeFiles, oracle: oracleFiles }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = JSON.parse(readFileSync(process.argv[2], 'utf8'))
  process.stdout.write(`${JSON.stringify(decide({ files }))}\n`)
}
