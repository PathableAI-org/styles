// Milestone "Component pages as their own workspace": this test is removed when
// the milestone closes. It checks the ESLint zone that rejects an import into
// components/ by path from outside it, and lets an import by package name pass.

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { after, test } from 'node:test'

const repoRoot = resolve(import.meta.dirname, '..', '..')
const holder = join(repoRoot, 'tmp')
mkdirSync(holder, { recursive: true })
const scratch = mkdtempSync(join(holder, 'import-rule-'))
after(() => rmSync(scratch, { recursive: true, force: true }))

function lint(name, source) {
  const file = join(scratch, name)
  writeFileSync(file, source)
  return spawnSync('pnpm', ['exec', 'eslint', '--no-ignore', file], {
    cwd: repoRoot,
    encoding: 'utf8',
  })
}

test('Component pages as their own workspace (removed when the milestone closes): a relative import into components/ fails ESLint naming the rule', () => {
  const result = lint(
    'planted.mjs',
    "import { readPages } from '../../components/index.mjs'\nexport default readPages\n",
  )
  assert.notEqual(result.status, 0)
  assert.match(result.stdout, /import-x\/no-restricted-paths/u)
})

test('Component pages as their own workspace (removed when the milestone closes): a relative import into components/ from a root-level file fails ESLint naming the rule', () => {
  const file = join(repoRoot, `import-rule-root-${process.pid}.mjs`)
  writeFileSync(
    file,
    "import { readPages } from './components/index.mjs'\nexport default readPages\n",
  )
  try {
    const result = spawnSync('pnpm', ['exec', 'eslint', '--no-ignore', file], {
      cwd: repoRoot,
      encoding: 'utf8',
    })
    assert.notEqual(result.status, 0)
    assert.match(result.stdout, /import-x\/no-restricted-paths/u)
  } finally {
    rmSync(file, { force: true })
  }
})

test('Component pages as their own workspace (removed when the milestone closes): an import by package name passes ESLint', () => {
  const result = lint(
    'by-name.mjs',
    "import { readPages } from '@pathableai/component-pages'\nexport default readPages\n",
  )
  assert.equal(result.status, 0, result.stdout + result.stderr)
})
