import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { NodeServices } from '@effect/platform-node'
import { assert, describe, it, layer as liveLayer } from '@effect/vitest'
import type { Page } from '@pathableai/component-pages'
import {
  Cause,
  Effect,
  Exit,
  FileSystem,
  Layer,
  PlatformError,
  Ref,
  Runtime,
} from 'effect'
import { TestConsole } from 'effect/testing'

import {
  collectInventory,
  ComponentPages,
  layer as services,
  main,
  type Mode,
  run,
  TypeScriptSyntax,
} from '../react-inventory.ts'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

const write = Effect.fnUntraced(function* (
  root: string,
  file: string,
  content: string,
) {
  const fs = yield* FileSystem.FileSystem
  yield* fs.makeDirectory(dirname(join(root, file)), { recursive: true })
  yield* fs.writeFileString(join(root, file), content)
})

const append = Effect.fnUntraced(function* (
  root: string,
  file: string,
  content: string,
) {
  const fs = yield* FileSystem.FileSystem
  const before = yield* fs.readFileString(join(root, file))
  yield* write(root, file, `${before}${content}`)
})

const page = (slug: string, name: string) =>
  `---\nname: ${slug}\nslug: ${slug}\nreact:\n  export: ${name}\n---\n\nBody\n`

const makeRoot = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const root = yield* fs.makeTempDirectoryScoped({ prefix: 'react-inventory-' })
  const src = 'packages/react/src'
  yield* write(
    root,
    `${src}/index.ts`,
    "export { Widget } from './extras/index.js'\nexport { TextInput } from './components/TextInput/index.js'\nexport type { Foo } from './components/Foo/index.js'\n",
  )
  yield* write(root, `${src}/extras/index.ts`, 'export const Widget = 1\n')
  yield* write(
    root,
    `${src}/components/TextInput/index.ts`,
    "export { TextInput } from './TextInput.js'\n",
  )
  yield* write(
    root,
    `${src}/components/TextInput/TextInput.tsx`,
    "import '@pathableai/styles/css/input.css'\nimport { FormFieldLabel } from '../../internal/form-field/label.js'\nimport { helper } from '../../internal/form-field/helper.js'\nexport const TextInput = () => FormFieldLabel() + helper\n",
  )
  yield* write(
    root,
    `${src}/internal/form-field/label.tsx`,
    "import '@pathableai/styles/css/label.css'\nexport const FormFieldLabel = () => ''\n",
  )
  yield* write(
    root,
    `${src}/internal/form-field/helper.ts`,
    'export const helper = 1\n',
  )
  yield* write(
    root,
    'components/pages/text-input.md',
    page('text-input', 'TextInput'),
  )
  yield* write(
    root,
    'packages/react/README.md',
    '# React\n\n<!-- react-inventory:start -->\n<!-- react-inventory:end -->\n',
  )
  return root
})

/** What a run says, as whether it passed and the lines it reports. */
const outcome = (root: string, mode: Mode = 'write') =>
  run(root, mode).pipe(
    Effect.match({
      onSuccess: (line) => ({ ok: true, messages: [line] }),
      onFailure: (error) => ({
        ok: false,
        messages: error.message.split('\n'),
      }),
    }),
  )

