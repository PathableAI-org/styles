import { spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assert, describe, it } from '@effect/vitest'
import { Schema } from 'effect'

import { hookOutput } from '../claude/oracle-label.ts'

const Settings = Schema.fromJsonString(
  Schema.Struct({
    hooks: Schema.Struct({
      PreToolUse: Schema.Array(
        Schema.Struct({
          matcher: Schema.String,
          hooks: Schema.Array(Schema.Struct({ command: Schema.String })),
        }),
      ),
    }),
  }),
)
const settings = Schema.decodeUnknownSync(Settings)(
  readFileSync(new URL('../../.claude/settings.json', import.meta.url), 'utf8'),
)

const bash = (command: string) =>
  hookOutput({ tool_name: 'Bash', tool_input: { command } })
const mcp = (tool_name: string, tool_input: unknown) =>
  hookOutput({ tool_name, tool_input })
const denied = (output: ReturnType<typeof hookOutput>) =>
  output?.hookSpecificOutput?.permissionDecision === 'deny'

describe('oracle-approved label hook', () => {
  it('denies each Bash route to adding the label', () => {
    for (const command of [
      'gh pr edit 5 --add-label oracle-approved',
      'gh issue edit 5 --add-label "Oracle-Approved"',
      'gh api repos/PathableAI-org/styles/issues/5/labels -f "labels[]=oracle-approved"',
      'gh api -X PATCH repos/PathableAI-org/styles/issues/5 -f "labels[]=oracle-approved"',
      'curl -X POST -d \'{"labels":["oracle-approved"]}\' https://api.github.com/repos/PathableAI-org/styles/issues/5/labels',
      'cd x && gh label create oracle-approved',
    ])
      assert.ok(denied(bash(command)), command)
  })

  it('denies the GitHub MCP label tools', () => {
    assert.ok(
      denied(
        mcp('mcp__github__add_labels_to_issue', {
          issue_number: 5,
          labels: ['oracle-approved'],
        }),
      ),
    )
    assert.ok(
      denied(
        mcp('mcp__github__update_issue', { labels: ['x', 'oracle-approved'] }),
      ),
    )
    assert.ok(
      denied(mcp('mcp__github__issue_write', { labels: ['oracle-approved'] })),
    )
    assert.ok(
      denied(
        mcp('mcp__github__update_pull_request', { label: 'oracle-approved' }),
      ),
    )
  })

  it('lets harmless calls through', () => {
    assert.strictEqual(
      bash('grep oracle-approved .agents/guardrails.md'),
      undefined,
    )
    assert.strictEqual(
      bash('gh pr edit 5 --add-label oracle-change'),
      undefined,
    )
    assert.strictEqual(bash('gh pr view 5'), undefined)
    assert.strictEqual(
      mcp('mcp__github__create_pull_request', {
        title: 't',
        body: 'A person adds oracle-approved after review.',
      }),
      undefined,
    )
    assert.strictEqual(
      mcp('mcp__github__add_labels_to_issue', { labels: ['oracle-change'] }),
      undefined,
    )
  })

  it('is wired in .claude/settings.json for Bash and GitHub MCP tools', () => {
    const entries = settings.hooks.PreToolUse.filter(({ hooks }) =>
      hooks.some(({ command }) => command.includes('oracle-label-hook.ts')),
    )
    const matchers = entries.map(({ matcher }) => matcher)
    assert.ok(matchers.includes('Bash'))
    const mcpMatcher = matchers.find((matcher) => matcher !== 'Bash')
    assert.ok(mcpMatcher)
    assert.ok(
      new RegExp(`^(?:${mcpMatcher})$`).test('mcp__github__update_issue'),
    )
  })
})

const hookPath = fileURLToPath(
  new URL('../claude/oracle-label-hook.ts', import.meta.url),
)
const LABEL = ['oracle', 'approved'].join('-')
const DENIED = `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"Only a person may add the \`${LABEL}\` label. Ask a person to add it after reviewing the oracle change (.agents/guardrails.md). When the command only mentions the label in prose (a pull request or issue body, a comment), put that text in a file and pass it with \`-F body=@<file>\`."}}\n`

