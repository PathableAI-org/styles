import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const scripts = fileURLToPath(new URL('..', import.meta.url))

/** A copy of the hook and its modules where `@pathableai/behaviour-harness/oracle` cannot be resolved. */
const isolatedHook = () => {
  const dir = mkdtempSync(join(tmpdir(), 'guardrail-hook-'))
  mkdirSync(join(dir, 'claude'))
  cpSync(
    join(scripts, 'claude', 'guardrail-write-hook.mjs'),
    join(dir, 'claude', 'guardrail-write-hook.mjs'),
  )
  for (const name of readdirSync(scripts).filter((file) =>
    /^guardrail-.*\.mjs$/.test(file),
  ))
    cpSync(join(scripts, name), join(dir, name))
  return {
    dir,
    script: join(dir, 'claude', 'guardrail-write-hook.mjs'),
  }
}

void describe('guardrail write hook when its modules cannot be loaded', () => {
  const run = (event) => {
    const { dir, script } = isolatedHook()
    try {
      return spawnSync(process.execPath, [script], {
        cwd: dir,
        encoding: 'utf8',
        input: JSON.stringify({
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

  void it('asks, and exits 0, before a command', () => {
    const result = run('PreToolUse')
    assert.equal(result.status, 0)
    const output = JSON.parse(result.stdout).hookSpecificOutput
    assert.equal(output.permissionDecision, 'ask')
    assert.match(output.permissionDecisionReason, /could not be loaded/)
    assert.match(output.permissionDecisionReason, /pnpm install/)
  })

  void it('stops and asks after a command, so the failure is not silent', () => {
    for (const event of ['PostToolUse', 'PostToolUseFailure']) {
      const result = run(event)
      assert.equal(result.status, 2)
      assert.match(result.stderr, /^Stop: the guardrail check could not run/)
    }
  })
})
