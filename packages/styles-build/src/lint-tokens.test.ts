// The token lint: on the live source of the styles package, and on test layers
// for what it prints and fails with.

import { NodeServices } from '@effect/platform-node'
import { assert, describe, it } from '@effect/vitest'
import { Effect, Layer, Path, Runtime } from 'effect'
import { TestConsole } from 'effect/testing'
import { spawnSync } from 'node:child_process'
import { basename } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import {
  lintTokens,
  listScannedFiles,
  readDefinedTokens,
} from './lint-tokens.ts'
import { memoryFiles } from './memory-files.ts'
import { stylesFolder } from './styles-folder.ts'
import { StylesPackage } from './styles-package.ts'

const live = Layer.mergeAll(
  StylesPackage.layerTest(stylesFolder),
  NodeServices.layer,
)

describe('lint-tokens defined token set', () => {
  it.effect('defines exactly the declared design tokens', () =>
    Effect.gen(function* () {
      const definedTokens = yield* readDefinedTokens
      const colorTokens = definedTokens.filter((token) =>
        token.startsWith('--pathable-color-'),
      )
      assert.strictEqual(colorTokens.length, 17)
      assert.deepStrictEqual(
        definedTokens.filter((token) => !token.startsWith('--pathable-color-')),
        [
          '--pathable-brand-bright-blue-brooks',
          '--pathable-brand-lived-in-lime',
          '--pathable-brand-pathable-blue',
          '--pathable-font-body',
          '--pathable-font-heading',
          '--pathable-font-weight-bold',
          '--pathable-font-weight-normal',
        ],
      )
      assert.strictEqual(definedTokens.length, 24)
    }).pipe(Effect.provide(live)),
  )

  it.effect('defines no removed token family', () =>
    Effect.gen(function* () {
      const definedTokens = yield* readDefinedTokens
      for (const prefix of [
        '--space-',
        '--radius-',
        '--ui-',
        '--pathable-space-',
        '--pathable-font-size-',
        '--pathable-bg-',
        '--pathable-margin-',
      ]) {
        assert.deepStrictEqual(
          definedTokens.filter((token) => token.startsWith(prefix)),
          [],
          `expected no defined ${prefix}* token`,
        )
      }
    }).pipe(Effect.provide(live)),
  )

  it.effect('defines no --usa-* alias tokens', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        (yield* readDefinedTokens).filter((token) =>
          token.startsWith('--usa-'),
        ),
        [],
      )
    }).pipe(Effect.provide(live)),
  )
})

describe('lint-tokens scanned files and entry point', () => {
  it.effect('scans SCSS sources, and story files when src/stories exists', () =>
    Effect.gen(function* () {
      const { scssFiles, storyFiles } = yield* listScannedFiles
      assert.isTrue(
        scssFiles.some((file) => basename(file) === '_spacing.scss'),
      )
      // The hand-written styles stories were removed, so no story file is
      // scanned today; the scan stays for any added back.
      assert.deepStrictEqual(storyFiles, [])
    }).pipe(Effect.provide(live)),
  )

  it('runs and reports when invoked as a script', () => {
    const result = spawnSync(
      process.execPath,
      [fileURLToPath(new URL('./cli.ts', import.meta.url)), 'lint-tokens'],
      { cwd: stylesFolder, encoding: 'utf-8' },
    )
    assert.strictEqual(result.status, 0, result.stdout + result.stderr)
    assert.match(result.stdout, /Defined tokens: \d+/)
  })
})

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
