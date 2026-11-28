import assert from 'node:assert/strict'
import { test } from 'node:test'

import postcss from 'postcss'

import { usaSelectors } from './check-packed-css.mjs'
import {
  NEVER_MATCHES,
  isUsaClassName,
  stripUsaSelectors,
} from './strip-usa-selectors.mjs'

const strip = (css) => {
  const root = postcss.parse(css)
  const counts = stripUsaSelectors(root)
  return { css: root.toString(), counts }
}

test('isUsaClassName matches usa- classes with or without a responsive prefix', () => {
  assert.equal(isUsaClassName('usa-button'), true)
  assert.equal(isUsaClassName('mobile-lg:usa-icon-list--size-lg'), true)
  assert.equal(isUsaClassName('pathable-button'), false)
  assert.equal(isUsaClassName('pathable-usa-thing'), false)
})

test('keeps the pathable- selectors of an extended rule and drops the usa- ones', () => {
  const { css, counts } = strip(
    '.usa-card .usa-card__img, .pathable-card .usa-card__img, .usa-card .pathable-card__img, .pathable-card .pathable-card__img { margin: 0 }',
  )
  assert.equal(css, '.pathable-card .pathable-card__img { margin: 0 }')
  assert.deepEqual(counts, { selectors: 3, rules: 0, blocks: 0 })
})

test('drops a rule whose every selector needs usa- markup, and the blocks it empties', () => {
  const { css, counts } = strip(
    '@layer pathable.components { .pathable-a { color: red } @media (min-width: 30em) { @supports (display: grid) { .usa-a, .pathable-a.usa-a--big { color: blue } } } }',
  )
  assert.equal(css, '@layer pathable.components { .pathable-a { color: red } }')
  assert.deepEqual(counts, { selectors: 2, rules: 1, blocks: 2 })
})

test('drops responsive-prefixed usa- classes and usa- class attribute selectors', () => {
  const { css } = strip(
    '.mobile-lg\\:usa-icon-list--size-lg .pathable-icon-list__icon, [class*=usa-icon-list--size-].pathable-icon-list, .pathable-x [class^="usa-button"], .pathable-icon-list__icon { width: 1rem }',
  )
  assert.equal(css, '.pathable-icon-list__icon { width: 1rem }')
})

test('keeps a :not() of usa- classes as a :not() that never excludes, with the same specificity', () => {
  const { css } = strip(
    '.pathable-sidenav a:not(.usa-button), .usa-sidenav a:not(.usa-button) { color: blue } .pathable-button:not(.usa-button--unstyled):not(.pathable-button--unstyled) { color: red }',
  )
  assert.equal(
    css,
    `.pathable-sidenav a:not(${NEVER_MATCHES}) { color: blue } .pathable-button:not(${NEVER_MATCHES}):not(.pathable-button--unstyled) { color: red }`,
  )
})

test('removes only the usa- arguments of a :not() list', () => {
  const { css } = strip('.pathable-a:not(.usa-b, .pathable-b) { color: red }')
  assert.equal(css, '.pathable-a:not(.pathable-b) { color: red }')
})

test('removes usa- arguments of :is() and :where(), and the selector when none is left', () => {
  const { css } = strip(
    '.pathable-form :where(.usa-input, .usa-select), .pathable-form :is(.usa-input, .pathable-input) { max-width: none }',
  )
  assert.equal(css, '.pathable-form :is(.pathable-input) { max-width: none }')
})

test('handles a usa- class nested inside :where(:not())', () => {
  const { css } = strip(
    '.pathable-form a:where(:not(.usa-button)):hover { color: red }',
  )
  assert.equal(
    css,
    `.pathable-form a:where(:not(${NEVER_MATCHES})):hover { color: red }`,
  )
})

test('throws when removing a usa- argument would lower a kept selector’s specificity', () => {
  assert.throws(
    () => strip('.pathable-a:is(.usa-b.usa-c, .pathable-b) { color: red }'),
    /changes the specificity of \.pathable-a:is\(\.usa-b\.usa-c, \.pathable-b\)/u,
  )
})

test('leaves keyframes, declarations and selectors without usa- alone', () => {
  const source =
    '@keyframes spin { from { opacity: 0 } to { opacity: 1 } } .pathable-list { counter-reset: usa-numbered-list; background: url("../img/usa-icons/x.svg") }'
  const { css, counts } = strip(source)
  assert.equal(css, source)
  assert.deepEqual(counts, { selectors: 0, rules: 0, blocks: 0 })
})

test('usaSelectors finds usa- classes and class attributes anywhere in a selector', () => {
  assert.deepEqual(
    usaSelectors(
      '.pathable-a, .usa-a { color: red } .pathable-b:not(.usa-b) { color: red } [class*=usa-c] { color: red } .pathable-d:not([class~=""]) { color: red } @keyframes k { from { color: red } }',
    ),
    ['.usa-a', '.pathable-b:not(.usa-b)', '[class*=usa-c]'],
  )
})
