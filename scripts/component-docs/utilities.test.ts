import { expect, it } from '@effect/vitest'

import { readSelectorClasses } from './utilities.ts'

it('every selector class is read, unescaped, but none inside a pseudo-class argument', () => {
  const css = [
    '.grid-row > .grid-col:hover { display: flex }',
    '@media (min-width: 30em) { .mobile-lg\\:grid-col-6 { width: 50% } }',
    '.pathable-box:not(:where(.pathable-button)) .usa-list { margin: 0 }',
  ].join('\n')
  expect([...readSelectorClasses(css)].sort()).toStrictEqual([
    'grid-col',
    'grid-row',
    'mobile-lg:grid-col-6',
    'pathable-box',
    'usa-list',
  ])
})