describe('the hook program', () => {
  it.each<[name: string, input: string, stdout: string]>([
    [
      'denies a gh command that adds the label',
      JSON.stringify({
        tool_name: 'Bash',
        tool_input: { command: `gh pr edit 5 --add-label ${LABEL}` },
      }),
      DENIED,
    ],
    [
      'denies a GitHub MCP call that adds the label',
      JSON.stringify({
        tool_name: 'mcp__github__issue_write',
        tool_input: { labels: [LABEL] },
      }),
      DENIED,
    ],
    [
      'says nothing about a plain grep for the label',
      JSON.stringify({
        tool_name: 'Bash',
        tool_input: { command: `grep ${LABEL} file` },
      }),
      '',
    ],
    ['says nothing on input that is not JSON', 'not json', ''],
    // Depths that overflow the call stack of a recursive walk, and a width that
    // overflows it when an array is spread into one call. Either overflow
    // crashes the hook and lets the call through.
    ...[3700, 10_000].map((depth): [string, string, string] => [
      `denies a GitHub MCP call with the label nested ${depth} arrays deep`,
      `{"tool_name":"mcp__github__issue_write","tool_input":{"labels":${'['.repeat(depth)}"${LABEL}"${']'.repeat(depth)}}}`,
      DENIED,
    ]),
    [
      'denies a GitHub MCP call with the label after 200000 other labels',
      JSON.stringify({
        tool_name: 'mcp__github__issue_write',
        tool_input: { labels: [...Array<string>(200_000).fill('x'), LABEL] },
      }),
      DENIED,
    ],
  ])('%s, and exits 0', (_name, input, stdout) => {
    const result = spawnSync(process.execPath, [hookPath], {
      input,
      encoding: 'utf8',
    })
    assert.strictEqual(result.stdout, stdout)
    assert.strictEqual(result.stderr, '')
    assert.strictEqual(result.status, 0)
  })
})

const AskOutput = Schema.fromJsonString(
  Schema.Struct({
    hookSpecificOutput: Schema.Struct({
      hookEventName: Schema.Literal('PreToolUse'),
      permissionDecision: Schema.Literal('ask'),
      permissionDecisionReason: Schema.String,
    }),
  }),
)
const decodeAskOutput = Schema.decodeUnknownSync(AskOutput)

/**
 * Runs a copy of the hook program from a directory where no package, and so no
 * implementation module's import, can be resolved.
 */
function runIsolated(input: string) {
  const dir = mkdtempSync(join(tmpdir(), 'oracle-label-hook-'))
  try {
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
    for (const name of [
      'hook-entry.ts',
      'oracle-label.ts',
      'oracle-label-hook.ts',
    ]) {
      cpSync(
        fileURLToPath(new URL(`../claude/${name}`, import.meta.url)),
        join(dir, name),
      )
    }
    return spawnSync(process.execPath, [join(dir, 'oracle-label-hook.ts')], {
      cwd: dir,
      input,
      encoding: 'utf8',
    })
  } finally {
    rmSync(dir, { force: true, recursive: true })
  }
}

describe('the hook program when its modules cannot be loaded', () => {
  it.each([
    [
      'before a tool call',
      JSON.stringify({
        hook_event_name: 'PreToolUse',
        tool_name: 'Bash',
        tool_input: { command: 'gh pr view 5' },
      }),
    ],
    ['on input that is not JSON', 'not json'],
  ])('asks, naming pnpm install, and exits 0, %s', (_name, input) => {
    const result = runIsolated(input)
    assert.strictEqual(result.status, 0)
    assert.strictEqual(result.stderr, '')
    const output = decodeAskOutput(result.stdout).hookSpecificOutput
    assert.match(output.permissionDecisionReason, /oracle-label hook/)
    assert.match(output.permissionDecisionReason, /could not be loaded/)
    assert.match(output.permissionDecisionReason, /pnpm install/)
  })
})
