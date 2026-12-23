import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

import { checkFixtures } from './check.mjs'

const scratch = mkdtempSync(join(tmpdir(), 'fixtures-check-'))
after(() => rmSync(scratch, { recursive: true, force: true }))

test('only .html fixtures go to html-validate, never the .jsx beside them', async () => {
  const dir = join(scratch, 'selection')
  mkdirSync(join(dir, 'mixed'), { recursive: true })
  writeFileSync(join(dir, 'mixed/default.html'), '<p>Text</p>\n')
  writeFileSync(join(dir, 'mixed/default.jsx'), ';<p>Text</p>\n')
  const { files, results } = await checkFixtures(dir)
  assert.equal(files, 1)
  assert.ok(results.every((result) => !result.filePath.endsWith('.jsx')))
})
