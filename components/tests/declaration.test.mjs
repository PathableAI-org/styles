import assert from 'node:assert/strict'
import { test } from 'node:test'

import { accessibilityProblems } from '../index.mjs'

const presence = (page) => accessibilityProblems(page, { depth: 'presence' })

test('a static page without a declaration is one missing-declaration error naming the file', () => {
  const plain = { file: 'widget.md', slug: 'widget', data: { kind: 'static' } }
  const errors = presence(plain)
  assert.equal(errors.length, 1)
  assert.equal(errors[0].file, 'widget.md')
  assert.match(errors[0].message, /^a static page must declare its/u)
  assert.match(errors[0].message, /"accessibility" field/u)
})

test('a declared static page and a page of another kind are not missing a declaration', () => {
  const declared = {
    slug: 'a',
    data: { kind: 'static', accessibility: { claims: {} } },
  }
  assert.deepEqual(presence(declared), [])
  for (const kind of ['token', 'component', undefined]) {
    assert.deepEqual(presence({ slug: 'w', data: { kind } }), [], String(kind))
  }
})