// The program's own services, on real folders.
liveLayer(services)('react inventory', (it) => {
  it.effect('lists public components and the internal parts they reach', () =>
    Effect.gen(function* () {
      const { rows, errors } = yield* collectInventory(yield* makeRoot)
      assert.deepStrictEqual(errors, [])
      assert.deepStrictEqual(rows, [
        {
          name: 'TextInput',
          visibility: 'public',
          realises:
            'page `components/pages/text-input.md`, fixtures `fixtures/text-input/`',
          css: ['css/input.css'],
        },
        {
          name: 'Widget',
          visibility: 'public',
          realises: 'no component page',
          css: [],
        },
        {
          name: 'FormFieldLabel',
          visibility: 'internal',
          realises: 'used by `TextInput`',
          css: ['css/label.css'],
        },
      ])
    }),
  )

  it.effect('lists an unreached internal part of a .tsx module', () =>
    Effect.gen(function* () {
      const root = yield* makeRoot
      yield* write(
        root,
        'packages/react/src/internal/form-field/fieldset.tsx',
        "import '@pathableai/styles/css/fieldset.css'\nexport const FormFieldFieldset = () => ''\n",
      )
      yield* write(
        root,
        'packages/react/src/internal/legacy/DatePickerCalendar.ts',
        'export const DatePickerCalendar = () => 1\n',
      )
      yield* write(
        root,
        'packages/react/src/internal/form-field/legend.tsx',
        "export const FormFieldLegend = () => ''\n",
      )
      const { rows } = yield* collectInventory(root)
      assert.deepStrictEqual(
        rows.filter((row) => row.realises.startsWith('not yet')),
        [
          {
            name: 'FormFieldFieldset',
            visibility: 'internal',
            realises: 'not yet used by a public component',
            css: ['css/fieldset.css'],
          },
          {
            name: 'FormFieldLegend',
            visibility: 'internal',
            realises: 'not yet used by a public component',
            css: [],
          },
        ],
      )
      assert.strictEqual(
        rows.some((row) => row.name === 'DatePickerCalendar'),
        false,
      )
    }),
  )

  it.effect('fails the check until regenerated, then passes', () =>
    Effect.gen(function* () {
      const root = yield* makeRoot
      assert.strictEqual((yield* outcome(root, 'check')).ok, false)
      assert.strictEqual((yield* outcome(root)).ok, true)
      assert.strictEqual((yield* outcome(root, 'check')).ok, true)
    }),
  )

  it.effect('fails the check when an exported component is added', () =>
    Effect.gen(function* () {
      const root = yield* makeRoot
      yield* outcome(root)
      yield* append(
        root,
        'packages/react/src/index.ts',
        "export { Select } from './components/Select/index.js'\n",
      )
      yield* write(
        root,
        'packages/react/src/components/Select/index.ts',
        'export const Select = 1\n',
      )
      yield* write(root, 'components/pages/select.md', page('select', 'Select'))
      const result = yield* outcome(root, 'check')
      assert.strictEqual(result.ok, false)
      assert.match(result.messages[0] ?? '', /stale/u)
    }),
  )

  it.effect('fails the check when a CSS import changes', () =>
    Effect.gen(function* () {
      const root = yield* makeRoot
      yield* outcome(root)
      yield* write(
        root,
        'packages/react/src/internal/form-field/label.tsx',
        "import '@pathableai/styles/css/other.css'\nexport const FormFieldLabel = () => ''\n",
      )
      assert.strictEqual((yield* outcome(root, 'check')).ok, false)
    }),
  )

  it.effect(
    'lists a public export defined outside src/components as having no page',
    () =>
      Effect.gen(function* () {
        const { rows } = yield* collectInventory(yield* makeRoot)
        assert.deepStrictEqual(
          rows.filter((row) => row.realises === 'no component page'),
          [
            {
              name: 'Widget',
              visibility: 'public',
              realises: 'no component page',
              css: [],
            },
          ],
        )
      }),
  )

  it.effect('errors on a public component with no page', () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const root = yield* makeRoot
      yield* fs.remove(join(root, 'components/pages/text-input.md'))
      const { errors } = yield* collectInventory(root)
      assert.match(errors[0] ?? '', /TextInput has no component page/u)
    }),
  )

  it.effect('does not error on a page export that is not public', () =>
    Effect.gen(function* () {
      const root = yield* makeRoot
      yield* write(root, 'components/pages/ghost.md', page('ghost', 'Ghost'))
      assert.deepStrictEqual((yield* collectInventory(root)).errors, [])
    }),
  )

  it.effect('lists an additional export of a page as realising that page', () =>
    Effect.gen(function* () {
      const root = yield* makeRoot
      yield* append(
        root,
        'packages/react/src/index.ts',
        "export { TextInputGroup } from './components/TextInput/index.js'\n",
      )
      yield* write(
        root,
        'packages/react/src/components/TextInput/index.ts',
        "export { TextInput } from './TextInput.js'\nexport { TextInputGroup } from './TextInputGroup.js'\n",
      )
      yield* write(
        root,
        'packages/react/src/components/TextInput/TextInputGroup.tsx',
        "import '@pathableai/styles/css/input-group.css'\nexport const TextInputGroup = () => 1\n",
      )
      yield* write(
        root,
        'components/pages/text-input.md',
        '---\nname: text-input\nslug: text-input\nreact:\n  export: TextInput\n  additional-exports:\n    - export: TextInputGroup\n      props: []\n---\n\nBody\n',
      )
      const { rows, errors } = yield* collectInventory(root)
      assert.deepStrictEqual(errors, [])
      assert.deepStrictEqual(
        rows.find((row) => row.name === 'TextInputGroup'),
        {
          name: 'TextInputGroup',
          visibility: 'public',
          realises:
            'page `components/pages/text-input.md`, fixtures `fixtures/text-input/`',
          css: ['css/input-group.css'],
        },
      )
    }),
  )

  it.effect('lists every page that declares an export, slugs sorted', () =>
    Effect.gen(function* () {
      const root = yield* makeRoot
      yield* write(
        root,
        'components/pages/affix.md',
        page('affix', 'TextInput'),
      )
      const { rows, errors } = yield* collectInventory(root)
      assert.deepStrictEqual(errors, [])
      assert.strictEqual(
        rows.find((row) => row.name === 'TextInput')?.realises,
        'page `components/pages/affix.md`, fixtures `fixtures/affix/`; page `components/pages/text-input.md`, fixtures `fixtures/text-input/`',
      )
    }),
  )

  it.effect('fails when Prettier cannot format the README', () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const root = yield* makeRoot
      const readme = join(root, 'packages/react/README.md')
      const before = yield* fs.readFileString(readme)
      yield* write(root, '.prettierrc', '{')
      const error = yield* main([], root).pipe(Effect.flip)
      assert.strictEqual(error._tag, 'ReadmeFormatFailed')
      assert.strictEqual(Runtime.getErrorExitCode(error), 1)
      assert.deepStrictEqual(yield* TestConsole.logLines, [])
      const stderr = yield* TestConsole.errorLines
      assert.lengthOf(stderr, 1)
      assert.match(
        String(stderr[0]),
        /^cannot format packages\/react\/README\.md: /u,
      )
      assert.strictEqual(yield* fs.readFileString(readme), before)
    }),
  )

  // It reads every component page and React module, so it may take longer than
  // the default limit when other checks run beside it.
  it.effect(
    'keeps the real README inventory current',
    () =>
      Effect.gen(function* () {
        const result = yield* outcome(repoRoot, 'check')
        assert.strictEqual(result.ok, true, result.messages.join('\n'))
        assert.deepStrictEqual(result.messages, [
          'The React component inventory is current.',
        ])
      }),
    60_000,
  )
})

