// Demonstration edit for #1512 V-001; closed unmerged.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const packageRoot = resolve(__dirname, '../..')
const manifest = JSON.parse(
  readFileSync(resolve(packageRoot, 'package.json'), 'utf8'),
) as { sideEffects?: unknown }

describe('side effects declaration', () => {
  it('declares only the root stylesheet as having side effects', () => {
    expect(manifest.sideEffects).toEqual(['./styles.css'])
  })
})
