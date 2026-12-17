import assert from 'node:assert/strict'
import { test } from 'node:test'

import { accessibilityProblems } from '../index.mjs'

const STATIC_PUBLIC = {
  styles: { behaviour: 'static', visibility: 'public' },
}
const presence = (page) => accessibilityProblems(page, { depth: 'presence' })

test('a component static and public in styles without a declaration is one missing-declaration error naming the file', () => {
  const plain = {
    file: 'widget.md',
    slug: 'widget',
    data: { kind: 'component', implementations: STATIC_PUBLIC },
  }
  const errors = presence(plain)
  assert.equal(errors.length, 1)
  assert.equal(errors[0].file, 'widget.md')
  assert.match(errors[0].message, /^a static page must declare its/u)
  assert.match(errors[0].message, /"accessibility" field/u)
})

test('a declared static page and a page of another kind are not missing a declaration', () => {
  const declared = {
    slug: 'a',
    data: {
      kind: 'component',
      implementations: STATIC_PUBLIC,
      accessibility: { claims: {} },
    },
  }
  assert.deepEqual(presence(declared), [])
  for (const kind of ['token', 'component', undefined]) {
    assert.deepEqual(presence({ slug: 'w', data: { kind } }), [], String(kind))
  }
})
