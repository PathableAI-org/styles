#!/usr/bin/env node
// Claude Code PreToolUse hook for Bash and for the GitHub MCP
// `merge_pull_request` tool. It allows or denies the merge requests that
// `.claude/settings.json` allows without a prompt. ./merge-command.ts decides.

import { runHookEntry } from './hook-entry.ts'

await runHookEntry({
  name: 'merge-command',
  load: () => import('./merge-command.ts'),
})
