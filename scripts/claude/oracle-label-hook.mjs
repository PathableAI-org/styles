#!/usr/bin/env node
// Claude Code PreToolUse hook for Bash and the GitHub MCP tools.
//
// Only a person may add the `oracle-approved` label: the Oracle guard job
// of CI Full (.github/workflows/ci-full.yml) passes a pull request that changes the
// behaviour oracle and behaviour code together only when a person added it
// after the latest push. This hook denies every agent route to adding it that
// Claude Code can see:
//
// Bash: a command that names `oracle-approved` (any letter case) and also
// invokes `gh`, `curl` or `wget`, or names `api.github.com` or `octokit`.
// Plain reads such as `grep oracle-approved file` pass.
//
// MCP: a tool whose name contains `github` and whose input names
// `oracle-approved` in a `labels`, `label` or `name` field, as a string or an
// array. A pull request body that merely mentions the label is not a label
// route.
//
// The hook binds only Claude Code. Codex, OpenCode, Cursor and people are not
// bound by it; the guard's own check, that a person (not a bot) added the
// label, is what holds for them. See .agents/guardrails.md.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const APPROVED_LABEL = 'oracle-approved'

const REASON = `Only a person may add the \`${APPROVED_LABEL}\` label. Ask a person to add it after reviewing the oracle change (.agents/guardrails.md). When the command only mentions the label in prose (a pull request or issue body, a comment), put that text in a file and pass it with \`-F body=@<file>\`.`

const NAMES_LABEL = new RegExp(APPROVED_LABEL, 'i')
const GITHUB_ROUTE =
  /(?:^|[\s;&|()`'"=])(?:gh|curl|wget)(?=[\s;&|()`'"]|$)|api\.github\.com|octokit/i

/**
 * The reason to deny a Bash command, or `undefined`.
 * @param {unknown} command
 * @returns {string | undefined}
 */
export function bashDenial(command) {
  const text = String(command ?? '')
  if (NAMES_LABEL.test(text) && GITHUB_ROUTE.test(text)) return REASON
  return undefined
}

const namesLabel = (value) =>
  Array.isArray(value)
    ? value.some(namesLabel)
    : typeof value === 'string' && NAMES_LABEL.test(value)

/**
 * The reason to deny a GitHub MCP tool call, or `undefined`.
 * @param {string} tool
 * @param {Record<string, unknown> | undefined} input
 * @returns {string | undefined}
 */
export function mcpDenial(tool, input) {
  if (!/^mcp__/.test(tool) || !/github/i.test(tool)) return undefined
  for (const field of ['labels', 'label', 'name'])
    if (namesLabel(input?.[field])) return REASON
  return undefined
}

/**
 * The hook's stdout for a PreToolUse payload, or `undefined` to leave the
 * decision to the permission rules.
 * @param {{ tool_name?: string, tool_input?: Record<string, unknown> }} payload
 */
export function hookOutput(payload) {
  const tool = String(payload?.tool_name ?? '')
  const reason =
    tool === 'Bash'
      ? bashDenial(payload?.tool_input?.command)
      : mcpDenial(tool, payload?.tool_input)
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
    return
  }
  const output = hookOutput(payload)
  if (output) process.stdout.write(`${JSON.stringify(output)}\n`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
