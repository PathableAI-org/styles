import { gzipSync } from 'node:zlib'

import { NodeServices } from '@effect/platform-node'
import { assert, describe, it } from '@effect/vitest'
import { Effect, FileSystem, Layer, Ref, Schema } from 'effect'
import type { ChildProcess } from 'effect/process'

import {
  PackedPackage,
  PackedPackageFiles,
  type PackedPackageTestOptions,
} from './packed-package.ts'
import { testSpawner } from './process.ts'

interface Entry {
  readonly name: string
  readonly prefix?: string
  readonly type?: string
  readonly content?: string
}

/** A gzipped ustar archive holding `entries`, without checksums. */
const tarball = (entries: ReadonlyArray<Entry>) => {
  const blocks = entries.flatMap(
    ({ name, prefix = '', type = '0', content = '' }) => {
      const header = Buffer.alloc(512)
      header.write(name, 0)
      header.write(content.length.toString(8).padStart(11, '0'), 124)
      header.write(type, 156)
      header.write(prefix, 345)
      const body = Buffer.alloc(Math.ceil(content.length / 512) * 512)
      body.write(content)
      return [header, body]
    },
  )
  return gzipSync(Buffer.concat([...blocks, Buffer.alloc(1024)]))
}

const packArguments = '--filter @scope/name pack --pack-destination /out'
const packed = { [packArguments]: '' }

const pack = PackedPackage.use((service) =>
  service.pack('/checkout', '@scope/name', '/out'),
)
const extract = PackedPackage.use((service) =>
  service.extract('/in.tgz', '/dest'),
)
const Manifest = Schema.Struct({ name: Schema.String })
const readManifest = PackedPackage.use((service) =>
  service.readManifest('/dest/package', Manifest),
)

const withTest = (options: PackedPackageTestOptions) =>
  Effect.provide(PackedPackage.layerTest(options))

const written = Effect.gen(function* () {
  const { files } = yield* PackedPackageFiles
  return Object.fromEntries(
    [...(yield* files)]
      .filter(([path]) => path.startsWith('/dest/'))
      .map(([path, content]) => [path, new TextDecoder().decode(content)]),
  )
})

describe('PackedPackage.pack', () => {
  it.effect('returns the one tarball of the package', () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* pack, '/out/scope-name-1.0.0.tgz')
    }).pipe(
      withTest({
        pnpm: packed,
        files: {
          '/out/scope-name-1.0.0.tgz': '',
          '/out/scope-other-1.0.0.tgz': '',
          '/out/scope-name-notes.txt': '',
        },
      }),
    ),
  )

  it.effect.each([
    { matches: [] },
    { matches: ['scope-name-1.0.0.tgz', 'scope-name-2.0.0.tgz'] },
  ])('fails when the tarballs found are $matches', ({ matches }) =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(pack)
      assert.strictEqual(error._tag, 'PackTarballCount')
      assert.strictEqual(
        error.message,
        `Expected one @scope/name tarball, found: ${matches.join(', ')}`,
      )
    }).pipe(
      withTest({
        pnpm: packed,
        files: Object.fromEntries(matches.map((name) => [`/out/${name}`, ''])),
      }),
    ),
  )

  it.effect('fails with the exit code and output of a failed pnpm', () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(pack)
      assert.strictEqual(error._tag, 'PackCommandError')
      if (error._tag === 'PackCommandError') {
        assert.strictEqual(error.exitCode, 1)
        assert.strictEqual(error.stderr, 'no such project\n')
      }
    }).pipe(
      withTest({
        pnpm: {
          [packArguments]: { exitCode: 1, stderr: 'no such project\n' },
        },
      }),
    ),
  )

  it.effect('fails with a tagged error when pnpm cannot be run', () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(pack)
      assert.strictEqual(error._tag, 'PackProcessError')
    }).pipe(withTest({})),
  )

  it.effect('runs pnpm pack for the package in the given directory', () =>
    Effect.gen(function* () {
      const seen = yield* Ref.make<ReadonlyArray<ChildProcess.StandardCommand>>(
        [],
      )
      const spawner = testSpawner('pnpm', packed, (command) =>
        Ref.update(seen, (all) => [...all, command]),
      )
      const fs = FileSystem.layerNoop({
        readDirectory: () => Effect.succeed(['scope-name-1.0.0.tgz']),
      })
      yield* pack.pipe(
        Effect.provide(
          PackedPackage.layerNoDeps.pipe(Layer.provide([spawner, fs])),
        ),
      )
      assert.deepStrictEqual(
        (yield* Ref.get(seen)).map((command) => [
          command.command,
          command.args,
          command.options.cwd,
        ]),
        [['pnpm', packArguments.split(' '), '/checkout']],
      )
    }),
  )
})

