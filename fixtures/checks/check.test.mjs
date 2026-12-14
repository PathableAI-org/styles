import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

import { readFixtures } from '../index.mjs'
import { exampleProblems } from './check.mjs'

const scratch = mkdtempSync(join(tmpdir(), 'fixtures-check-'))
after(() => rmSync(scratch, { recursive: true, force: true }))

function read(files) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(scratch, path, '..'), { recursive: true })
    writeFileSync(join(scratch, path), content)
  }
  return readFixtures(scratch)
}

test('a folder with any example needs one for every fixture', () => {
  const problems = exampleProblems(
    read({
      'alert/default.html': '<div>Text</div>\n',
      'alert/default.jsx': ';<div>Text</div>\n',
      'alert/other.html': '<div>Other</div>\n',
    }),
  )
  assert.match(
    problems.join('\n'),
    /alert\/other\.html: no other\.jsx React example/u,
  )
})
