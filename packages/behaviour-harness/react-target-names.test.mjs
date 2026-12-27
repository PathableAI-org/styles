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

test('the date picker, date range picker and header targets run in two shards, every other React target in one', () => {
  const sharded = [
    'react-date-picker',
    'react-date-picker-controlled',
    'react-date-range-picker',
    'react-date-range-picker-controlled',
    'react-header',
    'react-header-controlled',
  ]
  const declared = reactTargets()
  assert.deepEqual(
    declared
      .filter(({ shards }) => shards === 2)
      .map(({ name }) => name)
      .sort(),
    [...sharded].sort(),
  )
  for (const { name, shards } of declared) {
    assert.equal(shards, sharded.includes(name) ? 2 : 1, name)
  }
})
