// The deviations check on test layers: what it prints and fails with.

import { assert, describe, it } from '@effect/vitest'
import { Cause, Effect, Layer, Path, Runtime } from 'effect'
import { TestConsole } from 'effect/testing'

import { checkDeviations } from './check-deviations.ts'
import { report } from './cli.ts'
import { memoryFiles } from './memory-files.ts'
import { StylesPackage } from './styles-package.ts'

const REGISTER = `# Checkbox

## DEV-001: Title

- **Component:** checkbox
- **Claim family:** focus-visible
- **Override:** a/b.scss
- **USWDS does:** x
- **PathAble changes:** y
- **Reason:** z
- **USWDS version:** 3.14.0
- **Upstream:** u
`

const MANIFEST = '{"dependencies":{"@uswds/uswds":"3.14.0"}}'

const styles = (files: Record<string, string> = {}) => ({
  '/styles/package.json': MANIFEST,
  '/styles/deviations/README.md': '## not an entry\n',
  '/styles/deviations/checkbox.md': REGISTER,
  '/styles/src/a/b.scss': '// USWDS deviation DEV-001\n',
  ...files,
})

const run = (files: Record<string, string>, unreadable: Array<string> = []) =>
  Effect.gen(function* () {
    const error = yield* checkDeviations.pipe(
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

describe('check-deviations program', () => {
  it.effect('prints the count on standard output for a clean run', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* run(styles()), {
        error: undefined,
        out: ['check-deviations: 1 deviation(s) registered and cited'],
        err: [],
      })
    }),
  )

  it.effect('prints each problem on standard error and fails', () =>
    Effect.gen(function* () {
      const { error, out, err } = yield* run(
        styles({ '/styles/src/a/b.scss': '// USWDS deviation DEV-002\n' }),
      )
      const at = 'packages/styles/deviations/checkbox.md: DEV-001'
      assert.deepStrictEqual(err, [
        'packages/styles/src/a/b.scss cites DEV-002, which the register lacks',
        `${at}: a/b.scss does not cite DEV-001`,
        `${at}: no SCSS file cites it`,
      ])
      assert.deepStrictEqual(out, [])
      assert.strictEqual(error?._tag, 'DeviationProblems')
      assert.strictEqual(Runtime.getErrorExitCode(error), 1)
    }),
  )

  for (const [name, text] of [
    ['lacks the dependency', '{"dependencies":{}}'],
    ['gives a number', '{"dependencies":{"@uswds/uswds":3}}'],
    ['is not JSON', '{'],
    [
      'starts with a byte order mark',
      '\uFEFF{"dependencies":{"@uswds/uswds":"3.14.0"}}',
    ],
  ] as const) {
    it.effect(`fails when package.json ${name}`, () =>
      Effect.gen(function* () {
        const { error } = yield* run(styles({ '/styles/package.json': text }))
        assert.strictEqual(error?._tag, 'ManifestInvalid')
        assert.strictEqual(Runtime.getErrorExitCode(error), 1)
      }),
    )
  }

  for (const [name, files] of [
    ['the folder is missing', {}],
    ['it holds only the README', { '/styles/deviations/README.md': '' }],
  ] as const) {
    it.effect(`fails with no register file when ${name}`, () =>
      Effect.gen(function* () {
        const { error } = yield* run(files)
        assert.strictEqual(error?._tag, 'NoRegisterFile')
        assert.strictEqual(
          error?.message,
          'packages/styles/deviations/ has no register file',
        )
        assert.strictEqual(Runtime.getErrorExitCode(error), 1)
      }),
    )
  }

  it.effect('reads no heading after a byte order mark', () =>
    Effect.gen(function* () {
      const { err } = yield* run(
        styles({
          '/styles/deviations/checkbox.md': '\uFEFF## DEV-001: Title\n',
        }),
      )
      assert.deepStrictEqual(err, [
        'packages/styles/src/a/b.scss cites DEV-001, which the register lacks',
      ])
    }),
  )

  it.effect('fails with the file it cannot read', () =>
    Effect.gen(function* () {
      const { error } = yield* run(styles(), ['/styles/src/a/b.scss'])
      assert.strictEqual(error?._tag, 'FileUnreadable')
      assert.include(error?.message, '/styles/src/a/b.scss')
    }),
  )
})