// A repository held in memory, at a root that is not on disk.
const root = '/in-memory-repository'
const readmeFile = join(root, 'packages/react/README.md')
const indexFile = join(root, 'packages/react/src/index.ts')
const componentFile = join(root, 'packages/react/src/components/Box.ts')

const unwritten =
  '# React\n\n<!-- react-inventory:start -->\n<!-- react-inventory:end -->\n'

const sources = {
  [indexFile]: "export { Box } from './components/Box.js'\n",
  [componentFile]: 'export const Box = 1\n',
}

const boxPage: Page = {
  file: 'box.md',
  slug: 'box',
  markdown: '',
  data: { react: { export: 'Box' } },
  body: '',
}

/** The program's services over the in-memory repository, README in `readme`. */
const inMemory = (
  readme: Ref.Ref<string>,
  {
    modules = sources,
    pages = [boxPage],
    syntax = TypeScriptSyntax.layerTest(modules),
    componentPages = ComponentPages.layerTest(pages),
    fileSystem = {},
  }: {
    readonly modules?: Readonly<Record<string, string>>
    readonly pages?: ReadonlyArray<Page>
    readonly syntax?: Layer.Layer<
      TypeScriptSyntax,
      never,
      FileSystem.FileSystem
    >
    readonly componentPages?: Layer.Layer<ComponentPages>
    readonly fileSystem?: Partial<FileSystem.FileSystem>
  } = {},
) =>
  Layer.mergeAll(syntax, componentPages).pipe(
    Layer.provideMerge(
      Layer.mergeAll(
        NodeServices.layer,
        FileSystem.layerNoop({
          exists: (path) => Effect.succeed(path in modules),
          readFile: (path) =>
            path === readmeFile
              ? Ref.get(readme).pipe(
                  Effect.map((text) => new TextEncoder().encode(text)),
                )
              : Effect.fail(
                  PlatformError.systemError({
                    _tag: 'NotFound',
                    module: 'FileSystem',
                    method: 'readFile',
                    pathOrDescriptor: path,
                  }),
                ),
          writeFileString: (path, text) =>
            path === readmeFile
              ? Ref.set(readme, text)
              : Effect.die(`unexpected write to ${path}`),
          ...fileSystem,
        }),
      ),
    ),
  )

