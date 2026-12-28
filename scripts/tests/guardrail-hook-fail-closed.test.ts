import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from '@effect/vitest'
import { fileURLToPath } from 'node:url'

const scripts = fileURLToPath(new URL('..', import.meta.url))

/** A copy of the hook and its modules where `@pathableai/behaviour-harness/oracle` cannot be resolved. */
const isolatedHook = () => {
  const dir = mkdtempSync(join(tmpdir(), 'guardrail-hook-'))
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  mkdirSync(join(dir, 'claude'))
  for (const name of ['guardrail-write-hook.ts', 'hook-entry.ts'])
    cpSync(join(scripts, 'claude', name), join(dir, 'claude', name))
  for (const name of readdirSync(scripts).filter((file) =>
    /^guardrail-.*\.ts$/.test(file),
  ))
    cpSync(join(scripts, name), join(dir, name))
  return {
    dir,
    script: join(dir, 'claude', 'guardrail-write-hook.ts'),
  }
}

describe('guardrail write hook when its modules cannot be loaded', () => {
  const run = (event: string, input?: string) => {
    const { dir, script } = isolatedHook()
    try {
      return spawnSync(process.execPath, [script], {
        cwd: dir,
        encoding: 'utf8',
        input:
          input ??
          JSON.stringify({
            cwd: dir,
            hook_event_name: event,
            session_id: 'session-fail-closed',
            tool_input: { command: 'echo x > AGENTS.md' },
            tool_name: 'Bash',
            tool_use_id: 'toolu_fail_closed',
          }),
      })
    } finally {
      rmSync(dir, { force: true, recursive: true })
    }
  }

  it('asks, and exits 0, before a command', () => {
    const result = run('PreToolUse')
    assert.equal(result.status, 0)
    const output = (
      JSON.parse(result.stdout) as {
        hookSpecificOutput: {
          permissionDecision: string
          permissionDecisionReason: string
        }
      }
    ).hookSpecificOutput
    assert.equal(output.permissionDecision, 'ask')
    assert.match(output.permissionDecisionReason, /could not be loaded/)
    assert.match(output.permissionDecisionReason, /pnpm install/)
  })

  it('stops and asks after a command, so the failure is not silent', () => {
    for (const event of ['PostToolUse', 'PostToolUseFailure']) {
      const result = run(event)
      assert.equal(result.status, 2)
      assert.match(result.stderr, /^Stop: the guardrail check could not run/)
    }
  })

  // The whole output, so that the messages stay as they are.
  it('says exactly what it said before, on the streams it used', () => {
    const before = run('PreToolUse')
    const detail = /could not be loaded \((.*)\), so this command/.exec(
      before.stdout,
    )?.[1]
    assert.ok(detail)
    assert.equal(before.stderr, '')
    assert.equal(
      before.stdout,
      `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"The guardrail list could not be loaded (${detail}), so this command was not checked for writes to guardrail files. Run \`pnpm install\`, then approve the command only if it writes no guardrail file."}}\n`,
    )
    const after = run('PostToolUse')
    const afterDetail = /were not checked \((.*)\)\. Run/.exec(
      after.stderr,
    )?.[1]
    assert.ok(afterDetail)
    assert.equal(after.stdout, '')
    assert.equal(
      after.stderr,
      `Stop: the guardrail check could not run, so this shell command's changes to guardrail files were not checked (${afterDetail}). Run \`pnpm install\`, tell the person, and ask them to review the working tree for guardrail changes before you go on.`,
    )
  })

  it('crashes on input that is not JSON, as it did before', () => {
    const result = run('PreToolUse', 'not json')
    assert.equal(result.status, 1)
    assert.equal(result.stdout, '')
  })
})
