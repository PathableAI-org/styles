// The `styles-build` bin on the live source of `@pathableai/styles`. These
// tests are not in the bin's own workspace because it cannot declare the
// styles package, which depends on it: that would be a dependency cycle.

import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname } from 'node:path'

import { NodeServices } from '@effect/platform-node'
import { assert, describe, it } from '@effect/vitest'
import { Effect, FileSystem, Path } from 'effect'

const styles = dirname(
  createRequire(import.meta.url).resolve('@pathableai/styles/package.json'),
)

const run = (subcommand: string, cwd: string) =>
  spawnSync('styles-build', [subcommand], { cwd, encoding: 'utf8' })

/** Every token the token source files define. */
const TOKENS = [
  '--pathable-color-action-primary-bg',
  '--pathable-color-action-primary-text',
  '--pathable-color-action-secondary-bg',
  '--pathable-color-action-secondary-text',
  '--pathable-color-bg',
  '--pathable-color-focus-ring',
  '--pathable-color-link',
  '--pathable-color-on-accent',
  '--pathable-color-status-danger-bg',
  '--pathable-color-status-danger-text',
  '--pathable-color-status-success-bg',
  '--pathable-color-status-success-text',
  '--pathable-color-status-warning-bg',
  '--pathable-color-status-warning-text',
  '--pathable-color-surface',
  '--pathable-color-text',
  '--pathable-color-text-muted',
  '--pathable-brand-bright-blue-brooks',
  '--pathable-brand-lived-in-lime',
  '--pathable-brand-pathable-blue',
  '--pathable-font-body',
  '--pathable-font-heading',
  '--pathable-font-weight-bold',
  '--pathable-font-weight-normal',
]

/** A temporary styles package with a copy of the live `src` files `names`. */
const copyOf = Effect.fnUntraced(function* (names: ReadonlyArray<string>) {
  const fs = yield* FileSystem.FileSystem
  const path = yield* Path.Path
  const folder = yield* fs.makeTempDirectoryScoped()
  yield* fs.makeDirectory(path.join(folder, 'src'))
  for (const name of names) {
    yield* fs.copyFile(
      path.join(styles, 'src', name),
      path.join(folder, 'src', name),
    )
  }
  return {
    folder,
    write: (name: string, text: string) =>
      fs.writeFileString(path.join(folder, 'src', name), text),
  }
})

const TOKEN_SOURCES = [
  '_colors.scss',
  '_semantic.scss',
  '_typography.scss',
  '_elevation.scss',
]

describe('styles-build lint-tokens on the live source', () => {
  // The sources declare no other custom property, so a count of all of them
  // means the lint takes each as defined. The set then holds no token of a
  // removed family and no `--usa-*` alias.
  it.effect('defines exactly the declared design tokens', () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const path = yield* Path.Path
      const sources = yield* Effect.forEach(TOKEN_SOURCES, (name) =>
        fs.readFileString(path.join(styles, 'src', name)),
      )
      const declared = Array.from(
        sources.join('\n').matchAll(/(--[\w-]+)\s*:/gu),
        (match) => match[1] ?? '',
      )
      assert.deepStrictEqual(
        Array.from(new Set(declared)).sort(),
        TOKENS.toSorted(),
      )
      const { status, stdout, stderr } = run('lint-tokens', styles)
      assert.strictEqual(status, 0, stdout + stderr)
      assert.match(
        stdout,
        new RegExp(`^Defined tokens: ${TOKENS.length}$`, 'mu'),
      )
    }).pipe(Effect.provide(NodeServices.layer)),
  )

  it.effect('scans the SCSS sources', () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const path = yield* Path.Path
      const { folder, write } = yield* copyOf(TOKEN_SOURCES)
      const spacing = yield* fs.readFileString(
        path.join(styles, 'src', '_spacing.scss'),
      )
      yield* write('_spacing.scss', `a { b: var(--planted); }\n${spacing}`)
      const { status, stdout } = run('lint-tokens', folder)
      assert.strictEqual(status, 1)
      assert.include(stdout, 'src/_spacing.scss:1: undefined token "--planted"')
    }).pipe(Effect.provide(NodeServices.layer)),
  )
})

describe('the live styles source', () => {
  // The hand-written styles stories were removed. The lint still scans
  // `src/stories`, for any added back.
  it.effect('has no story file for lint-tokens to scan', () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const path = yield* Path.Path
      assert.isFalse(yield* fs.exists(path.join(styles, 'src', 'stories')))
    }).pipe(Effect.provide(NodeServices.layer)),
  )
})

describe('styles-build check-deviations on the live source', () => {
  it('passes', () => {
    const { status, stdout, stderr } = run('check-deviations', styles)
    assert.strictEqual(status, 0, stderr)
    assert.match(
      stdout,
      /^check-deviations: \d+ deviation\(s\) registered and cited\n$/u,
    )
  })
})
