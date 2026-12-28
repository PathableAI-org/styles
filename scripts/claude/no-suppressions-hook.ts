#!/usr/bin/env node
// Claude Code PreToolUse hook for Edit, Write and MultiEdit. It blocks a file
// change that newly introduces a lint, format or type-check suppression
// directive. ./no-suppressions.ts decides.

import { runHookEntry } from './hook-entry.ts'

await runHookEntry({
  name: 'no-suppressions',
  load: () => import('./no-suppressions.ts'),
})
