#!/usr/bin/env node
// Claude Code PreToolUse hook for Edit, Write and MultiEdit.
//
// Blocks a file change that newly introduces a lint, format or type-check
// suppression directive. Only text being added counts: a directive that is
// already in the file, or that the change removes, is not flagged.
//
// Exit codes follow the Claude Code hook contract: 0 allows the tool call,
// 2 blocks it and returns stderr to the agent.

import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const DIRECTIVES = [
  'eslint-disable',
  'stylelint-disable',
  'prettier-ignore',
  'markdownlint-disable',
  '@ts-ignore',
  '@ts-expect-error',
  '@ts-nocheck',
  '@effect-diagnostics',
]

// A directive only takes effect inside a comment, so require a comment
// opener (`//`, `/*`, `<!--` or `#`) before it on the same line. This keeps
// prose that merely names a directive, such as `eslint-disable` in a doc,
// from being flagged. The exception is below.
const COMMENT_OPENER = String.raw`(?:\/\/|\/\*+|<!--|#)[^\S\r\n]*`

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// The Effect language service honours its directive anywhere in a file's text,
// so outside Markdown it needs no comment opener.
const HONOURED_ANYWHERE = new Set(
  DIRECTIVES.filter((name) => name.startsWith('@effect-')),
)
const MARKDOWN_FILE = /\.mdx?$/i

// Prefix match, so `eslint-disable` also covers `eslint-disable-next-line`.
const PATTERNS = DIRECTIVES.map((name) => ({
  name,
  inComment: new RegExp(`${COMMENT_OPENER}${escapeRegExp(name)}`, 'g'),
  anywhere: HONOURED_ANYWHERE.has(name)
    ? new RegExp(escapeRegExp(name), 'g')
    : null,
}))

/**
 * Count each directive in a piece of text.
 * @param {string} text
 * @param {string} [filePath] The file the text belongs to.
 * @returns {Map<string, number>}
 */
export function countDirectives(text, filePath = '') {
  const markdown = MARKDOWN_FILE.test(filePath)
  const counts = new Map()
  for (const { name, inComment, anywhere } of PATTERNS) {
    const regex = !markdown && anywhere ? anywhere : inComment
    const matches = (text ?? '').match(regex)
    counts.set(name, matches ? matches.length : 0)
  }
  return counts
}

/**
 * Directives that appear more often in `after` than in `before`.
 * @param {string} before
 * @param {string} after
 * @param {string} [filePath] The file being changed.
 * @returns {string[]}
 */
export function addedDirectives(before, after, filePath) {
  const beforeCounts = countDirectives(before, filePath)
  const afterCounts = countDirectives(after, filePath)
  return DIRECTIVES.filter(
    (name) => afterCounts.get(name) > beforeCounts.get(name),
  )
}

/**
 * Work out the before/after text pairs for a tool call.
 * @param {{ tool_name?: string, tool_input?: Record<string, unknown> }} payload
 * @param {(path: string) => string} readFile
 * @returns {Array<{ before: string, after: string }>}
 */
export function changesFor(payload, readFile = readExisting) {
  const input = payload?.tool_input ?? {}
  switch (payload?.tool_name) {
    case 'Edit':
      return [
        {
          before: String(input.old_string ?? ''),
          after: String(input.new_string ?? ''),
        },
      ]
    case 'MultiEdit':
      return (Array.isArray(input.edits) ? input.edits : []).map((edit) => ({
        before: String(edit?.old_string ?? ''),
        after: String(edit?.new_string ?? ''),
      }))
    case 'Write':
      return [
        {
          before: input.file_path ? readFile(String(input.file_path)) : '',
          after: String(input.content ?? ''),
        },
      ]
    default:
      return []
  }
}

/**
 * Decide whether a tool call should be blocked.
 * @param {object} payload Hook input from Claude Code.
 * @param {(path: string) => string} [readFile]
 * @returns {{ block: boolean, directives: string[] }}
 */
export function evaluate(payload, readFile = readExisting) {
  const found = new Set()
  const filePath = String(payload?.tool_input?.file_path ?? '')
  for (const { before, after } of changesFor(payload, readFile)) {
    for (const name of addedDirectives(before, after, filePath)) found.add(name)
  }
  const directives = DIRECTIVES.filter((name) => found.has(name))
  return { block: directives.length > 0, directives }
}

export function blockMessage(directives, filePath) {
  return [
    `Blocked: this change adds ${directives.map((d) => `\`${d}\``).join(', ')}${filePath ? ` to ${filePath}` : ''}.`,
    'This repository does not allow agents to add lint, format or type-check suppressions (see "No check suppressions" in AGENTS.md).',
    'Fix the root cause so the check passes. If you believe the rule itself is wrong, stop and ask a human to decide; do not work around this hook.',
  ].join('\n')
}

function readExisting(path) {
  try {
    return existsSync(path) ? readFileSync(path, 'utf8') : ''
  } catch {
    return ''
  }
}

async function readStdin() {
  const chunks = []
  for await (const chunk of process.stdin) chunks.push(chunk)
  return Buffer.concat(chunks).toString('utf8')
}

async function main() {
  let payload
  try {
    payload = JSON.parse(await readStdin())
  } catch {
    // Unreadable input: do not block the agent on a hook fault.
    process.exit(0)
  }
  const { block, directives } = evaluate(payload)
  if (block) {
    process.stderr.write(
      `${blockMessage(directives, payload?.tool_input?.file_path)}\n`,
    )
    process.exit(2)
  }
  process.exit(0)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main()
}
