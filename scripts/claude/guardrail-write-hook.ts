#!/usr/bin/env node
// Claude Code PreToolUse and PostToolUse hook for Bash.
//
// Before a command runs, it asks a person when the command may write to a
// guardrail file (a redirection, tee, sed -i, cp, mv, rm, git checkout -- or
// git apply naming one, or inline interpreter code that names one and writes),
// and records which guardrail files are already changed. After the command, it
// tells the agent to stop and ask the person (exit 2) when the command changed
// a guardrail file it was not asked about. Every other command passes through.
// See scripts/guardrail-write.ts and
// docs/engineering/git-workflow.md#guardrail-changes.

import { runHookEntry } from './hook-entry.ts'

// Loading the check can fail before `pnpm install`: the guardrail list reaches
// `@pathableai/behaviour-harness/oracle` by package name.
await runHookEntry({
  name: 'guardrail-write',
  load: () => import('../guardrail-write.ts'),
  requireJson: true,
  messages: {
    ask: (detail) =>
      `The guardrail list could not be loaded (${detail}), so this command was not checked for writes to guardrail files. Run \`pnpm install\`, then approve the command only if it writes no guardrail file.`,
    stop: (detail) =>
      `Stop: the guardrail check could not run, so this shell command's changes to guardrail files were not checked (${detail}). Run \`pnpm install\`, tell the person, and ask them to review the working tree for guardrail changes before you go on.`,
  },
})
