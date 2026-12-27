import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import process from 'node:process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { reactTargets } from './react-target-names.mjs'

test('exactly the targets of the @pathableai/react package are listed, in order, each with its shard count', () => {
  assert.deepEqual(
    reactTargets([
      { name: 'reference' },
      { name: 'toggle', package: '@pathableai/react' },
      { name: 'other', package: '@pathableai/other', shards: 3 },
      { name: 'dialog', package: '@pathableai/react', shards: 2 },
    ]),
    [
      { name: 'toggle', shards: 1 },
      { name: 'dialog', shards: 2 },
    ],
  )
})

test('the command prints the declared React targets as a JSON array', () => {
  const script = fileURLToPath(
    new URL('react-target-names.mjs', import.meta.url),
  )
  const output = execFileSync(process.execPath, [script], { encoding: 'utf8' })
  assert.deepEqual(JSON.parse(output), reactTargets())
})
