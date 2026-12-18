#!/usr/bin/env node
// Claude Code PreToolUse and PostToolUse hook for Bash.
//
// Before a command runs, it asks a person when the command may write to a
// guardrail file (a redirection, tee, sed -i, cp, mv, rm, git checkout -- or
// git apply naming one, or inline interpreter code that names one and writes),
// and records which guardrail files are already changed. After the command, it
// tells the agent to stop and ask the person (exit 2) when the command changed
// a guardrail file it was not asked about. Every other command passes through.
// See scripts/guardrail-write.mjs and
// docs/engineering/git-workflow.md#guardrail-changes.

import { readFileSync } from 'node:fs'

// The decision module is loaded dynamically so that a failure to load it (the
// guardrail list reaches `@pathableai/behaviour-harness/oracle` by package
// name, which needs `pnpm install`) fails closed: a crash exits 1, which
// Claude Code treats as non-blocking, so every write would run unchecked.
const input = JSON.parse(readFileSync(0, 'utf8'))

// Only the load is caught: a runtime error in the hook itself is not a
// missing install and keeps its own message.
let runGuardrailWriteHook
try {
  ;({ runGuardrailWriteHook } = await import('../guardrail-write.mjs'))
} catch (error) {
  const event = input?.hook_event_name
  const detail = String(error?.message ?? error).split('\n')[0]
  if (event === 'PostToolUse' || event === 'PostToolUseFailure') {
    process.stderr.write(
      `Stop: the guardrail check could not run, so this shell command's changes to guardrail files were not checked (${detail}). ` +
        'Run `pnpm install`, tell the person, and ask them to review the working tree for guardrail changes before you go on.',
    )
    process.exitCode = 2
  } else {
    process.stdout.write(
      `${JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'ask',
          permissionDecisionReason: `The guardrail list could not be loaded (${detail}), so this command was not checked for writes to guardrail files. Run \`pnpm install\`, then approve the command only if it writes no guardrail file.`,
        },
      })}\n`,
    )
    process.exitCode = 0
  }
}

if (runGuardrailWriteHook) runGuardrailWriteHook(input)
