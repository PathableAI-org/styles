import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import process from 'node:process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { reactTargetNames } from './react-target-names.mjs'

test('exactly the targets of the @pathableai/react package are listed, in order', () => {
  assert.deepEqual(
    reactTargetNames([
      { name: 'reference' },
      { name: 'toggle', package: '@pathableai/react' },
      { name: 'other', package: '@pathableai/other' },
      { name: 'dialog', package: '@pathableai/react' },
    ]),
    ['toggle', 'dialog'],
  )
})

test('the command prints the declared React target names as a JSON array', () => {
  const script = fileURLToPath(
    new URL('react-target-names.mjs', import.meta.url),
  )
  const output = execFileSync(process.execPath, [script], { encoding: 'utf8' })
  assert.deepEqual(JSON.parse(output), reactTargetNames())
})
