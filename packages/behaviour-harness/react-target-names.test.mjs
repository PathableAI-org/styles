import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import process from 'node:process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { reactTargetNames } from './react-target-names.mjs'

test('the declared React targets are react and react-controlled', () => {
  assert.deepEqual(reactTargetNames(), ['react', 'react-controlled'])
})

test('only the targets of the @pathableai/react package are listed', () => {
  assert.deepEqual(
    reactTargetNames([
      { name: 'reference' },
      { name: 'other', package: '@pathableai/other' },
      { name: 'toggle', package: '@pathableai/react' },
    ]),
    ['toggle'],
  )
})

test('the command prints the names as a JSON array', () => {
  const script = fileURLToPath(
    new URL('react-target-names.mjs', import.meta.url),
  )
  const output = execFileSync(process.execPath, [script], { encoding: 'utf8' })
  assert.deepEqual(JSON.parse(output), ['react', 'react-controlled'])
})
