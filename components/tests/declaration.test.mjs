import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  accessibilityProblems,
  clientOnlyStates,
  reactProblems,
} from '../index.mjs'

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

const widget = (states, react = 'static') => ({
  slug: 'widget',
  data: {
    kind: 'component',
    implementations: {
      styles: {
        behaviour: 'static',
        visibility: react === 'static' ? 'public' : 'internal',
      },
      react: { behaviour: react, visibility: 'public' },
    },
    react: {
      export: 'Widget',
      props: [],
      ...(states !== undefined && { 'client-only': states }),
    },
  },
})
const messages = (page) => reactProblems(page).map(({ message }) => message)

test('react.client-only is an optional list of fixture state names', () => {
  for (const states of [undefined, [], ['open', 'menu-open-2']]) {
    assert.deepEqual(messages(widget(states)), [], String(states))
  }
  assert.deepEqual(clientOnlyStates(widget(['open'])), ['open'])
  assert.deepEqual(clientOnlyStates(widget()), [])
  assert.deepEqual(clientOnlyStates(undefined), [])
})

test('react.client-only refuses other shapes, other names and duplicates', () => {
  assert.deepEqual(messages(widget('open')), [
    'react.client-only must be a list of fixture state names',
  ])
  for (const name of ['Open', 'open.html', '2-open', 3]) {
    assert.deepEqual(
      messages(widget([name])),
      [
        'react.client-only[0] must be a fixture state name in kebab-case, such as no-actions',
      ],
      String(name),
    )
  }
  assert.deepEqual(messages(widget(['open', 'open'])), [
    'react.client-only lists "open" twice',
  ])
})

test('a React-only page may not declare react.client-only', () => {
  assert.deepEqual(messages(widget(undefined, 'interactive')), [])
  assert.match(
    messages(widget(['open'], 'interactive'))[0],
    /^react\.client-only is not allowed/u,
  )
})
