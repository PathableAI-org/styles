/** A file system in memory, for the tests of the programs. */

import { Effect, FileSystem, PlatformError } from 'effect'

const failure = (
  tag: 'NotFound' | 'PermissionDenied',
  method: string,
  path: string,
) =>
  Effect.fail(
    PlatformError.systemError({
      _tag: tag,
      module: 'FileSystem',
      method,
      pathOrDescriptor: path,
    }),
  )

/**
 * Holds `files` (absolute path to text) and the folders above them. Reading a
 * path in `unreadable` fails.
 *
 * @internal
 */
export const memoryFiles = (
  files: Readonly<Record<string, string>>,
  unreadable: ReadonlyArray<string> = [],
) => {
  const entriesOf = (folder: string) => {
    const entries = new Map<string, FileSystem.File.Type>()
    for (const file of Object.keys(files)) {
      if (!file.startsWith(`${folder}/`)) continue
      const [name = '', ...rest] = file.slice(folder.length + 1).split('/')
      entries.set(name, rest.length > 0 ? 'Directory' : 'File')
    }
    return [...entries].sort(([a], [b]) => (a < b ? -1 : 1))
  }
  return FileSystem.layerNoop({
    readDirectory: (path) => {
      const entries = entriesOf(path)
      return entries.length === 0
        ? failure('NotFound', 'readDirectory', path)
        : Effect.succeed(entries.map(([name]) => name))
    },
    readDirectoryEntries: (path) => {
      const entries = entriesOf(path)
      return entries.length === 0
        ? failure('NotFound', 'readDirectoryEntries', path)
        : Effect.succeed(entries.map(([name, type]) => ({ name, type })))
    },
    stat: (path) => {
      const isFile = Object.hasOwn(files, path)
      return isFile || entriesOf(path).length > 0
        ? Effect.succeed({
            type: isFile ? 'File' : 'Directory',
          } as FileSystem.File.Info)
        : failure('NotFound', 'stat', path)
    },
    readFile: (path) => {
      if (unreadable.includes(path)) {
        return failure('PermissionDenied', 'readFile', path)
      }
      const text = files[path]
      return text === undefined
        ? failure('NotFound', 'readFile', path)
        : Effect.succeed(new TextEncoder().encode(text))
    },
  })
}
