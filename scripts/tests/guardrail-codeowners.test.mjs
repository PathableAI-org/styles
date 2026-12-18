import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

import { oraclePaths } from '@pathableai/behaviour-harness/oracle'

import { guardrailPaths } from '../guardrail-paths.mjs'

const entries = readFileSync(
  new URL('../../.github/CODEOWNERS', import.meta.url),
  'utf8',
)
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => line.split(/\s+/))

// CODEOWNERS anchors a directory or file pattern with a leading `/`; a `**/`
// pattern is written as is.
const codeownersPattern = (pattern) =>
  pattern.startsWith('**/') ? pattern : `/${pattern}`

void describe('guardrail paths and CODEOWNERS', () => {
  void it('puts every oracle path in guardrailPaths', () => {
    for (const { pattern } of oraclePaths)
      assert.ok(guardrailPaths.includes(pattern), pattern)
  })

  void it('guards the oracle list and the oracle guard', () => {
    for (const path of [
      'packages/behaviour-harness/oracle.mjs',
      'packages/behaviour-harness/oracle-guard.mjs',
    ])
      assert.ok(guardrailPaths.includes(path), path)
  })

  void it('gives every guardrail pattern a person-owned CODEOWNERS entry', () => {
    for (const pattern of guardrailPaths) {
      const entry = entries.find(
        ([path]) => path === codeownersPattern(pattern),
      )
      assert.ok(entry, `no CODEOWNERS entry for ${pattern}`)
      const owners = entry.slice(1)
      assert.ok(owners.length > 0, pattern)
      for (const owner of owners)
        assert.match(owner, /^@[\w-]+$/, `${pattern}: ${owner} is not a person`)
    }
  })
})
