// The families table of the accessibility claims guide lists exactly the
// exported family ids, in order.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

import { FAMILY_IDS } from '../index.mjs'

const repoRoot = join(import.meta.dirname, '..', '..')
const guide = readFileSync(
  join(repoRoot, 'docs', 'testing', 'accessibility-claims.md'),
  'utf8',
)

/** The ids in the first column of the table under "## Families". */
function tableIds(markdown) {
  const section = markdown
    .split(/^## /mu)
    .find((part) => part.startsWith('Families\n'))
  assert.ok(section, 'the guide has a "## Families" section')
  return section
    .split('\n')
    .filter((line) => line.startsWith('|'))
    .map((line) => line.match(/^\|\s*`([^`]+)`\s*\|/u)?.[1])
    .filter(Boolean)
}

test('the families table of the claims guide lists the exported family ids in order', () => {
  assert.deepEqual(tableIds(guide), [...FAMILY_IDS])
})
