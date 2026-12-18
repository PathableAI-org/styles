import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

import { hookOutput } from '../claude/oracle-label-hook.mjs'

const settings = JSON.parse(
  readFileSync(new URL('../../.claude/settings.json', import.meta.url), 'utf8'),
)

const bash = (command) =>
  hookOutput({ tool_name: 'Bash', tool_input: { command } })
const mcp = (tool_name, tool_input) => hookOutput({ tool_name, tool_input })
const denied = (output) =>
  output?.hookSpecificOutput?.permissionDecision === 'deny'

void describe('oracle-approved label hook', () => {
  void it('denies each Bash route to adding the label', () => {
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

  void it('denies the GitHub MCP label tools', () => {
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

  void it('lets harmless calls through', () => {
    assert.equal(bash('grep oracle-approved .agents/guardrails.md'), undefined)
    assert.equal(bash('gh pr edit 5 --add-label oracle-change'), undefined)
    assert.equal(bash('gh pr view 5'), undefined)
    assert.equal(
      mcp('mcp__github__create_pull_request', {
        title: 't',
        body: 'A person adds oracle-approved after review.',
      }),
      undefined,
    )
    assert.equal(
      mcp('mcp__github__add_labels_to_issue', { labels: ['oracle-change'] }),
      undefined,
    )
  })

  void it('is wired in .claude/settings.json for Bash and GitHub MCP tools', () => {
    const entries = settings.hooks.PreToolUse.filter(({ hooks }) =>
      hooks.some(({ command }) => command.includes('oracle-label-hook.mjs')),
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
