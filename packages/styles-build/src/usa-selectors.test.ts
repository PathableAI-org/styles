// Which selectors the build removes, and what it keeps of the rest.

import { assert, describe, it } from '@effect/vitest'
import { Result } from 'effect'
import postcss from 'postcss'

import {
  isUsaClassName,
  NEVER_MATCHES,
  stripFile,
  stripUsaSelectors,
} from './usa-selectors.ts'

const strip = (css: string) => {
  const root = postcss.parse(css)
  const counts = Result.getOrThrow(stripUsaSelectors(root))
  return { css: root.toString(), counts }
}

it('isUsaClassName matches usa- classes with or without a responsive prefix', () => {
  assert.strictEqual(isUsaClassName('usa-button'), true)
  assert.strictEqual(isUsaClassName('mobile-lg:usa-icon-list--size-lg'), true)
  assert.strictEqual(isUsaClassName('pathable-button'), false)
  assert.strictEqual(isUsaClassName('pathable-usa-thing'), false)
})

it('keeps the pathable- selectors of an extended rule and drops the usa- ones', () => {
  const { css, counts } = strip(
    '.usa-card .usa-card__img, .pathable-card .usa-card__img, .usa-card .pathable-card__img, .pathable-card .pathable-card__img { margin: 0 }',
  )
  assert.strictEqual(css, '.pathable-card .pathable-card__img { margin: 0 }')
  assert.deepStrictEqual(counts, { selectors: 3, rules: 0, blocks: 0 })
})

it('drops a rule whose every selector needs usa- markup, and the blocks it empties', () => {
  const { css, counts } = strip(
    '@layer pathable.components { .pathable-a { color: red } @media (min-width: 30em) { @supports (display: grid) { .usa-a, .pathable-a.usa-a--big { color: blue } } } }',
  )
  assert.strictEqual(
    css,
    '@layer pathable.components { .pathable-a { color: red } }',
  )
  assert.deepStrictEqual(counts, { selectors: 2, rules: 1, blocks: 2 })
})

it('drops responsive-prefixed usa- classes and usa- class attribute selectors', () => {
  const { css } = strip(
    '.mobile-lg\\:usa-icon-list--size-lg .pathable-icon-list__icon, [class*=usa-icon-list--size-].pathable-icon-list, .pathable-x [class^="usa-button"], .pathable-icon-list__icon { width: 1rem }',
  )
  assert.strictEqual(css, '.pathable-icon-list__icon { width: 1rem }')
})

it('keeps a :not() of usa- classes as a :not() that never excludes, with the same specificity', () => {
  const { css } = strip(
    '.pathable-sidenav a:not(.usa-button), .usa-sidenav a:not(.usa-button) { color: blue } .pathable-button:not(.usa-button--unstyled):not(.pathable-button--unstyled) { color: red }',
  )
  assert.strictEqual(
    css,
    `.pathable-sidenav a:not(${NEVER_MATCHES}) { color: blue } .pathable-button:not(${NEVER_MATCHES}):not(.pathable-button--unstyled) { color: red }`,
  )
})

it('removes only the usa- arguments of a :not() list', () => {
  const { css } = strip('.pathable-a:not(.usa-b, .pathable-b) { color: red }')
  assert.strictEqual(css, '.pathable-a:not(.pathable-b) { color: red }')
})

it('removes usa- arguments of :is() and :where(), and the selector when none is left', () => {
  const { css } = strip(
    '.pathable-form :where(.usa-input, .usa-select), .pathable-form :is(.usa-input, .pathable-input) { max-width: none }',
  )
  assert.strictEqual(
    css,
    '.pathable-form :is(.pathable-input) { max-width: none }',
  )
})

it('handles a usa- class nested inside :where(:not())', () => {
  const { css } = strip(
    '.pathable-form a:where(:not(.usa-button)):hover { color: red }',
  )
  assert.strictEqual(
    css,
    `.pathable-form a:where(:not(${NEVER_MATCHES})):hover { color: red }`,
  )
})

it('throws when removing a usa- argument would lower a kept selector’s specificity', () => {
  const result = stripUsaSelectors(
    postcss.parse('.pathable-a:is(.usa-b.usa-c, .pathable-b) { color: red }'),
  )
  if (Result.isSuccess(result)) assert.fail('expected SpecificityChanged')
  assert.strictEqual(result.failure._tag, 'SpecificityChanged')
  assert.match(
    result.failure.message,
    /changes the specificity of \.pathable-a:is\(\.usa-b\.usa-c, \.pathable-b\)/u,
  )
})

it('leaves keyframes, declarations and selectors without usa- alone', () => {
  const source =
    '@keyframes spin { from { opacity: 0 } to { opacity: 1 } } .pathable-list { counter-reset: usa-numbered-list; background: url("../img/usa-icons/x.svg") }'
  const { css, counts } = strip(source)
  assert.strictEqual(css, source)
  assert.deepStrictEqual(counts, { selectors: 0, rules: 0, blocks: 0 })
})

describe('stripFile', () => {
  const file = '/styles/dist/a.css'
  const css =
    '.usa-a, .pathable-a {\n  color: red;\n}\n\n/*# sourceMappingURL=a.css.map */\n'
  const map =
    '{"version":3,"sources":["a.scss"],"names":[],"mappings":"AAAA;EACE","file":"a.css"}'

  it('rewrites the CSS and the map, keeping the final newline', () => {
    const { output } = Result.getOrThrow(stripFile(file, css, map))
    assert.strictEqual(
      output?.css,
      '.pathable-a {\n  color: red;\n}\n\n/*# sourceMappingURL=a.css.map */\n',
    )
    assert.include(output?.map, '"a.scss"')
  })

  it('writes no map for a file that has none', () => {
    const { output } = Result.getOrThrow(
      stripFile(file, '.usa-a, .pathable-a { color: red }', undefined),
    )
    assert.deepStrictEqual(output, {
      css: '.pathable-a { color: red }',
      map: undefined,
    })
  })

  it('has nothing to write when no selector is removed', () => {
    assert.deepStrictEqual(
      Result.getOrThrow(
        stripFile(file, '.pathable-a { color: red }', undefined),
      ),
      { counts: { selectors: 0, rules: 0, blocks: 0 }, output: undefined },
    )
  })
})
