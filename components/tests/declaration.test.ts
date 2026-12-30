import { assert, it } from '@effect/vitest'

import type { PageRecord } from '../declaration.ts'
import { accessibilityProblems } from '../index.ts'

const STATIC_PUBLIC = {
  styles: { behaviour: 'static', visibility: 'public' },
}
const presence = (page: PageRecord) =>
  accessibilityProblems(page, { depth: 'presence' })

it('a component static and public in styles without a declaration is one missing-declaration error naming the file', () => {
  const plain = {
    file: 'widget.md',
    slug: 'widget',
    data: { kind: 'component', implementations: STATIC_PUBLIC },
  }
  const errors = presence(plain)
  assert.strictEqual(errors.length, 1)
  const [error] = errors
  assert.ok(error)
  assert.strictEqual(error.file, 'widget.md')
  assert.match(error.message, /^a static page must declare its/u)
  assert.match(error.message, /"accessibility" field/u)
})

it('a declared static page and a page of another kind are not missing a declaration', () => {
  const declared = {
    slug: 'a',
    data: {
      kind: 'component',
      implementations: STATIC_PUBLIC,
      accessibility: { claims: {} },
    },
  }
  assert.deepStrictEqual(presence(declared), [])
  for (const kind of ['token', 'component', undefined]) {
    assert.deepStrictEqual(
      presence({ slug: 'w', data: { kind } }),
      [],
      String(kind),
    )
  }
})
