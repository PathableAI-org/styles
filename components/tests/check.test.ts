// The check program, through its test layers: what it prints, and the tagged
// failure and exit code it ends with.

import { assert, describe, it } from '@effect/vitest'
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
import { ChildProcessSpawner } from 'effect/process'
import { TestConsole } from 'effect/testing'

import { PagesFolder } from '../pages-folder.ts'
import { main } from '../scripts/check.ts'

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

const run = (
  files: Readonly<Record<string, string>>,
  args: ReadonlyArray<string> = [],
) =>
  main.pipe(
    Effect.provide(
      Layer.mergeAll(cliLayer(args), PagesFolder.layerTest(files)),
    ),
  )

const output = Effect.gen(function* () {
  return {
    out: yield* TestConsole.logLines,
    err: yield* TestConsole.errorLines,
  }
})

const settingsPage = (slug: string, extra = '') => `---
name: Overview
slug: ${slug}
kind: settings
summary: The settings.
---

# Overview

The settings. They are fixed at build time.

## Not public API

Text.
${extra}`

const interactivePage = `---
name: Widget
slug: widget
kind: component
implementations:
  react:
    behaviour: interactive
    visibility: public
summary: A test widget.
---

# Widget

A test widget. It does little.

## When to use

Text.

## Guarantees

Text.

<!-- behaviour -->

## The consumer owns

Text.
`

describe('component pages check', () => {
  it.effect('prints only the summary for pages with no problem', () =>
    Effect.gen(function* () {
      yield* run({
        'settings.md': settingsPage('settings'),
        'widget.md': interactivePage,
        'widget.feature': 'Feature: Widget\n',
        'notes.txt': 'Not a page.',
      })
      assert.deepStrictEqual(yield* output, {
        out: ['[component-pages] 2 page(s) checked, 0 problem(s)'],
        err: [],
      })
    }),
  )

  it.effect(
    'prints the page, behaviour file and link problems in that order, and fails',
    () =>
      Effect.gen(function* () {
        const error = yield* run({
          'settings.md': settingsPage('settings', '\n[x](gone.md)\n').replace(
            'The settings. They',
            'They',
          ),
          'widget.md': interactivePage,
        }).pipe(Effect.flip)
        assert.strictEqual(error._tag, 'PagesHaveProblems')
        assert.strictEqual(Runtime.getErrorExitCode(error), 1)
        const { out, err } = yield* output
        assert.deepStrictEqual(out, [
          '[component-pages] 2 page(s) checked, 3 problem(s)',
        ])
        assert.lengthOf(err, 3)
        assert.strictEqual(
          err[0],
          'settings.md: the paragraph under the title must start with the front matter summary',
        )
        assert.strictEqual(
          err[1],
          'widget.md: a page with an interactive implementation (react) needs its behaviour specification "widget.feature" beside it',
        )
        assert.match(String(err[2]), /^settings\.md: line \d+: .*gone\.md/u)
      }),
  )

  it.effect('reports unreadable front matter, with no summary', () =>
    Effect.gen(function* () {
      const error = yield* run({ 'widget.md': '# Widget\n' }).pipe(Effect.flip)
      assert.strictEqual(error._tag, 'FrontMatterUnreadable')
      assert.strictEqual(Runtime.getErrorExitCode(error), 1)
      assert.deepStrictEqual(yield* output, {
        out: [],
        err: [
          'Cannot read the front matter of 1 component page:\n  widget.md: front matter is missing or not closed by a "---" line',
        ],
      })
    }),
  )

  it.effect('reports an unreadable folder, with no summary', () =>
    Effect.gen(function* () {
      // A file system that has no folder: every operation is "not found".
      const missing = PagesFolder.layerNoDeps.pipe(
        Layer.provide(FileSystem.layerNoop({})),
      )
      const error = yield* main.pipe(
        Effect.provide(Layer.mergeAll(cliLayer([]), missing)),
        Effect.flip,
      )
      assert.strictEqual(error._tag, 'PagesFolderUnreadable')
      assert.strictEqual(Runtime.getErrorExitCode(error), 1)
      const { out, err } = yield* output
      assert.deepStrictEqual(out, [])
      assert.lengthOf(err, 1)
      assert.match(String(err[0]), /^cannot read the pages folder .*pages: /u)
    }),
  )

  it.effect('reports a link check that cannot finish, with no summary', () =>
    Effect.gen(function* () {
      // The link's URL starts with two backslashes and "[", which `new URL`
      // rejects as a host. That it stops the check is defect #1694; whoever
      // fixes it finds this test another way to stop the link check.
      const link = String.raw`[x](\\\\\[)`
      const error = yield* run({
        'settings.md': settingsPage('settings', `\n${link}\n`),
      }).pipe(Effect.flip)
      assert.strictEqual(error._tag, 'LinkCheckFailed')
      assert.strictEqual(Runtime.getErrorExitCode(error), 1)
      assert.deepStrictEqual(yield* output, {
        out: [],
        err: ['the link check failed: Invalid URL'],
      })
    }),
  )

  it.effect('fails on an argument without checking a page', () =>
    Effect.gen(function* () {
      const error = yield* run({}, ['extra']).pipe(Effect.flip)
      assert.strictEqual(error._tag, 'ShowHelp')
      assert.strictEqual(Runtime.getErrorExitCode(error), 1)
      const { out, err } = yield* output
      assert.deepStrictEqual(out, [])
      assert.lengthOf(err, 1)
      assert.include(String(err[0]), 'extra')
    }),
  )

  it.effect('reports a page that starts with a byte order mark', () =>
    Effect.gen(function* () {
      const error = yield* run({
        'settings.md': `\u{FEFF}${settingsPage('settings')}`,
      }).pipe(Effect.flip)
      assert.strictEqual(error._tag, 'PagesHaveProblems')
      assert.deepStrictEqual(yield* output, {
        out: ['[component-pages] 1 page(s) checked, 1 problem(s)'],
        err: [
          'settings.md: the page starts with a byte order mark; save it without one',
        ],
      })
    }),
  )
})
