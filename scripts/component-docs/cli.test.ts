// The CLI program on test layers: what it writes, prints and fails with. One
// test runs the command as a process.

import { assert, describe, it } from '@effect/vitest'
import {
  ComponentDocsError,
  type Page,
  renderTarget,
} from '@pathableai/component-pages'
import { Effect, FileSystem, Layer, Path, Sink, Stdio, Terminal } from 'effect'
import { ChildProcessSpawner } from 'effect/process'
import { TestConsole } from 'effect/testing'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { main } from './cli.ts'
import { GenerationFailed } from './errors.ts'
import { type FolderWrite, OutputFolder } from './output-folder.ts'
import { TypeScriptProject } from './project.ts'
import { type Gathered, Sources } from './sources-service.ts'
import type { Target } from './write.ts'

/** The services `effect/cli` asks for; the command uses none of them. */
const terminal = Layer.mergeAll(
  Stdio.layerTest({ stdout: () => Sink.drain, stderr: () => Sink.drain }),
  FileSystem.layerNoop({}),
  Path.layer,
  Layer.succeed(
    Terminal.Terminal,
    Terminal.make({
      columns: Effect.succeed(80),
      rows: Effect.succeed(24),
      size: Effect.die('unused'),
      readInput: Effect.die('unused'),
      readLine: Effect.die('unused'),
      display: () => Effect.die('unused'),
    }),
  ),
  Layer.succeed(
    ChildProcessSpawner.ChildProcessSpawner,
    ChildProcessSpawner.make(() => Effect.die('unused')),
  ),
)

const widget = (markdown: string): Page => ({
  slug: 'widget',
  file: 'widget.md',
  markdown,
  body: markdown,
  data: { name: 'Widget', kind: 'settings', summary: 'A widget.' },
})

const inputsOf = (page = widget('# Widget\n')): Gathered['inputs'] => ({
  pages: [page],
  sources: new Map([['widget', { fixtures: new Map() }]]),
  covered: new Set<string>(),
  reactSources: { 'guarantees.md': '', 'styles-page.md': '' },
  storybookBlocks: '../.storybook/component-docs-blocks',
  peerDependencies: {},
  entryPoint: `# {{title}}

<!-- package: styles -->

{{accessibility-report}}

<!-- /package -->

<!-- package: react -->

{{react-versions}}

{{react-component-pages}}

<!-- /package -->
`,
  versions: { styles: '0.0.0' },
})

/** A react project in memory, installed beside the current folder. */
const reactFiles = (() => {
  const dir = join(process.cwd(), 'node_modules/@pathableai/react')
  return {
    [join(dir, 'package.json')]: JSON.stringify({
      name: '@pathableai/react',
      types: './index.d.ts',
    }),
    [join(dir, 'index.d.ts')]:
      'export declare function Widget(props: { label: string }): null\n',
  }
})()

const propsCheck = (prop: string): NonNullable<Gathered['react']> => ({
  pages: [
    {
      ...widget('# Widget\n'),
      data: {
        kind: 'component',
        implementations: {
          react: { behaviour: 'static', visibility: 'public' },
        },
        react: {
          export: 'Widget',
          props: [{ name: prop, description: 'x' }],
        },
      },
    },
  ],
  coverage: new Map([['widget', {}]]),
})

const run = (
  argv: ReadonlyArray<string>,
  {
    gathered = { inputs: inputsOf() },
    sources = Sources.layerTest(gathered),
    writes = [],
    output = OutputFolder.layerTest(writes),
  }: {
    gathered?: Gathered
    sources?: Layer.Layer<Sources>
    writes?: Array<FolderWrite>
    output?: Layer.Layer<OutputFolder>
  } = {},
) =>
  main(argv).pipe(
    Effect.provide(
      Layer.mergeAll(
        terminal,
        sources,
        output,
        TypeScriptProject.layerTest(reactFiles),
      ),
    ),
  )

const logged = Effect.gen(function* () {
  return {
    out: yield* TestConsole.logLines,
    err: yield* TestConsole.errorLines,
  }
})

const PATTERNS: Record<Target, RegExp> = {
  styles: /^(?!index\.md$).*\.md$/u,
  react: /\.md$/u,
  storybook: /\.(?:mdx|stories\.tsx?)$/u,
}

