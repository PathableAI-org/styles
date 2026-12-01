#!/usr/bin/env node
// Claude Code PreToolUse hook for Bash.
//
// `.claude/settings.json` allows one Bash command without a permission prompt:
// the REST merge of one of this repository's pull requests (MERGE_ALLOW_RULE).
// A `*` in a permission rule matches any characters, spaces included, so that
// rule on its own would also match other `gh api` writes, such as
// `.../pulls/1/reviews/2/dismissals -f message=/merge x`. This hook narrows it:
// every `gh api -X PUT` call on this repository's pull requests in the command
// that the rule could match must be exactly MERGE_COMMAND, with the head SHA a
// person approved and nothing after it but the end of the command or a shell
// operator. The hook denies any other such call (a hook's deny wins over an
// allow rule) and tells the agent the exact form; a person runs anything else.
// See docs/engineering/git-workflow.md#merge-timing.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** The allow rule in `.claude/settings.json` that this hook narrows. */
export const MERGE_ALLOW_RULE =
  'Bash(gh api -X PUT repos/PathableAI-org/styles/pulls/*/merge *)'

/** The only command form the allow rule may let through. */
export const MERGE_COMMAND =
  'gh api -X PUT repos/PathableAI-org/styles/pulls/<number>/merge -f merge_method=squash -f sha=<approved head SHA>'

const PREFIX = 'gh api -X PUT repos/PathableAI-org/styles/pulls/'
const ARGS = String.raw`(?: -f merge_method=squash -f sha=[0-9a-f]{40}| -f sha=[0-9a-f]{40} -f merge_method=squash)`
// Both are matched against the text from PREFIX onwards. LOOSE covers every
// command the allow rule could match, whatever the letter case. In STRICT,
// after the arguments only trailing spaces, then the end of the command or a
// shell operator, may follow.
const LOOSE = new RegExp(
  String.raw`^gh api -X PUT repos/PathableAI-org/styles/pulls/.*/merge `,
  'is',
)
const STRICT = new RegExp(
  String.raw`^gh api -X PUT repos/PathableAI-org/styles/pulls/[1-9][0-9]*/merge${ARGS}[ \t]*(?:$|[;&|\n])`,
)

/**
 * The reason to deny a Bash command, or `undefined` when every
 * `gh api -X PUT` call in it that the allow rule could match is the exact merge
 * form.
 * @param {string} command
 * @returns {string | undefined}
 */
export function mergeCommandDenial(command) {
  const text = String(command ?? '')
  const lower = text.toLowerCase()
  const prefix = PREFIX.toLowerCase()
  for (
    let at = lower.indexOf(prefix);
    at !== -1;
    at = lower.indexOf(prefix, at + 1)
  ) {
    const rest = text.slice(at)
    if (LOOSE.test(rest) && !STRICT.test(rest)) {
      return [
        `This \`gh api -X PUT\` call on a pull request is not the exact merge form that ${MERGE_ALLOW_RULE} in .claude/settings.json allows:`,
        `  ${MERGE_COMMAND}`,
        'with a 40-character head SHA a person approved and nothing after it. Use that form, or ask a person to run any other.',
      ].join('\n')
    }
  }
  return undefined
}

/**
 * The hook's stdout for a PreToolUse payload, or `undefined` to leave the
 * decision to the permission rules.
 * @param {{ tool_name?: string, tool_input?: { command?: unknown } }} payload
 */
export function hookOutput(payload) {
  if (payload?.tool_name !== 'Bash') return undefined
  const reason = mergeCommandDenial(payload?.tool_input?.command)
  if (reason === undefined) return undefined
  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: reason,
    },
  }
}

function main() {
  let payload
  try {
    payload = JSON.parse(readFileSync(0, 'utf8'))
  } catch {
    // Unreadable input: leave the decision to the permission rules.
    return
  }
  const output = hookOutput(payload)
  if (output) process.stdout.write(`${JSON.stringify(output)}\n`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
