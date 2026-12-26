import { NodeFileSystem, NodePath } from '@effect/platform-node'
import { assert, describe, it, layer } from '@effect/vitest'
import { Git, GitCommandError } from '@pathableai/tooling/git'
import {
  Effect,
  FileSystem,
  Layer,
  Path,
  Runtime,
  Sink,
  Stdio,
  Terminal,
} from 'effect'
import { TestConsole } from 'effect/testing'
import { ChildProcessSpawner } from 'effect/process'

import {
  isRecordInput,
  main,
  program,
  recordsKey,
} from './component-pages-records-key.ts'

const entry = (blob: string, path: string) => `100644 ${blob} 0\t${path}`

const stagedArguments = 'ls-files --stage -z'

// The services `effect/cli` asks for; the command uses none of them but the
// arguments.
const cliLayer = (args: ReadonlyArray<string>) =>
  Layer.mergeAll(
    Stdio.layerTest({
      args: Effect.succeed(args),
      stdout: () => Sink.drain,
      stderr: () => Sink.drain,
    }),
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

describe('component page records cache key', () => {
  it('leaves component pages and other Markdown out of the key', () => {
    assert.isFalse(isRecordInput('components/wizard.md'))
    assert.isFalse(isRecordInput('packages/styles/README.md'))
    assert.isFalse(isRecordInput('docs/testing/README.md'))
  })

  it('keeps Markdown a story could import', () => {
    assert.isTrue(isRecordInput('packages/styles/src/stories/notes.md'))
    assert.isTrue(isRecordInput('apps/storybook/notes.md'))
  })

  it('keeps what the HTML Storybook is built and tested from', () => {
    for (const path of [
      'package.json',
      'pnpm-lock.yaml',
      'pnpm-workspace.yaml',
      '.github/actions/setup/action.yml',
      '.github/workflows/docs-deploy.yml',
      '.github/workflows/storybook-quality.yml',
      'apps/storybook/.storybook/test-runner.js',
      'packages/styles/src/_colors.scss',
      'packages/styles/src/stories/components/Layout/Icon.stories.ts',
      'packages/styles/scripts/check-component-pages.mjs',
      'packages/storybook-contracts/src/accordion/manifest.ts',
      'fixtures/activity-list/flat.html',
      'scripts/component-docs/render.mjs',
    ]) {
      assert.isTrue(isRecordInput(path), path)
    }
  })

  it('does not depend on the order of the entries', () => {
    const a = entry('1'.repeat(40), 'packages/styles/src/a.scss')
    const b = entry('2'.repeat(40), 'apps/storybook/b.js')
    assert.strictEqual(recordsKey([a, b]), recordsKey([b, a]))
  })

  it('changes when an input changes and not when a page changes', () => {
    const scss = 'packages/styles/src/a.scss'
    const page = 'components/a.md'
    const base = recordsKey([
      entry('1'.repeat(40), scss),
      entry('3'.repeat(40), page),
    ])
    assert.notStrictEqual(
      recordsKey([entry('2'.repeat(40), scss), entry('3'.repeat(40), page)]),
      base,
    )
    assert.strictEqual(
      recordsKey([entry('1'.repeat(40), scss), entry('4'.repeat(40), page)]),
      base,
    )
  })

  it('names its version in the key', () => {
    assert.match(recordsKey([]), /^component-pages-records-v1-[0-9a-f]{64}$/u)
  })

  it.effect('prints the key of the entries git lists, and nothing else', () =>
    Effect.gen(function* () {
      const staged = entry('1'.repeat(40), 'packages/styles/src/a.scss')
      yield* program.pipe(
        Effect.provide(
          Layer.mergeAll(
            cliLayer([]),
            Git.layerTest({ [stagedArguments]: `${staged}\0` }),
          ),
        ),
      )
      // sha256 of the entry and a newline, computed outside the program.
      assert.deepStrictEqual(yield* TestConsole.logLines, [
        'component-pages-records-v1-95eab66d4370eb4962aa394b4bd9b6455033050f25d7606b9cbfc1a4145423fe',
      ])
      assert.deepStrictEqual(yield* TestConsole.errorLines, [])
    }),
  )

  it.effect('fails with a tagged error naming the git command', () =>
    Effect.gen(function* () {
      const error = yield* program.pipe(
        Effect.provide(
          Layer.mergeAll(
            cliLayer([]),
            Git.layerTest({
              [stagedArguments]: { exitCode: 128, stderr: 'not a repository' },
            }),
          ),
        ),
        Effect.flip,
      )
      assert.instanceOf(error, GitCommandError)
      assert.strictEqual(error._tag, 'GitCommandError')
      assert.include(error.message, 'git ls-files --stage -z')
      assert.deepStrictEqual(yield* TestConsole.logLines, [])
    }),
  )

  it.effect('writes a git failure to standard error and no output', () =>
    Effect.gen(function* () {
      yield* main.pipe(
        Effect.provide(
          Layer.mergeAll(
            cliLayer([]),
            Git.layerTest({
              [stagedArguments]: { exitCode: 128, stderr: 'not a repository' },
            }),
          ),
        ),
        Effect.flip,
      )
      assert.include(
        (yield* TestConsole.errorLines).join('\n'),
        'git ls-files --stage -z',
      )
      assert.deepStrictEqual(yield* TestConsole.logLines, [])
    }),
  )

  it.effect('writes only the key when the program succeeds', () =>
    Effect.gen(function* () {
      const staged = entry('1'.repeat(40), 'packages/styles/src/a.scss')
      yield* main.pipe(
        Effect.provide(
          Layer.mergeAll(
            cliLayer([]),
            Git.layerTest({ [stagedArguments]: `${staged}\0` }),
          ),
        ),
      )
      // sha256 of the entry and a newline, computed outside the program.
      assert.deepStrictEqual(yield* TestConsole.logLines, [
        'component-pages-records-v1-95eab66d4370eb4962aa394b4bd9b6455033050f25d7606b9cbfc1a4145423fe',
      ])
      assert.deepStrictEqual(yield* TestConsole.errorLines, [])
    }),
  )

  it.effect.each(['extra', '--unknown', '--help', '--version'])(
    'fails on the argument %s with exit code 1 and prints no output',
    (argument) =>
      Effect.gen(function* () {
        const error = yield* main.pipe(
          Effect.provide(
            Layer.mergeAll(cliLayer([argument]), Git.layerTest({})),
          ),
          Effect.flip,
        )
        assert.strictEqual(error._tag, 'ShowHelp')
        assert.strictEqual(Runtime.getErrorExitCode(error), 1)
        assert.deepStrictEqual(yield* TestConsole.logLines, [])
        const errorLines = yield* TestConsole.errorLines
        assert.lengthOf(errorLines, 1)
        assert.include(String(errorLines[0]), argument)
        assert.notInclude(String(errorLines[0]), '\n')
      }),
  )
})

const workflowPath = '../.github/workflows/storybook-quality.yml'

/**
 * The literal directory or file prefixes of the patterns the Storybook
 * Quality workflow uses to decide that the HTML Storybook must run: its
 * `shared`, `styles_source`, `contracts` and `html_storybook` filters.
 */
function htmlStorybookPrefixes(workflow: string): ReadonlyArray<string> {
  const prefixes: Array<string> = []
  let inHtmlFilter = false
  for (const line of workflow.split('\n')) {
    const filter = /^ {12}(\w+):/u.exec(line)
    if (filter) {
      inHtmlFilter = [
        'shared',
        'styles_source',
        'contracts',
        'html_storybook',
      ].includes(filter[1] ?? '')
      continue
    }
    const pattern = /^ {14}- '([^']+)'/u.exec(line)
    if (inHtmlFilter && pattern) {
      prefixes.push((pattern[1] ?? '').split(/[*!?[{(]/u)[0] ?? '')
    }
  }
  return prefixes.filter(Boolean)
}

// Reads the checkout, read-only: the workflow and the files git tracks.
layer(Layer.mergeAll(Git.layer, NodeFileSystem.layer, NodePath.layer))(
  'component page records cache key in this checkout',
  (it) => {
    it.effect(
      'keeps every tracked file the html_storybook path filter names',
      () =>
        Effect.gen(function* () {
          const fs = yield* FileSystem.FileSystem
          const path = yield* Path.Path
          const git = yield* Git
          const workflow = yield* path.fromFileUrl(
            new URL(workflowPath, import.meta.url),
          )
          const prefixes = htmlStorybookPrefixes(
            yield* fs.readFileString(workflow),
          )
          assert.include(prefixes, 'packages/styles/')
          const trackedFiles = (yield* git.run(
            yield* path.fromFileUrl(new URL('..', import.meta.url)),
            ['ls-files', '-z'],
          ))
            .split('\0')
            .filter(Boolean)
          assert.isNotEmpty(trackedFiles)
          // The modal gate script starts the HTML lane for
          // other jobs; the records do not depend on them.
          const notRecordInputs = ['scripts/']
          const missing = trackedFiles.filter(
            (file) =>
              !file.toLowerCase().endsWith('.md') &&
              prefixes.some((prefix) => file.startsWith(prefix)) &&
              !notRecordInputs.some((prefix) => file.startsWith(prefix)) &&
              !isRecordInput(file),
          )
          assert.deepStrictEqual(missing, [])
        }),
    )
  },
)