/** The README after a write run over the in-memory repository. */
const written = Effect.gen(function* () {
  const readme = yield* Ref.make(unwritten)
  yield* run(root, 'write').pipe(Effect.provide(inMemory(readme)))
  return yield* Ref.get(readme)
})

/** Runs the program and gives its exit and what it printed to each stream. */
const runMain = Effect.fnUntraced(function* (
  argv: ReadonlyArray<string>,
  readme: Ref.Ref<string>,
  repository?: Parameters<typeof inMemory>[1],
) {
  const exit = yield* main(argv, root).pipe(
    Effect.provide(inMemory(readme, repository)),
    Effect.exit,
  )
  return {
    exit,
    stdout: yield* TestConsole.logLines,
    stderr: yield* TestConsole.errorLines,
  }
})

/** `runMain`, with the exit as the code the process would end with. */
const observe = Effect.fnUntraced(function* (
  argv: ReadonlyArray<string>,
  readme: Ref.Ref<string>,
  repository?: Parameters<typeof inMemory>[1],
) {
  const { exit, stdout, stderr } = yield* runMain(argv, readme, repository)
  return {
    code: Exit.match(exit, {
      onSuccess: () => 0,
      onFailure: (cause) => Runtime.getErrorExitCode(Cause.squash(cause)) ?? 1,
    }),
    stdout,
    stderr,
  }
})

/** `runMain` on a run that must fail, with its failure's tag and exit code. */
const failureOf = Effect.fnUntraced(function* (
  argv: ReadonlyArray<string>,
  readme: Ref.Ref<string>,
  repository?: Parameters<typeof inMemory>[1],
) {
  const { exit, stdout, stderr } = yield* runMain(argv, readme, repository)
  const error = yield* Effect.flip(exit)
  return {
    tag: error._tag,
    code: Runtime.getErrorExitCode(error),
    stdout,
    stderr,
  }
})

const denied = (method: string) =>
  PlatformError.systemError({
    _tag: 'PermissionDenied',
    module: 'FileSystem',
    method,
    pathOrDescriptor: readmeFile,
  })

const writtenLine = 'packages/react/README.md: inventory written.'
const currentLine = 'The React component inventory is current.'
const staleLine =
  'packages/react/README.md: the React component inventory is stale; run pnpm inventory:react'

describe('react inventory arguments', () => {
  it.effect('writes with no arguments', () =>
    Effect.gen(function* () {
      const readme = yield* Ref.make(unwritten)
      const { code, stdout, stderr } = yield* observe([], readme)
      assert.strictEqual(code, 0)
      assert.deepStrictEqual(stdout, [writtenLine])
      assert.deepStrictEqual(stderr, [])
      assert.include(yield* Ref.get(readme), '`Box`')
    }),
  )

  it.effect('checks with --check, and leaves a stale README untouched', () =>
    Effect.gen(function* () {
      const readme = yield* Ref.make(unwritten)
      const { code, stderr } = yield* observe(['--check'], readme)
      assert.strictEqual(code, 1)
      assert.deepStrictEqual(stderr, [staleLine])
      assert.strictEqual(yield* Ref.get(readme), unwritten)
    }),
  )
})

