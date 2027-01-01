import { assert, describe, it } from '@effect/vitest'

import { extractDeclaredTokens, findUndefinedReferences } from './tokens.ts'

/**
 * A synthetic defined-token set, so the reference tests do not depend on the
 * live token source files.
 */
const FIXTURE_TOKENS = [
  '--elevation-sm',
  '--pathable-color-text',
  '--pathable-space-2',
  '--radius-md',
  '--space-4',
  '--space-8',
  '--usa-font-size-body-sm',
]

/** Lints one synthetic SCSS fixture against the synthetic token set. */
const lint = (content: string) =>
  findUndefinedReferences(
    [{ file: 'fixture.scss', content }],
    FIXTURE_TOKENS,
    extractDeclaredTokens(content),
  )

const undefinedTokens = (content: string) =>
  lint(content).map((issue) => issue.token)

describe('lint-tokens undefined references', () => {
  it('fails an undefined non-prefixed spacing token and suggests a defined one', () => {
    const issues = lint(
      '.fixture {\n  display: flex;\n  gap: var(--space-2);\n}\n',
    )
    assert.strictEqual(issues.length, 1)
    assert.strictEqual(issues[0]?.token, '--space-2')
    assert.strictEqual(issues[0]?.line, 3)
    assert.deepStrictEqual(issues[0]?.suggestions, ['--space-4', '--space-8'])
  })

  it('fails undefined tokens in other non-prefixed families', () => {
    assert.deepStrictEqual(
      undefinedTokens(
        '.fixture {\n  border-radius: var(--radius-xs);\n  box-shadow: var(--elevation-xxl);\n  font-size: var(--usa-font-size-sm);\n}\n',
      ),
      ['--radius-xs', '--elevation-xxl', '--usa-font-size-sm'],
    )
  })

  it('still fails an undefined --pathable-* token', () => {
    assert.deepStrictEqual(
      undefinedTokens('.fixture { color: var(--pathable-color-missing); }\n'),
      ['--pathable-color-missing'],
    )
  })

  it('fails the formerly exempted legacy typography tokens', () => {
    assert.deepStrictEqual(
      undefinedTokens(
        '.fixture {\n  font-size: var(--pathable-font-size-body-xs);\n}\n.fixture__title {\n  font-size: var(--pathable-font-size-heading-xl);\n}\n',
      ),
      ['--pathable-font-size-body-xs', '--pathable-font-size-heading-xl'],
    )
  })

  it('fails the undefined token nested inside a fallback', () => {
    assert.deepStrictEqual(
      undefinedTokens(
        '.fixture { gap: var(--pathable-fixture-gap, var(--space-2)); }\n',
      ),
      ['--space-2'],
    )
  })

  it('fails a reference wrapped across lines and reports the token line', () => {
    const issues = lint('.fixture {\n  gap: var(\n    --space-2\n  );\n}\n')
    assert.deepStrictEqual(
      issues.map((issue) => [issue.token, issue.line]),
      [['--space-2', 3]],
    )
  })

  it('passes defined tokens, fallbacks and locally declared properties', () => {
    const issues = lint(
      [
        '.fixture {',
        '  --fixture-gap: 4px;',
        '  gap: var(--space-4);',
        '  padding: var(--pathable-space-2);',
        '  border-radius: var(--radius-md);',
        '  margin: var(--fixture-gap);',
        '  z-index: var(--z-index-overlay, 1000);',
        '}',
        '',
      ].join('\n'),
    )
    assert.deepStrictEqual(issues, [])
  })

  it('does not treat a BEM modifier before a pseudo-class as a declaration', () => {
    assert.deepStrictEqual(
      undefinedTokens(
        '.fixture--sm:hover {\n  gap: var(--sm);\n}\n.fixture {\n  &--md:hover {\n    gap: var(--md);\n  }\n}\n',
      ),
      ['--sm', '--md'],
    )
  })

  it('does not treat an interpolated modifier or a feature query as a declaration', () => {
    assert.deepStrictEqual(
      undefinedTokens(
        '.fixture {\n  #{&}--active:hover {\n    gap: var(--active);\n  }\n}\n@supports (--css: variables) {\n  .fixture { gap: var(--css); }\n}\n',
      ),
      ['--active', '--css'],
    )
  })

  it('does not let a line comment containing /* hide later declarations', () => {
    assert.deepStrictEqual(
      undefinedTokens(
        '// see stories/*.ts for usage\n.a { --fixture-x: 1px; }\n/* note */\n.b { margin: var(--fixture-x); }\n',
      ),
      [],
    )
  })

  it('checks references inside comments', () => {
    assert.deepStrictEqual(
      undefinedTokens('margin: 0; // was var(--fixture-old)\n'),
      ['--fixture-old'],
    )
  })

  it('does not treat a declaration in a comment as a declaration', () => {
    assert.deepStrictEqual(
      undefinedTokens(
        '// --space-2: not a real token\n/* --space-3: also not real */\n.fixture { gap: var(--space-2); padding: var(--space-3); }\n',
      ),
      ['--space-2', '--space-3'],
    )
  })
})
