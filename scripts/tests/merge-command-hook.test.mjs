import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  ALLOW_REASON,
  hookOutput,
  isExactMergeCommand,
  MCP_MERGE_TOOL,
  mcpMergeDenial,
  MERGE_ALLOW_RULE,
  mergeCommandDenial,
} from '../claude/merge-command-hook.mjs'

const settings = JSON.parse(
  readFileSync(new URL('../../.claude/settings.json', import.meta.url), 'utf8'),
)
const hookPath = fileURLToPath(
  new URL('../claude/merge-command-hook.mjs', import.meta.url),
)

const SHA = 'a'.repeat(40)
const MERGE = `gh api -X PUT repos/PathableAI-org/styles/pulls/1042/merge -f merge_method=squash -f sha=${SHA}`
const denies = (command) => mergeCommandDenial(command) !== undefined

// The allow rule as Claude Code reads it: `*` matches any characters.
const allowRuleMatches = (command) => {
  const pattern = MERGE_ALLOW_RULE.slice('Bash('.length, -1)
  const source = pattern
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*')
  return new RegExp(`^${source}$`, 's').test(command)
}

void describe('merge allow rule', () => {
  void it('is in .claude/settings.json, with auto-merge still denied', () => {
    const { allow, deny } = settings.permissions
    assert.ok(allow.includes(MERGE_ALLOW_RULE))
    assert.ok(allow.includes('mcp__github__merge_pull_request'))
    for (const rule of [
      'mcp__github__enable_pr_auto_merge',
      'Bash(gh api *auto_merge*)',
      'Bash(curl *auto_merge*)',
      'Bash(gh api *enablePullRequestAutoMerge*)',
    ])
      assert.ok(deny.includes(rule), rule)
  })

  void it('runs this hook on every Bash and MCP merge call', () => {
    for (const tool of ['Bash', MCP_MERGE_TOOL]) {
      const commands = settings.hooks.PreToolUse.filter(
        ({ matcher }) => matcher === tool,
      ).flatMap(({ hooks }) => hooks.map(({ command }) => command))
      assert.ok(
        commands.includes(
          'node "$CLAUDE_PROJECT_DIR/scripts/claude/merge-command-hook.mjs"',
        ),
        tool,
      )
    }
  })

  void it('denies a merge call behind a wrapper or a pipe', () => {
    for (const command of [
      `echo -f merge_method=merge | xargs ${MERGE}`,
      `xargs ${MERGE}`,
      `timeout 30 ${MERGE}`,
      `nice ${MERGE}`,
      `env GH_HOST=x ${MERGE}`,
      `cat body.json | ${MERGE}`,
      `(${MERGE})`,
      `sleep 1 & ${MERGE}`,
      `echo -f merge_method=merge | xargs \\\n${MERGE}`,
      `timeout 30 \\\n  ${MERGE}`,
    ])
      assert.equal(denies(command), true, command)
    for (const command of [
      `git fetch origin && ${MERGE}`,
      `git fetch origin || ${MERGE}`,
      `git fetch origin; ${MERGE}`,
      `git fetch origin\n${MERGE}`,
    ])
      assert.equal(denies(command), false, command)
  })

  void it('lets the MCP merge tool through only for a squash merge here', () => {
    const call = (tool_input) =>
      hookOutput({ tool_name: MCP_MERGE_TOOL, tool_input })
    const input = {
      owner: 'PathableAI-org',
      repo: 'styles',
      pullNumber: 1042,
      merge_method: 'squash',
    }
    assert.equal(call(input), undefined)
    assert.equal(
      mcpMergeDenial({ ...input, owner: 'pathableai-org' }),
      undefined,
    )
    for (const bad of [
      { ...input, owner: 'someone-else' },
      { ...input, repo: 'other' },
      { ...input, merge_method: 'merge' },
      { ...input, merge_method: 'rebase' },
      { owner: 'PathableAI-org', repo: 'styles', pullNumber: 1042 },
      undefined,
    ])
      assert.equal(
        call(bad)?.hookSpecificOutput.permissionDecision,
        'deny',
        JSON.stringify(bad),
      )
  })

  void it('lets the exact merge form through', () => {
    assert.ok(allowRuleMatches(MERGE))
    for (const command of [
      MERGE,
      `gh api -X PUT repos/PathableAI-org/styles/pulls/7/merge -f sha=${SHA} -f merge_method=squash`,
      `${MERGE} `,
      `${MERGE} && git fetch origin main`,
      `${MERGE}; echo merged`,
      `${MERGE} | jq .merged`,
      'gh api repos/PathableAI-org/styles/pulls/1042',
      'gh api repos/PathableAI-org/styles/pulls/1042/merge',
      'gh api -X PUT repos/PathableAI-org/styles/pulls/1/reviews/2/dismissals -f message=x',
      'git status',
    ])
      assert.equal(denies(command), false, command)
  })

  void it('denies every other command the allow rule matches', () => {
    for (const command of [
      `gh api -X PUT repos/PathableAI-org/styles/pulls/1/reviews/2/dismissals -f message=/merge x`,
      `gh api -X PUT repos/PathableAI-org/styles/pulls/1/update-branch -f x=/merge y`,
      `gh api -X PUT repos/PathableAI-org/styles/pulls/1/requested_reviewers -f r=/merge -f y=1`,
      `gh api -X PUT repos/PathableAI-org/styles/pulls/1/merge -f merge_method=squash`,
      `gh api -X PUT repos/PathableAI-org/styles/pulls/1/merge -f merge_method=merge -f sha=${SHA}`,
      `gh api -X PUT repos/PathableAI-org/styles/pulls/1/merge -f merge_method=squash -f sha=abc123`,
      `${MERGE} -f commit_title=x`,
      `${MERGE} -X DELETE`,
      `${MERGE} --input body.json`,
      `gh api -X PUT repos/PathableAI-org/styles/pulls/1/merge -f merge_method=squash -f "sha=${SHA}; x=/merge y"`,
    ]) {
      assert.ok(allowRuleMatches(command), `rule matches: ${command}`)
      assert.equal(denies(command), true, command)
    }
  })

  void it('denies a non-exact merge call anywhere in a compound command', () => {
    assert.equal(
      denies(
        `${MERGE} && gh api -X PUT repos/PathableAI-org/styles/pulls/1/merge -f merge_method=squash`,
      ),
      true,
    )
    assert.equal(
      denies(
        `gh api -X PUT repos/pathableai-org/styles/pulls/1/merge -f merge_method=squash -f sha=${SHA}`,
      ),
      true,
    )
  })

  void it('allows only a command that is exactly one merge call', () => {
    const decide = (command) =>
      hookOutput({ tool_name: 'Bash', tool_input: { command } })
        ?.hookSpecificOutput.permissionDecision
    for (const command of [
      MERGE,
      `${MERGE} `,
      `  ${MERGE}\t`,
      `gh api -X PUT repos/PathableAI-org/styles/pulls/7/merge -f sha=${SHA} -f merge_method=squash`,
    ]) {
      assert.ok(isExactMergeCommand(command), command)
      assert.equal(decide(command), 'allow', command)
    }
    assert.deepEqual(
      hookOutput({ tool_name: 'Bash', tool_input: { command: MERGE } }),
      {
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'allow',
          permissionDecisionReason: ALLOW_REASON,
        },
      },
    )
    // An allow covers the whole command, so a compound command that holds an
    // exact merge gets no decision and the permission rules decide.
    for (const command of [
      `${MERGE} && git fetch origin main`,
      `${MERGE}; echo merged`,
      `${MERGE} | jq .merged`,
      `git fetch origin && ${MERGE}`,
      `git fetch origin\n${MERGE}`,
      `${MERGE}\n`,
      `${MERGE} && rm -rf node_modules`,
      'gh api repos/PathableAI-org/styles/pulls/1042',
      'git status',
    ]) {
      assert.equal(isExactMergeCommand(command), false, command)
      assert.equal(decide(command), undefined, command)
    }
    for (const command of [
      `${MERGE} -f commit_title=x`,
      `timeout 30 ${MERGE}`,
      `${MERGE} && gh api -X PUT repos/PathableAI-org/styles/pulls/1/merge -f merge_method=squash`,
      `gh api -X PUT repos/pathableai-org/styles/pulls/1/merge -f merge_method=squash -f sha=${SHA}`,
    ]) {
      assert.equal(isExactMergeCommand(command), false, command)
      assert.equal(decide(command), 'deny', command)
    }
    assert.equal(isExactMergeCommand(undefined), false)
    assert.equal(
      hookOutput({ tool_name: 'Edit', tool_input: { command: MERGE } }),
      undefined,
    )
  })

  void it('prints a decision only when it allows or denies', () => {
    assert.equal(
      hookOutput({
        tool_name: 'Bash',
        tool_input: { command: `${MERGE} && git status` },
      }),
      undefined,
    )
    assert.equal(
      hookOutput({ tool_name: 'Edit', tool_input: { command: `${MERGE} x` } }),
      undefined,
    )
    const run = spawnSync(process.execPath, [hookPath], {
      input: JSON.stringify({
        tool_name: 'Bash',
        tool_input: { command: `${MERGE} -f commit_title=x` },
      }),
      encoding: 'utf8',
    })
    assert.equal(run.status, 0)
    const { hookSpecificOutput } = JSON.parse(run.stdout)
    assert.equal(hookSpecificOutput.hookEventName, 'PreToolUse')
    assert.equal(hookSpecificOutput.permissionDecision, 'deny')
    const allowed = spawnSync(process.execPath, [hookPath], {
      input: JSON.stringify({
        tool_name: 'Bash',
        tool_input: { command: MERGE },
      }),
      encoding: 'utf8',
    })
    assert.equal(allowed.status, 0)
    assert.equal(
      JSON.parse(allowed.stdout).hookSpecificOutput.permissionDecision,
      'allow',
    )
    const quiet = spawnSync(process.execPath, [hookPath], {
      input: JSON.stringify({
        tool_name: 'Bash',
        tool_input: { command: `${MERGE} && git status` },
      }),
      encoding: 'utf8',
    })
    assert.equal(quiet.status, 0)
    assert.equal(quiet.stdout, '')
  })
})
