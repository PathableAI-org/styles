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
 * A file system that holds `initial` (absolute path to text) and the folders
 * above them, with `files` to inspect what a program wrote, copied or removed.
 * Reading a path in `unreadable`, and changing one in `unwritable`, fails. A
 * folder exists while it holds a file.
 *
 * @internal
 */
export const memoryDisk = (
  initial: Readonly<Record<string, string>>,
  {
    unreadable = [],
    unwritable = [],
  }: {
    readonly unreadable?: ReadonlyArray<string>
    readonly unwritable?: ReadonlyArray<string>
  } = {},
) => {
  const files: Record<string, string> = { ...initial }
  const under = (path: string) =>
    Object.keys(files).filter(
      (file) => file === path || file.startsWith(`${path}/`),
    )
  const change = (method: string, path: string, apply: () => void) =>
    unwritable.includes(path)
      ? failure('PermissionDenied', method, path)
      : Effect.sync(apply)
  const entriesOf = (folder: string) => {
    const entries = new Map<string, FileSystem.File.Type>()
    for (const file of Object.keys(files)) {
      if (!file.startsWith(`${folder}/`)) continue
      const [name = '', ...rest] = file.slice(folder.length + 1).split('/')
      entries.set(name, rest.length > 0 ? 'Directory' : 'File')
    }
    return [...entries].sort(([a], [b]) => (a < b ? -1 : 1))
  }
  const layer = FileSystem.layerNoop({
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
    exists: (path) => Effect.succeed(under(path).length > 0),
    makeDirectory: (path) => change('makeDirectory', path, () => {}),
    writeFileString: (path, text) =>
      change('writeFileString', path, () => {
        files[path] = text
      }),
    copyFile: (from, to) =>
      files[from] === undefined
        ? failure('NotFound', 'copyFile', from)
        : change('copyFile', to, () => {
            files[to] = files[from] ?? ''
          }),
    remove: (path) =>
      change('remove', path, () => {
        for (const file of under(path)) delete files[file]
      }),
  })
  return { files, layer }
}

/** @internal */
export const memoryFiles = (
  files: Readonly<Record<string, string>>,
  unreadable: ReadonlyArray<string> = [],
) => memoryDisk(files, { unreadable }).layer
