// The Schema decoding of the two files the generator reads from its caller:
// the CSS manifest and package.json. Every package here is made up.

import { assert, describe, it } from '@effect/vitest'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll } from 'vitest'

import { gatherTarget, readStylesManifest } from './write.ts'

const root = mkdtempSync(join(tmpdir(), 'styles-manifest-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

const SPECIFIER = '@pathableai/styles/css/manifest.json'
const HINT =
  'dist/css/manifest.json is missing: run `pnpm --filter @pathableai/styles build` first'

const write = (path: string, contents: unknown) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(contents))
}

/**
 * A caller's package folder with a made-up styles package installed, holding
 * `manifest` unless it is unbuilt.
 */
const caller = (
  name: string,
  manifest?: unknown,
  exportsMap: Record<string, string> = {
    './css/*': './dist/css/*',
    './package.json': './package.json',
  },
) => {
  const dir = join(root, name)
  write(join(dir, 'package.json'), { name: 'caller' })
  const styles = join(dir, 'node_modules/@pathableai/styles')
  write(join(styles, 'package.json'), {
    name: '@pathableai/styles',
    exports: exportsMap,
  })
  if (manifest !== undefined) {
    write(join(styles, 'dist/css/manifest.json'), manifest)
  }
  return dir
}

const module = {
  name: 'base',
  file: 'base.css',
  classes: ['pathable-a'],
  requires: [],
}

describe('component docs: the CSS manifest', () => {
  it('accepts the shape the styles build writes and keeps extra keys', () => {
    const manifest = {
      modules: [{ ...module, extra: 'kept' }],
      generator: 'kept too',
    }
    assert.deepStrictEqual(
      readStylesManifest(caller('built', manifest)),
      manifest,
    )
  })

  it('rejects a manifest of another shape', () => {
    const shapes = [
      [],
      {},
      { modules: {} },
      { modules: [{ ...module, classes: 'pathable-a' }] },
      { modules: [{ name: 'base', classes: [], requires: [] }] },
    ]
    shapes.forEach((shape, index) => {
      const dir = caller(`shape-${index}`, shape)
      assert.throws(
        () => readStylesManifest(dir),
        `${SPECIFIER}: not a CSS module manifest`,
      )
    })
  })

  it('names the build command for an unbuilt styles package', () => {
    // The export resolves to a file that is not there, or does not resolve.
    const missingFile = caller('unbuilt')
    assert.throws(() => readStylesManifest(missingFile), HINT)
    const noExport = caller('unexported', undefined, {
      './package.json': './package.json',
      './css/other.json': './dist/css/other.json',
    })
    assert.throws(
      () => readStylesManifest(noExport),
      `${SPECIFIER}: Package subpath './css/manifest.json' is not defined`,
    )
  })

  it('names the specifier it cannot resolve', () => {
    const dir = caller('unknown', { modules: [] })
    assert.throws(
      () => readStylesManifest(dir, '@synthetic/absent/manifest.json'),
      "@synthetic/absent/manifest.json: Cannot find module '@synthetic/absent/manifest.json'",
    )
  })
})

describe("component docs: the caller's package.json", () => {
  const rejected = async (
    target: 'styles' | 'react',
    name: string,
    fields: Record<string, unknown>,
  ) => {
    const packageDir = join(root, name)
    write(join(packageDir, 'package.json'), { name, ...fields })
    const error = await gatherTarget(target, {
      pages: [],
      coverage: new Map(),
      packageDir,
    }).then(
      () => undefined,
      (cause: unknown) => cause,
    )
    assert.instanceOf(error, Error)
    assert.strictEqual(
      error.message,
      `${join(packageDir, 'package.json')}: version or peerDependencies has the wrong shape`,
    )
  }

  it('rejects a version that is not a string, naming the file', async () => {
    await rejected('styles', 'bad-version', { version: 3 })
  })

  it('rejects peerDependencies of the wrong type, naming the file', async () => {
    await rejected('react', 'bad-peers', { peerDependencies: ['react'] })
    await rejected('react', 'bad-range', { peerDependencies: { react: 19 } })
  })
})