describe('PackedPackage.extract', () => {
  it.effect('writes folders and files and skips other entries', () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* extract, '/dest/package')
      assert.deepStrictEqual(yield* written, {
        '/dest/package/package.json': '{}',
        '/dest/package/deep/er/file.txt': 'x'.repeat(600),
        '/dest/package/after.txt': 'after',
      })
      const { directories } = yield* PackedPackageFiles
      assert.include(yield* directories, '/dest/package/empty')
      assert.include(yield* directories, '/dest/package/deep/er')
    }).pipe(
      withTest({
        files: {
          '/in.tgz': tarball([
            { name: 'package/empty', type: '5' },
            { name: 'package/package.json', content: '{}' },
            {
              name: 'file.txt',
              prefix: 'package/deep/er',
              content: 'x'.repeat(600),
            },
            { name: 'package/link', type: '2' },
            { name: 'package/after.txt', content: 'after' },
          ]),
        },
      }),
    ),
  )

  it.effect.each([
    { entry: { name: '/etc/owned' }, path: '/etc/owned' },
    { entry: { name: 'package/../../owned' }, path: 'package/../../owned' },
    { entry: { name: 'owned', prefix: '..' }, path: '../owned' },
    { entry: { name: '../dir', type: '5' }, path: '../dir' },
  ])('refuses $path before writing it', ({ entry, path }) =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(extract)
      assert.strictEqual(error._tag, 'UnsafeArchivePath')
      if (error._tag === 'UnsafeArchivePath') {
        assert.strictEqual(error.path, path)
        assert.strictEqual(
          error.message,
          `Unsafe path in package archive: ${path}`,
        )
      }
      const { files, directories } = yield* PackedPackageFiles
      assert.deepStrictEqual(
        [...(yield* files).keys()],
        ['/in.tgz', '/dest/package/before.txt'],
      )
      assert.deepStrictEqual(yield* directories, ['/dest', '/dest/package'])
    }).pipe(
      withTest({
        files: {
          '/in.tgz': tarball([
            { name: 'package/before.txt', content: 'before' },
            { ...entry, content: 'owned' },
            { name: 'package/after.txt', content: 'after' },
          ]),
        },
      }),
    ),
  )

  it.effect('fails with a tagged error on a file that is not gzipped', () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(extract)
      assert.strictEqual(error._tag, 'ExtractError')
    }).pipe(withTest({ files: { '/in.tgz': 'not gzip' } })),
  )

  it.effect('unpacks onto disk with the live layer', () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const directory = yield* fs.makeTempDirectoryScoped()
      yield* fs.writeFile(
        `${directory}/in.tgz`,
        tarball([{ name: 'package/package.json', content: '{"name":"a"}' }]),
      )
      const service = yield* PackedPackage
      const root = yield* service.extract(
        `${directory}/in.tgz`,
        `${directory}/out`,
      )
      assert.deepStrictEqual(yield* service.readManifest(root, Manifest), {
        name: 'a',
      })
    }).pipe(Effect.provide([PackedPackage.layer, NodeServices.layer])),
  )
})

describe('PackedPackage.readManifest', () => {
  const manifest = (text: string) =>
    withTest({ files: { '/dest/package/package.json': text } })

  it.effect('decodes package.json with the given schema', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* readManifest, { name: 'a' })
    }).pipe(manifest('{"name":"a","version":"1.0.0"}')),
  )

  it.effect.each([
    { text: '{', tag: 'ManifestInvalidJson' },
    { text: '{"name":1}', tag: 'ManifestDecodeError' },
  ])('fails with $tag on $text', ({ text, tag }) =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(readManifest)
      assert.strictEqual(error._tag, tag)
    }).pipe(manifest(text)),
  )

  // EF BB BF is the UTF-8 byte order mark, which JSON does not allow.
  const marked = Uint8Array.from([
    0xef,
    0xbb,
    0xbf,
    ...new TextEncoder().encode('{"name":"a"}'),
  ])

  it.effect('fails on a package.json that starts with a byte order mark', () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(readManifest)
      assert.strictEqual(error._tag, 'ManifestInvalidJson')
    }).pipe(withTest({ files: { '/dest/package/package.json': marked } })),
  )

  it.effect('fails on a byte order mark in a package.json on disk', () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const directory = yield* fs.makeTempDirectoryScoped()
      yield* fs.writeFile(`${directory}/package.json`, marked)
      const service = yield* PackedPackage
      const error = yield* Effect.flip(
        service.readManifest(directory, Manifest),
      )
      assert.strictEqual(error._tag, 'ManifestInvalidJson')
    }).pipe(Effect.provide([PackedPackage.layer, NodeServices.layer])),
  )

  it.effect('fails with a tagged error without a package.json', () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(readManifest)
      assert.strictEqual(error._tag, 'ManifestReadError')
    }).pipe(withTest({})),
  )
})
