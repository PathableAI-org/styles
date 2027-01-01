// The token lint on test layers: what it prints and fails with. The root's
// scripts/tests/styles-build.test.ts runs it on the live source.

import { assert, describe, it } from '@effect/vitest'
import { Cause, Effect, Layer, Path, Runtime } from 'effect'
import { TestConsole } from 'effect/testing'

import { report } from './cli.ts'
import { lintTokens } from './lint-tokens.ts'
import { memoryFiles } from './memory-files.ts'
import { StylesPackage } from './styles-package.ts'

const SEMANTIC = `$semantic-colors: (
  'text': black,
);
:where(:root) {
  --pathable-color-text: black;
}
`

/** A styles package whose token sources define one color, plus `files`. */
const styles = (files: Record<string, string> = {}) =>
  Object.fromEntries(
    Object.entries({
      'src/_colors.scss': '',
      'src/_semantic.scss': SEMANTIC,
      'src/_typography.scss': '',
      'src/_elevation.scss': '',
      ...files,
    }).map(([file, text]) => [`/styles/${file}`, text]),
  )

const run = (files: Record<string, string>, unreadable: Array<string> = []) =>
  Effect.gen(function* () {
    const error = yield* lintTokens.pipe(
      Effect.as(undefined),
      Effect.catch((failure) => Effect.succeed(failure)),
    )
    // As the bin does, so that a second print of a printed problem shows.
    if (error) yield* report(Cause.fail(error))
    return {
      error,
      out: yield* TestConsole.logLines,
      err: yield* TestConsole.errorLines,
    }
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        StylesPackage.layerTest('/styles'),
        memoryFiles(files, unreadable),
        Path.layer,
      ),
    ),
  )

describe('lint-tokens program', () => {
  it.effect('prints the defined count and that every reference resolves', () =>
    Effect.gen(function* () {
      const result = yield* run(
        styles({ 'src/a/b.scss': 'a { color: var(--pathable-color-text); }' }),
      )
      assert.deepStrictEqual(result, {
        error: undefined,
        out: [
          'Defined tokens: 1\n',
          'All var(--*) references resolve to defined tokens.',
        ],
        err: [],
      })
    }),
  )

  it.effect(
    'prints each undefined reference on standard output and fails',
    () =>
      Effect.gen(function* () {
        const { error, out, err } = yield* run(
          styles({
            'src/a.scss': 'a {\n  color: var(--pathable-color-texx);\n}\n',
            'src/stories/s.ts': "const gap = 'var(--nothing-like-it-at-all)'\n",
          }),
        )
        assert.deepStrictEqual(out, [
          'Defined tokens: 1\n',
          'Undefined token references: 2\n',
          'src/a.scss:2: undefined token "--pathable-color-texx"',
          '  Did you mean: --pathable-color-text?',
          'src/stories/s.ts:1: undefined token "--nothing-like-it-at-all"',
        ])
        assert.deepStrictEqual(err, [])
        assert.strictEqual(error?._tag, 'UndefinedTokenReferences')
        assert.strictEqual(Runtime.getErrorExitCode(error), 1)
      }),
  )

  const HEADER = '--pathable-color-* :root consolidation check failed:\n'
  const NOT_ONE = (count: number) =>
    `  Expected exactly 1 :where(:root) block declaring --pathable-color-* tokens, found ${count}.`

  for (const [name, files, problems] of [
    [
      'no block',
      {
        'src/_semantic.scss':
          "$semantic-colors: (\n  'text': black,\n);\n:root {\n  --pathable-color-text: black;\n}\n",
      },
      [NOT_ONE(0)],
    ],
    [
      'a second block in another file',
      { 'src/other.scss': ':where(:root) { --pathable-color-x: red; }\n' },
      [
        NOT_ONE(2),
        '  --pathable-color-* tokens must be declared only in _semantic.scss; found in src/other.scss.',
        '  Found 1 --pathable-color-* declaration(s) outside _semantic.scss.',
      ],
    ],
    [
      'a color the map lacks',
      {
        'src/_semantic.scss': `${SEMANTIC}a { --pathable-color-extra: red; }\n`,
      },
      [
        '  _semantic.scss :where(:root) block declares 2 --pathable-color-* token(s); expected 1 from the $semantic-colors map.',
      ],
    ],
  ] as const) {
    it.effect(`fails the consolidation check on ${name}`, () =>
      Effect.gen(function* () {
        const { error, out, err } = yield* run(styles(files))
        assert.deepStrictEqual(out, [HEADER, ...problems])
        assert.deepStrictEqual(err, [])
        assert.strictEqual(error?._tag, 'ColorTokensNotConsolidated')
        assert.strictEqual(Runtime.getErrorExitCode(error), 1)
      }),
    )
  }

  it.effect('fails with the file it cannot read', () =>
    Effect.gen(function* () {
      const { error, out } = yield* run(styles(), [
        '/styles/src/_elevation.scss',
      ])
      assert.strictEqual(error?._tag, 'FileUnreadable')
      assert.include(error?.message, '/styles/src/_elevation.scss')
      assert.strictEqual(Runtime.getErrorExitCode(error), 1)
      assert.deepStrictEqual(out, [])
    }),
  )
})