describe('component docs: the program', () => {
  for (const target of ['styles', 'react', 'storybook'] as const) {
    it.effect(`writes the ${target} files to the resolved --out`, () =>
      Effect.gen(function* () {
        const writes: Array<FolderWrite> = []
        yield* run([target, '--out', 'made/here'], { writes })
        const files = renderTarget(target, inputsOf())
        assert.isAbove(files.size, 0)
        assert.deepStrictEqual(writes, [
          { dir: resolve('made/here'), files, pattern: PATTERNS[target] },
        ])
        assert.deepStrictEqual(yield* logged, {
          out: [
            `[component-docs] Wrote ${files.size} file(s) to ${join('made', 'here')}`,
          ],
          err: [],
        })
      }),
    )
  }

  it.effect('passes the react target when its props match', () =>
    Effect.gen(function* () {
      const writes: Array<FolderWrite> = []
      yield* run(['react', '--out', 'x'], {
        gathered: { inputs: inputsOf(), react: propsCheck('label') },
        writes,
      })
      assert.lengthOf(writes, 1)
    }),
  )

  it.effect(
    'checks the react props after writing, and fails on a problem',
    () =>
      Effect.gen(function* () {
        const writes: Array<FolderWrite> = []
        const error = yield* run(['react', '--out', 'x'], {
          gathered: { inputs: inputsOf(), react: propsCheck('ghost') },
          writes,
        }).pipe(Effect.flip)
        assert.strictEqual(error._tag, 'GenerationFailed')
        assert.instanceOf(error, GenerationFailed)
        assert.deepStrictEqual(error.problems, [
          'components/widget.md: declares prop `ghost`, which `Widget` does not export',
          'components/widget.md: `Widget` exports prop `label`, which the page does not declare: add it to react.props, or bind it to a variant value',
        ])
        assert.lengthOf(writes, 1)
        assert.lengthOf((yield* logged).out, 1)
      }),
  )

  it.effect('fails with the problem lines of a gathering failure', () =>
    Effect.gen(function* () {
      const writes: Array<FolderWrite> = []
      const error = yield* run(['styles', '--out', 'x'], {
        sources: Layer.succeed(Sources, {
          gather: () =>
            Effect.fail(
              new GenerationFailed({
                cause: new ComponentDocsError(['one', 'two']),
              }),
            ),
        }),
        writes,
      }).pipe(Effect.flip)
      assert.instanceOf(error, GenerationFailed)
      assert.deepStrictEqual(error.problems, ['one', 'two'])
      assert.lengthOf(writes, 0)
    }),
  )

  it.effect('fails with the problem lines of a rendering failure', () =>
    Effect.gen(function* () {
      const writes: Array<FolderWrite> = []
      const error = yield* run(['styles', '--out', 'x'], {
        gathered: {
          // A utility page, which the styles target renders.
          inputs: inputsOf({
            ...widget('<!-- example: gone -->\n'),
            data: { name: 'Widget', kind: 'utility' },
          }),
        },
        writes,
      }).pipe(Effect.flip)
      assert.instanceOf(error, GenerationFailed)
      assert.isAbove(error.problems.length, 0)
      assert.match(error.problems.join('\n'), /names no fixture/u)
      assert.lengthOf(writes, 0)
      assert.deepStrictEqual((yield* logged).out, [])
    }),
  )

  it.effect(
    'fails with the tagged error when the folder cannot be written',
    () =>
      Effect.gen(function* () {
        const dir = mkdtempSync(join(tmpdir(), 'cli-write-'))
        yield* Effect.addFinalizer(() =>
          Effect.sync(() => rmSync(dir, { recursive: true, force: true })),
        )
        const file = join(dir, 'taken')
        writeFileSync(file, 'a file, not a folder')
        // The real writer, so that its thrown error is what gets tagged.
        const error = yield* run(['styles', '--out', file], {
          output: OutputFolder.layer,
        }).pipe(Effect.flip)
        assert.instanceOf(error, GenerationFailed)
        assert.lengthOf(error.problems, 1)
        assert.include(error.problems[0], file)
        assert.deepStrictEqual((yield* logged).out, [])
      }),
  )

  for (const argv of [
    [],
    ['--help'],
    ['--version'],
    ['styles', '--out', 'x', '--help'],
    ['styles', '--out', 'x', '--version'],
    ['styles', '--out', 'x', '--unknown'],
    ['styles', '--out', ''],
    ['styles', '--out='],
    ['styles', 'extra', '--out', 'x'],
  ]) {
    it.effect(`rejects ${JSON.stringify(argv)} and writes nothing`, () =>
      Effect.gen(function* () {
        const writes: Array<FolderWrite> = []
        const error = yield* run(argv, { writes }).pipe(Effect.flip)
        assert.strictEqual(error._tag, 'UsageError')
        assert.strictEqual(
          error.message,
          `usage: cli.mjs <styles|react|storybook> --out <dir> [--manifest <specifier>] [--cache <dir>]; received "${argv.join(' ')}"`,
        )
        assert.deepStrictEqual(writes, [])
        assert.deepStrictEqual(yield* logged, { out: [], err: [] })
      }),
    )
  }

  for (const [argv, out] of [
    [['--out', 'x', 'styles'], 'x'],
    [['styles', '--out=x'], 'x'],
    [['styles', '--out', 'x', '--out', 'y'], 'y'],
  ] as const) {
    it.effect(`runs ${argv.join(' ')}`, () =>
      Effect.gen(function* () {
        const writes: Array<FolderWrite> = []
        yield* run(argv, { writes })
        assert.deepStrictEqual(
          writes.map(({ dir }) => dir),
          [resolve(out)],
        )
      }),
    )
  }
})

describe('component docs: the command as a process', () => {
  it('exits 1 with one line on standard error for a usage error', () => {
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      [fileURLToPath(new URL('./cli.ts', import.meta.url)), 'nope'],
      { encoding: 'utf8' },
    )
    assert.strictEqual(status, 1)
    assert.strictEqual(stdout, '')
    assert.match(stderr, /^\[component-docs\] usage: [^\n]*\n$/u)
  })
})
