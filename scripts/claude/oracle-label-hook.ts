#!/usr/bin/env node
// Claude Code PreToolUse hook for Bash and the GitHub MCP tools. It denies the
// agent routes to adding the `oracle-approved` label. ./oracle-label.ts
// decides.

import { runHookEntry } from './hook-entry.ts'

await runHookEntry({
  name: 'oracle-label',
  load: () => import('./oracle-label.ts'),
})
