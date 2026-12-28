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

import {
  ALLOW_REASON,
  hookOutput,
  isExactMergeCommand,
  MCP_MERGE_TOOL,
  mcpMergeDenial,
  MERGE_ALLOW_RULE,
  mergeCommandDenial,
  isExactQueueCommand,
  QUEUE_ALLOW_REASON,
  QUEUE_ALLOW_RULE,
  QUEUE_COMMAND,
} from '../claude/merge-command.ts'

const Settings = Schema.fromJsonString(
  Schema.Struct({
    permissions: Schema.Struct({
      allow: Schema.Array(Schema.String),
      deny: Schema.Array(Schema.String),
    }),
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
const hookPath = fileURLToPath(
  new URL('../claude/merge-command-hook.ts', import.meta.url),
)

const PrintedDecision = Schema.fromJsonString(
  Schema.Struct({
    hookSpecificOutput: Schema.Struct({
      hookEventName: Schema.String,
      permissionDecision: Schema.String,
    }),
  }),
)
const decodePrinted = Schema.decodeUnknownSync(PrintedDecision)

const SHA = 'a'.repeat(40)
const MERGE = `gh api -X PUT repos/PathableAI-org/styles/pulls/1042/merge -f merge_method=squash -f sha=${SHA}`
const denies = (command: string) => mergeCommandDenial(command) !== undefined

// The allow rule as Claude Code reads it: `*` matches any characters.
const allowRuleMatches = (command: string) => {
  const pattern = MERGE_ALLOW_RULE.slice('Bash('.length, -1)
  const source = pattern
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*')
  return new RegExp(`^${source}$`, 's').test(command)
}

describe('merge allow rule', () => {
  it('is in .claude/settings.json, with auto-merge still denied', () => {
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

  it('runs this hook on every Bash and MCP merge call', () => {
    for (const tool of ['Bash', MCP_MERGE_TOOL]) {
      const commands = settings.hooks.PreToolUse.filter(
        ({ matcher }) => matcher === tool,
      ).flatMap(({ hooks }) => hooks.map(({ command }) => command))
      assert.ok(
        commands.includes(
          'node "$CLAUDE_PROJECT_DIR/scripts/claude/merge-command-hook.ts"',
        ),
        tool,
      )
    }
  })

  it('denies a merge call behind a wrapper or a pipe', () => {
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
      assert.strictEqual(denies(command), true, command)
    for (const command of [
      `git fetch origin && ${MERGE}`,
      `git fetch origin || ${MERGE}`,
      `git fetch origin; ${MERGE}`,
      `git fetch origin\n${MERGE}`,
    ])
      assert.strictEqual(denies(command), false, command)
  })

  it('lets the MCP merge tool through only for a squash merge here', () => {
    const call = (tool_input: unknown) =>
      hookOutput({ tool_name: MCP_MERGE_TOOL, tool_input })
    const input = {
      owner: 'PathableAI-org',
      repo: 'styles',
      pullNumber: 1042,
      merge_method: 'squash',
    }
    assert.strictEqual(call(input), undefined)
    assert.strictEqual(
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
      assert.strictEqual(
        call(bad)?.hookSpecificOutput.permissionDecision,
        'deny',
        JSON.stringify(bad),
      )
  })

  it('lets the exact merge form through', () => {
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
      assert.strictEqual(denies(command), false, command)
  })

  it('denies every other command the allow rule matches', () => {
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
      assert.strictEqual(denies(command), true, command)
    }
  })

  it('denies a non-exact merge call anywhere in a compound command', () => {
    assert.strictEqual(
      denies(
        `${MERGE} && gh api -X PUT repos/PathableAI-org/styles/pulls/1/merge -f merge_method=squash`,
      ),
      true,
    )
    assert.strictEqual(
      denies(
        `gh api -X PUT repos/pathableai-org/styles/pulls/1/merge -f merge_method=squash -f sha=${SHA}`,
      ),
      true,
    )
  })

  it('allows only a command that is exactly one merge call', () => {
    const decide = (command: string) =>
      hookOutput({ tool_name: 'Bash', tool_input: { command } })
        ?.hookSpecificOutput.permissionDecision
    for (const command of [
      MERGE,
      `${MERGE} `,
      `  ${MERGE}\t`,
      `gh api -X PUT repos/PathableAI-org/styles/pulls/7/merge -f sha=${SHA} -f merge_method=squash`,
    ]) {
      assert.ok(isExactMergeCommand(command), command)
      assert.strictEqual(decide(command), 'allow', command)
    }
    assert.deepStrictEqual(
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
      assert.strictEqual(isExactMergeCommand(command), false, command)
      assert.strictEqual(decide(command), undefined, command)
    }
    for (const command of [
      `${MERGE} -f commit_title=x`,
      `timeout 30 ${MERGE}`,
      `${MERGE} && gh api -X PUT repos/PathableAI-org/styles/pulls/1/merge -f merge_method=squash`,
      `gh api -X PUT repos/pathableai-org/styles/pulls/1/merge -f merge_method=squash -f sha=${SHA}`,
    ]) {
      assert.strictEqual(isExactMergeCommand(command), false, command)
      assert.strictEqual(decide(command), 'deny', command)
    }
    assert.strictEqual(isExactMergeCommand(undefined), false)
    assert.strictEqual(
      hookOutput({ tool_name: 'Edit', tool_input: { command: MERGE } }),
      undefined,
    )
  })

  it('prints a decision only when it allows or denies', () => {
    assert.strictEqual(
      hookOutput({
        tool_name: 'Bash',
        tool_input: { command: `${MERGE} && git status` },
      }),
      undefined,
    )
    assert.strictEqual(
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
    assert.strictEqual(run.status, 0)
    const { hookSpecificOutput } = decodePrinted(run.stdout)
    assert.strictEqual(hookSpecificOutput.hookEventName, 'PreToolUse')
    assert.strictEqual(hookSpecificOutput.permissionDecision, 'deny')
    const allowed = spawnSync(process.execPath, [hookPath], {
      input: JSON.stringify({
        tool_name: 'Bash',
        tool_input: { command: MERGE },
      }),
      encoding: 'utf8',
    })
    assert.strictEqual(allowed.status, 0)
    assert.strictEqual(
      decodePrinted(allowed.stdout).hookSpecificOutput.permissionDecision,
      'allow',
    )
    const quiet = spawnSync(process.execPath, [hookPath], {
      input: JSON.stringify({
        tool_name: 'Bash',
        tool_input: { command: `${MERGE} && git status` },
      }),
      encoding: 'utf8',
    })
    assert.strictEqual(quiet.status, 0)
    assert.strictEqual(quiet.stdout, '')
  })
})

const QUEUE =
  'gh api -X PUT repos/PathableAI-org/styles/pulls/1042/merge-async -f merge_action=merge_queue'

// The queue allow rule read broadly: `*` matches any characters, and the
// trailing ` *` is also taken to match nothing. The documentation says it
// does not for a rule with two wildcards, so this is wider than Claude Code.
const queueRuleMatches = (command: string) => {
  const pattern = QUEUE_ALLOW_RULE.slice('Bash('.length, -1)
  const source = pattern
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*')
    .replace(/ \.\*$/, '(?: .*)?')
  return new RegExp(`^${source}$`, 's').test(command)
}

const decideBash = (command: string) =>
  hookOutput({ tool_name: 'Bash', tool_input: { command } })?.hookSpecificOutput
    .permissionDecision

describe('merge-queue allow rule', () => {
  it('is in .claude/settings.json next to the merge rule', () => {
    const { allow } = settings.permissions
    assert.strictEqual(allow.includes(QUEUE_ALLOW_RULE), true)
    assert.strictEqual(
      allow.indexOf(QUEUE_ALLOW_RULE),
      allow.indexOf(MERGE_ALLOW_RULE) + 1,
    )
    assert.strictEqual(
      QUEUE_COMMAND.replace('<number>', '1042'),
      QUEUE,
      'the documented form is the tested one',
    )
  })

  it('lets the exact queue form through with an explicit allow', () => {
    assert.strictEqual(queueRuleMatches(QUEUE), true)
    assert.strictEqual(allowRuleMatches(QUEUE), false)
    for (const command of [
      QUEUE,
      `${QUEUE} `,
      `  ${QUEUE}\t`,
      'gh api -X PUT repos/PathableAI-org/styles/pulls/7/merge-async -f merge_action=merge_queue',
    ]) {
      assert.strictEqual(denies(command), false, command)
      assert.strictEqual(isExactQueueCommand(command), true, command)
      assert.strictEqual(isExactMergeCommand(command), false, command)
      assert.strictEqual(decideBash(command), 'allow', command)
    }
    assert.deepStrictEqual(
      hookOutput({ tool_name: 'Bash', tool_input: { command: QUEUE } }),
      {
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'allow',
          permissionDecisionReason: QUEUE_ALLOW_REASON,
        },
      },
    )
    assert.strictEqual(isExactQueueCommand(undefined), false)
    assert.strictEqual(
      hookOutput({ tool_name: 'Edit', tool_input: { command: QUEUE } }),
      undefined,
    )
  })

  it('leaves polling and other repositories to the permission rules', () => {
    for (const command of [
      'gh api repos/PathableAI-org/styles/pulls/1042/merge-async/0f1e2d3c-aaaa-bbbb-cccc-000000000000',
      'gh api -X GET repos/PathableAI-org/styles/pulls/1042/merge-async/abc',
      'gh api -X PUT repos/someone-else/styles/pulls/1/merge-async -f merge_action=merge_queue',
    ]) {
      assert.strictEqual(queueRuleMatches(command), false, command)
      assert.strictEqual(denies(command), false, command)
      assert.strictEqual(decideBash(command), undefined, command)
    }
  })

  it('denies every other command the queue rule matches, naming the exact form', () => {
    for (const command of [
      `${QUEUE} -f merge_method=squash`,
      `${QUEUE} -f commit_title=x`,
      `${QUEUE} -f commit_message=x`,
      'gh api -X PUT repos/PathableAI-org/styles/pulls/1042/merge-async -f merge_method=squash -f merge_action=merge_queue',
      'gh api -X PUT repos/PathableAI-org/styles/pulls/1042/merge-async -f merge_action=merge',
      'gh api -X PUT repos/PathableAI-org/styles/pulls/1042/merge-async -f merge_action=merge_queue_x',
      'gh api -X PUT repos/PathableAI-org/styles/pulls/1042/merge-async -F merge_action=merge_queue',
      'gh api -X PUT repos/PathableAI-org/styles/pulls/1042/merge-async --input body.json',
      'gh api -X PUT repos/PathableAI-org/styles/pulls/0/merge-async -f merge_action=merge_queue',
      'gh api -X PUT repos/PathableAI-org/styles/pulls/x/merge-async -f merge_action=merge_queue',
      'gh api -X PUT repos/PathableAI-org/styles/pulls/1/2/merge-async -f merge_action=merge_queue',
      `${QUEUE} -X DELETE`,
      `${QUEUE} x`,
      `${QUEUE}\r`,
      `${QUEUE}#x`,
      `${QUEUE} > out`,
      'gh api -X PUT repos/PathableAI-org/styles/pulls/1042/merge-async',
      'gh api -X PUT repos/PathableAI-org/styles/pulls/1042/merge-async ',
      'gh api -X PUT repos/PathableAI-org/styles/pulls/1/reviews/2/dismissals -f message=/merge-async x',
    ]) {
      assert.strictEqual(
        queueRuleMatches(command),
        true,
        `rule matches: ${command}`,
      )
      const reason = mergeCommandDenial(command)
      assert.strictEqual(typeof reason, 'string', command)
      assert.strictEqual(reason?.includes(QUEUE_COMMAND), true, command)
      assert.strictEqual(decideBash(command), 'deny', command)
    }
    // A bare call is denied inside a compound command too.
    for (const command of [
      'gh api -X PUT repos/PathableAI-org/styles/pulls/1042/merge-async; git status',
      'git status && gh api -X PUT repos/PathableAI-org/styles/pulls/1042/merge-async',
    ])
      assert.strictEqual(decideBash(command), 'deny', command)
    // Another letter case is denied too, as for the pinned form.
    assert.strictEqual(
      decideBash(
        'gh api -X PUT repos/pathableai-org/styles/pulls/1/merge-async -f merge_action=merge_queue',
      ),
      'deny',
    )
  })

  it('denies a queue call behind a wrapper or a pipe', () => {
    for (const command of [
      `xargs ${QUEUE}`,
      `echo -f merge_method=squash | xargs ${QUEUE}`,
      `timeout 30 ${QUEUE}`,
      `env GH_HOST=x ${QUEUE}`,
      `sudo ${QUEUE}`,
      `nice ${QUEUE}`,
      `cat body.json | ${QUEUE}`,
      `(${QUEUE})`,
      `sleep 1 & ${QUEUE}`,
      `timeout 30 \\\n  ${QUEUE}`,
    ]) {
      assert.strictEqual(denies(command), true, command)
      assert.strictEqual(decideBash(command), 'deny', command)
    }
  })

  it('gives a compound command that holds the exact form no decision', () => {
    for (const command of [
      `git fetch origin && ${QUEUE}`,
      `git fetch origin || ${QUEUE}`,
      `git fetch origin; ${QUEUE}`,
      `git fetch origin\n${QUEUE}`,
      `${QUEUE} && git status`,
      `${QUEUE}; echo queued`,
      `${QUEUE} | jq .uuid`,
      `${QUEUE}&&git status`,
      `${QUEUE};git status`,
      `${QUEUE}|jq .uuid`,
      `${QUEUE} &`,
      `${QUEUE}\n`,
      `${QUEUE} && ${MERGE}`,
      `${MERGE} && ${QUEUE}`,
      // The text after an exact call is checked only as its own commands, so
      // this relies on Claude Code matching each part of a compound command
      // against the allow rules on its own.
      `${QUEUE}; echo /merge x`,
    ]) {
      assert.strictEqual(denies(command), false, command)
      assert.strictEqual(isExactQueueCommand(command), false, command)
      assert.strictEqual(decideBash(command), undefined, command)
    }
  })

  it('denies a non-exact queue or merge call anywhere in a compound command', () => {
    for (const [command, form] of [
      [`${QUEUE}; ${QUEUE} -f merge_method=squash`, QUEUE_COMMAND],
      [`git status && ${QUEUE} -f commit_title=x`, QUEUE_COMMAND],
      [
        `${QUEUE} && gh api -X PUT repos/PathableAI-org/styles/pulls/1/merge -f merge_method=squash`,
        'merge_method=squash -f sha=<head SHA>',
      ],
    ] as const) {
      const reason = mergeCommandDenial(command)
      assert.strictEqual(reason?.includes(form), true, command)
      assert.strictEqual(decideBash(command), 'deny', command)
    }
  })

  it('leaves the pinned merge form and the MCP rule as before', () => {
    assert.strictEqual(decideBash(MERGE), 'allow')
    assert.strictEqual(
      hookOutput({ tool_name: 'Bash', tool_input: { command: MERGE } })
        ?.hookSpecificOutput.permissionDecisionReason,
      ALLOW_REASON,
    )
    assert.strictEqual(
      mergeCommandDenial(`${MERGE} -f commit_title=x`)?.includes(
        'merge_method=squash -f sha=<head SHA>',
      ),
      true,
    )
    assert.strictEqual(
      hookOutput({
        tool_name: MCP_MERGE_TOOL,
        tool_input: {
          owner: 'PathableAI-org',
          repo: 'styles',
          pullNumber: 1,
          merge_method: 'squash',
        },
      }),
      undefined,
    )
  })

  it('prints the queue decision from the hook script', () => {
    const run = (command: string) =>
      spawnSync(process.execPath, [hookPath], {
        input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }),
        encoding: 'utf8',
      })
    const allowed = run(QUEUE)
    assert.strictEqual(allowed.status, 0)
    assert.strictEqual(
      decodePrinted(allowed.stdout).hookSpecificOutput.permissionDecision,
      'allow',
    )
    const denied = run(`${QUEUE} -f merge_method=squash`)
    assert.strictEqual(denied.status, 0)
    assert.strictEqual(
      decodePrinted(denied.stdout).hookSpecificOutput.permissionDecision,
      'deny',
    )
    const quiet = run(`${QUEUE} && git status`)
    assert.strictEqual(quiet.status, 0)
    assert.strictEqual(quiet.stdout, '')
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
  const dir = mkdtempSync(join(tmpdir(), 'merge-command-hook-'))
  try {
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
    for (const name of [
      'hook-entry.ts',
      'merge-command.ts',
      'merge-command-hook.ts',
    ]) {
      cpSync(
        fileURLToPath(new URL(`../claude/${name}`, import.meta.url)),
        join(dir, name),
      )
    }
    return spawnSync(process.execPath, [join(dir, 'merge-command-hook.ts')], {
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
        tool_input: { command: MERGE },
      }),
    ],
    ['on input that is not JSON', 'not json'],
  ])('asks, naming pnpm install, and exits 0, %s', (_name, input) => {
    const result = runIsolated(input)
    assert.strictEqual(result.status, 0)
    assert.strictEqual(result.stderr, '')
    const output = decodeAskOutput(result.stdout).hookSpecificOutput
    assert.match(output.permissionDecisionReason, /merge-command hook/)
    assert.match(output.permissionDecisionReason, /could not be loaded/)
    assert.match(output.permissionDecisionReason, /pnpm install/)
  })
})
