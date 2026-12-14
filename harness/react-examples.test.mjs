import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { readPublicExports } from './react-examples.mjs'

test('the public exports are the value exports of a types entry', () => {
  const dir = mkdtempSync(join(tmpdir(), 'react-exports-'))
  try {
    writeFileSync(
      join(dir, 'other.d.ts'),
      [
        'export declare const X: number',
        'export declare const Y: number',
        'export declare function Fn(): void',
        'export interface Props { a: string }',
        'export type Alias = string',
        '',
      ].join('\n'),
    )
    writeFileSync(
      join(dir, 'index.d.ts'),
      [
        'export declare function Alert(): null',
        'export declare const Button: () => null',
        "export { X, Fn } from './other'",
        "export { Y as Z } from './other'",
        'export interface AlertProps { a: string }',
        'export type Size = string',
        "export type { Props, Alias as Other } from './other'",
        '',
      ].join('\n'),
    )
    assert.deepEqual([...readPublicExports(join(dir, 'index.d.ts'))].sort(), [
      'Alert',
      'Button',
      'Fn',
      'X',
      'Z',
    ])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('a missing types entry fails with a message naming the React build', () => {
  assert.throws(
    () => readPublicExports('/nonexistent/dist/index.d.ts'),
    /pnpm --filter @pathableai\/react build/u,
  )
})
