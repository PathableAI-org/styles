import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { equivalentMutants } from './stryker.config.mjs'
import { behaviourCode } from './target.mjs'
import { targets } from './targets.mjs'

const root = resolve(fileURLToPath(import.meta.url), '../../..')

test('no behaviour-code file carries an inline Stryker disable comment', () => {
  const files = behaviourCode(targets)
  assert.ok(files.length > 0)
  for (const file of files) {
    const source = readFileSync(resolve(root, file), 'utf8')
    assert.doesNotMatch(
      source,
      /stryker\s+(disable|restore)/i,
      `${file} suppresses a mutant inline; list it in equivalentMutants in stryker.config.mjs with a reason`,
    )
  }
})

test('every equivalent-mutant entry names a behaviour-code file, a position, a mutator and a reason', () => {
  const files = new Set(behaviourCode(targets))
  for (const entry of equivalentMutants) {
    assert.ok(files.has(entry.file), `${entry.file} is not behaviour code`)
    assert.ok(Number.isInteger(entry.line) && entry.line > 0, 'line')
    assert.ok(Number.isInteger(entry.column) && entry.column > 0, 'column')
    assert.equal(typeof entry.mutator, 'string')
    assert.notEqual(entry.mutator.trim(), '', 'mutator')
    assert.equal(typeof entry.reason, 'string')
    assert.notEqual(
      entry.reason.trim(),
      '',
      `${entry.file}:${entry.line} needs a reason`,
    )
  }
})
