import { NodeFileSystem, NodePath } from '@effect/platform-node'
import { assert, layer } from '@effect/vitest'
import { Effect, FileSystem, Layer, Path, Schema } from 'effect'

const workspace = 'packages/tooling'

const Dependencies = Schema.optionalKey(
  Schema.Record(Schema.String, Schema.String),
)
const Manifest = Schema.fromJsonString(
  Schema.Struct({
    dependencies: Dependencies,
    devDependencies: Dependencies,
    peerDependencies: Dependencies,
    optionalDependencies: Dependencies,
  }),
)

// Module specifiers of static imports, re-exports and dynamic imports.
const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(?\s*)(['"])([^'"\n]+)\1/gu

const root = Effect.gen(function* () {
  const path = yield* Path.Path
  return yield* path.fromFileUrl(new URL(`../${workspace}`, import.meta.url))
})

layer(Layer.mergeAll(NodeFileSystem.layer, NodePath.layer))(
  'the tooling workspace boundary',
  (it) => {
    it.effect('declares no dependency on another workspace', () =>
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem
        const path = yield* Path.Path
        const text = yield* fs.readFileString(
          path.join(yield* root, 'package.json'),
        )
        const manifest = yield* Schema.decodeEffect(Manifest)(text)
        const declared = Object.values(manifest).flatMap((group) =>
          Object.entries(group),
        )
        assert.isNotEmpty(declared)
        assert.deepStrictEqual(
          declared.filter(
            ([name, version]) =>
              /^@pathable(?:ai)?\//u.test(name) ||
              version.startsWith('workspace:'),
          ),
          [],
        )
      }),
    )

    it.effect('imports nothing from outside its folder', () =>
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem
        const path = yield* Path.Path
        const directory = yield* root
        const source = path.join(directory, 'src')
        const files = (yield* fs.readDirectory(source, {
          recursive: true,
        })).filter((file) => /\.[cm]?[jt]s$/u.test(file))
        assert.isNotEmpty(files)

        const escapes: Array<string> = []
        for (const file of files) {
          const absolute = path.join(source, file)
          const text = yield* fs.readFileString(absolute)
          for (const match of text.matchAll(SPECIFIER)) {
            const specifier = match[2] ?? ''
            const leaves =
              specifier.startsWith('.') &&
              path
                .relative(
                  directory,
                  path.resolve(path.dirname(absolute), specifier),
                )
                .startsWith('..')
            if (
              leaves ||
              specifier.startsWith('/') ||
              /^@pathable(?:ai)?\//u.test(specifier)
            ) {
              escapes.push(`${file}: ${specifier}`)
            }
          }
        }
        assert.deepStrictEqual(escapes, [])
      }),
    )
  },
)
