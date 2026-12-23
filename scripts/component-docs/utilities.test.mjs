import assert from 'node:assert/strict'
import { test } from 'node:test'

import { readSelectorClasses } from './utilities.mjs'

test('every selector class is read, unescaped, but none inside a pseudo-class argument', () => {
  const css = [
    '.grid-row > .grid-col:hover { display: flex }',
    '@media (min-width: 30em) { .mobile-lg\\:grid-col-6 { width: 50% } }',
    '.pathable-box:not(:where(.pathable-button)) .usa-list { margin: 0 }',
  ].join('\n')
  assert.deepEqual([...readSelectorClasses(css)].sort(), [
    'grid-col',
    'grid-row',
    'mobile-lg:grid-col-6',
    'pathable-box',
    'usa-list',
  ])
})
