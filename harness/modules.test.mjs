import assert from 'node:assert/strict'
import { test } from 'node:test'

import { compareSnapshots, formatDifference } from './modules-check.mjs'
import { renderPage } from './modules.mjs'

test('renderPage links each stylesheet in order', () => {
  const page = renderPage(['/a.css', '/b.css'])
  assert.ok(page.indexOf('href="/a.css"') < page.indexOf('href="/b.css"'))
  assert.ok(!page.includes('<!-- stylesheets -->'))
})

const snapshot = (...rows) => ({
  props: ['color', 'display'],
  rows: rows.map(([path, pseudo, ...values]) => ({
    path,
    pseudo,
    values: values.slice(0, 2),
    extra: values[2] ?? {},
  })),
})

test('identical snapshots have no differences', () => {
  const a = snapshot(['html', '', 'red', 'block'])
  assert.deepEqual(compareSnapshots(a, structuredClone(a)), [])
})

test('a differing property is reported with both values', () => {
  const diffs = compareSnapshots(
    snapshot(
      ['html', '', 'red', 'block'],
      ['html > body', '::before', 'red', 'none'],
    ),
    snapshot(
      ['html', '', 'red', 'block'],
      ['html > body', '::before', 'blue', 'none'],
    ),
  )
  assert.deepEqual(diffs, [
    {
      path: 'html > body',
      pseudo: '::before',
      property: 'color',
      bundle: 'red',
      modules: 'blue',
    },
  ])
  assert.equal(
    formatDifference('a/b.html (phone)', diffs[0]),
    'a/b.html (phone): html > body ::before color: bundle "red" vs modules "blue"',
  )
})

test('a different element count is reported', () => {
  const diffs = compareSnapshots(
    snapshot(['html', '', 'red', 'block']),
    snapshot(['html', '', 'red', 'block'], ['html > body', '', 'red', 'block']),
  )
  assert.equal(diffs.length, 1)
  assert.equal(diffs[0].property, '(element)')
})

test('a custom property only on a descendant row is compared', () => {
  const rows = (extra) => [
    ['html', '', 'red', 'block'],
    ['html > body > div', '', 'red', 'block', extra],
  ]
  assert.deepEqual(
    compareSnapshots(
      snapshot(...rows({ '--ring': '2px' })),
      snapshot(...rows({ '--ring': '3px' })),
    ),
    [
      {
        path: 'html > body > div',
        pseudo: '',
        property: '--ring',
        bundle: '2px',
        modules: '3px',
      },
    ],
  )
  assert.deepEqual(
    compareSnapshots(
      snapshot(...rows({ '--ring': '2px' })),
      snapshot(...rows({})),
    ),
    [
      {
        path: 'html > body > div',
        pseudo: '',
        property: '--ring',
        bundle: '2px',
        modules: '(missing)',
      },
    ],
  )
})