describe('react inventory outcomes', () => {
  it.effect('exits 0 and says on standard output that it is current', () =>
    Effect.gen(function* () {
      const readme = yield* Ref.make(yield* written)
      assert.deepStrictEqual(yield* observe(['--check'], readme), {
        code: 0,
        stdout: [currentLine],
        stderr: [],
      })
    }),
  )

  it.effect.each([{ argv: [] }, { argv: ['--check'] }])(
    'exits 1 on a discovery error with the arguments $argv, README untouched',
    ({ argv }) =>
      Effect.gen(function* () {
        const readme = yield* Ref.make(unwritten)
        assert.deepStrictEqual(yield* observe(argv, readme, { pages: [] }), {
          code: 1,
          stdout: [],
          stderr: [
            'Public component Box has no component page declaring the React export Box (react.export or react.additional-exports).',
          ],
        })
        assert.strictEqual(yield* Ref.get(readme), unwritten)
      }),
  )

  it.effect.each([{ argv: [] }, { argv: ['--check'] }])(
    'exits 1 when the markers are missing, with the arguments $argv',
    ({ argv }) =>
      Effect.gen(function* () {
        const readme = yield* Ref.make('# React\n')
        assert.deepStrictEqual(yield* observe(argv, readme), {
          code: 1,
          stdout: [],
          stderr: [
            'packages/react/README.md: the react-inventory markers are missing.',
          ],
        })
        assert.strictEqual(yield* Ref.get(readme), '# React\n')
      }),
  )

  it.effect.each([{ argv: [] }, { argv: ['--check'] }])(
    'exits 1 on an unreadable React entry, with the arguments $argv',
    ({ argv }) =>
      Effect.gen(function* () {
        const readme = yield* Ref.make(unwritten)
        const { code, stdout, stderr } = yield* observe(argv, readme, {
          syntax: TypeScriptSyntax.layerNoDeps,
        })
        assert.strictEqual(code, 1)
        assert.deepStrictEqual(stdout, [])
        assert.lengthOf(stderr, 1)
        assert.include(String(stderr[0]), `cannot read ${indexFile}`)
        assert.strictEqual(yield* Ref.get(readme), unwritten)
      }),
  )

  it.effect('exits 1 when the component pages cannot be read', () =>
    Effect.gen(function* () {
      const readme = yield* Ref.make(unwritten)
      // The folder is said to exist, and there is none on disk to read.
      const componentPages = ComponentPages.layerNoDeps.pipe(
        Layer.provide(
          FileSystem.layerNoop({ exists: () => Effect.succeed(true) }),
        ),
      )
      const { tag, code, stdout, stderr } = yield* failureOf([], readme, {
        componentPages,
      })
      assert.strictEqual(tag, 'PagesUnreadable')
      assert.strictEqual(code, 1)
      assert.deepStrictEqual(stdout, [])
      assert.lengthOf(stderr, 1)
      assert.match(
        String(stderr[0]),
        /^cannot read the component pages of \/in-memory-repository: .*ENOENT/u,
      )
      assert.strictEqual(yield* Ref.get(readme), unwritten)
    }),
  )

  it.effect.each([
    { operation: 'read', method: 'readFile' },
    { operation: 'write', method: 'writeFileString' },
  ] as const)(
    'exits 1 when it cannot $operation the README',
    ({ operation, method }) =>
      Effect.gen(function* () {
        const readme = yield* Ref.make(unwritten)
        const failure = denied(method)
        assert.deepStrictEqual(
          yield* failureOf([], readme, {
            fileSystem: { [method]: () => Effect.fail(failure) },
          }),
          {
            tag: 'ReadmeUnavailable',
            code: 1,
            stdout: [],
            stderr: [
              `cannot ${operation} packages/react/README.md: ${failure.message}`,
            ],
          },
        )
        assert.strictEqual(yield* Ref.get(readme), unwritten)
      }),
  )

  it.effect('exits 1 on a circular re-export', () =>
    Effect.gen(function* () {
      const readme = yield* Ref.make(unwritten)
      assert.deepStrictEqual(
        yield* observe(['--check'], readme, {
          modules: {
            [indexFile]: "export { Box } from './components/Box.js'\n",
            [componentFile]: "export { Box } from '../index.js'\n",
          },
        }),
        {
          code: 1,
          stdout: [],
          stderr: [
            `${indexFile}: the re-exports of Box are circular, so no module defines it.`,
          ],
        },
      )
    }),
  )
})
