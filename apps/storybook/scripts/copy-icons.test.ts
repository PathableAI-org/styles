import { assert, describe, it } from '@effect/vitest'
import { Effect, FileSystem, PlatformError } from 'effect'
import { TestConsole } from 'effect/testing'
import { join } from 'node:path'

import { copyIcons } from './copy-icons.ts'

/** A file system that records what the copy does to it. */
const fileSystem = ({
  exists = true,
  files = [] as ReadonlyArray<string>,
  failing = false,
} = {}) => {
  const made: Array<readonly [string, unknown]> = []
  const copied: Array<readonly [string, string]> = []
  const layer = FileSystem.layerNoop({
    exists: () => Effect.succeed(exists),
    makeDirectory: (path, options) =>
      Effect.sync(() => void made.push([path, options])),
    readDirectory: () => Effect.succeed([...files]),
    copyFile: (from, to) =>
      failing
        ? Effect.fail(
            PlatformError.systemError({
              _tag: 'PermissionDenied',
              module: 'FileSystem',
              method: 'copyFile',
              pathOrDescriptor: from,
            }),
          )
        : Effect.sync(() => void copied.push([from, to])),
  })
  return { layer, made, copied }
}

describe('copy-icons', () => {
  it.effect('copies only .svg files into the created destination', () => {
    const fs = fileSystem({ files: ['a.svg', 'b.png', 'c.svg', 'svg'] })
    return Effect.gen(function* () {
      yield* copyIcons('from', 'to')
      assert.deepStrictEqual(fs.made, [['to', { recursive: true }]])
      assert.deepStrictEqual(fs.copied, [
        [join('from', 'a.svg'), join('to', 'a.svg')],
        [join('from', 'c.svg'), join('to', 'c.svg')],
      ])
      assert.deepStrictEqual(yield* TestConsole.logLines, [
        '[copy-icons] Copied 2 icon file(s) to to',
      ])
    }).pipe(Effect.provide(fs.layer))
  })

  it.effect('warns about a missing source and copies nothing', () => {
    const fs = fileSystem({ exists: false, files: ['a.svg'] })
    return Effect.gen(function* () {
      yield* copyIcons('from', 'to')
      assert.deepStrictEqual(fs.made, [])
      assert.deepStrictEqual(fs.copied, [])
      assert.deepStrictEqual(yield* TestConsole.warnLines, [
        '[copy-icons] WARNING: source directory not found: from',
        '[copy-icons] Make sure @pathableai/styles has been built first.',
      ])
      assert.deepStrictEqual(yield* TestConsole.logLines, [])
    }).pipe(Effect.provide(fs.layer))
  })

  it.effect('fails with the tagged error when a copy fails', () => {
    const fs = fileSystem({ files: ['a.svg'], failing: true })
    return Effect.gen(function* () {
      const error = yield* copyIcons('from', 'to').pipe(Effect.flip)
      assert.strictEqual(error._tag, 'IconCopyFailed')
      assert.match(error.message, /^\[copy-icons\] cannot copy the icons: /u)
      assert.deepStrictEqual(yield* TestConsole.logLines, [])
    }).pipe(Effect.provide(fs.layer))
  })
})
