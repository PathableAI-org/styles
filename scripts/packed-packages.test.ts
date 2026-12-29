/**
 * The functions the bundler smoke app and the agent guidance check call: their
 * names, resolved values and rejections.
 */
import { gzipSync } from 'node:zlib'

import { NodeServices } from '@effect/platform-node'
import { assert, layer } from '@effect/vitest'
import { Data, Effect, FileSystem } from 'effect'

import { extractTarball, packPackage } from './packed-packages.ts'

/** A gzipped ustar archive holding one file, without a checksum. */
const tarball = (name: string, content: string) => {
  const header = Buffer.alloc(512)
  header.write(name, 0)
  header.write(content.length.toString(8).padStart(11, '0'), 124)
  header.write('0', 156)
  const body = Buffer.alloc(512)
  body.write(content)
  return gzipSync(Buffer.concat([header, body, Buffer.alloc(1024)]))
}

/** What `extractTarball` rejected with, unchanged. */
class Rejected extends Data.TaggedError('Rejected')<{
  readonly reason: unknown
}> {}

const archive = (name: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const directory = yield* fs.makeTempDirectoryScoped()
    const path = `${directory}/in.tgz`
    yield* fs.writeFile(path, tarball(name, 'synthetic\n'))
    return { directory, path }
  })

layer(NodeServices.layer)('the packed-packages adapter', (it) => {
  it.effect('packs the named package from cwd into the destination', () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const directory = yield* fs.makeTempDirectoryScoped()
      yield* fs.makeDirectory(`${directory}/checkout`)
      yield* fs.makeDirectory(`${directory}/out`)
      yield* fs.writeFileString(
        `${directory}/checkout/package.json`,
        JSON.stringify({ name: '@fixture/packed', version: '1.2.3' }),
      )
      const packed = yield* Effect.promise(() =>
        packPackage(
          '@fixture/packed',
          `${directory}/out`,
          `${directory}/checkout`,
        ),
      )
      assert.strictEqual(packed, `${directory}/out/fixture-packed-1.2.3.tgz`)
      assert.isTrue(yield* fs.exists(packed))
    }),
  )

  it.effect('resolves to the package folder of the extracted tarball', () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const { directory, path } = yield* archive('package/note.txt')
      const root = yield* Effect.promise(() =>
        extractTarball(path, `${directory}/out`),
      )
      assert.strictEqual(root, `${directory}/out/package`)
      assert.strictEqual(
        yield* fs.readFileString(`${root}/note.txt`),
        'synthetic\n',
      )
    }),
  )

  it.effect('rejects an unsafe archive path with an Error naming it', () =>
    Effect.gen(function* () {
      const { directory, path } = yield* archive('../owned')
      const { reason: error } = yield* Effect.flip(
        Effect.tryPromise({
          try: () => extractTarball(path, `${directory}/out`),
          catch: (reason) => new Rejected({ reason }),
        }),
      )
      assert.instanceOf(error, Error)
      assert.strictEqual(
        error.message,
        'Unsafe path in package archive: ../owned',
      )
    }),
  )
})
