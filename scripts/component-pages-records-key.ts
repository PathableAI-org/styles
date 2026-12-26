#!/usr/bin/env node
/**
 * Prints the GitHub Actions cache key for the component page records: what
 * the HTML Storybook test runner writes to
 * apps/storybook/test-results/component-pages/, saved with the Storybook
 * index (apps/storybook/storybook-static/index.json) that
 * `check:component-pages:executed` reads beside them.
 *
 * Docs Deploy saves the records under this key after every test run on
 * `main`. Storybook Quality restores them for a pull request that changes
 * component pages but nothing the HTML Storybook is built or tested from, so
 * it can run the executed check without building and testing the Storybook.
 *
 * The key hashes the Git blob of every tracked file that can change the
 * records. It is built from exclusions, so a file nobody thought about is
 * part of the key: a new input can only cost a cache miss, never a stale
 * hit. Excluded are only files the HTML Storybook build and test run do not
 * read:
 *   - Markdown, including the component pages in components/ (the records do
 *     not depend on them: the stories generated beside each page take their
 *     names and markup from the fixtures, and the page only becomes an
 *     untested docs entry), except under apps/storybook/ and
 *     packages/styles/src/, where a story could import it;
 *   - the React package;
 *   - documentation, specifications, changesets, agent files and the
 *     repository scripts under scripts/, which neither build nor test run
 *     imports, except scripts/component-docs/, which writes the generated
 *     fixture stories before every Storybook build.
 *
 * Usage: node scripts/component-pages-records-key.ts
 */
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

import { NodeRuntime, NodeServices } from '@effect/platform-node'
import { Git } from '@pathableai/tooling/git'
import {
  Cause,
  Console,
  Effect,
  Layer,
  Logger,
  Path,
  Runtime,
  Schema,
} from 'effect'
import { CliConfig, CliOutput, Command } from 'effect/cli'

/** Bump to invalidate every saved entry, e.g. when the record format changes. */
export const KEY_VERSION = 'v1'

const MARKDOWN_KEPT_UNDER = ['apps/storybook/', 'packages/styles/src/']

const EXCLUDED_DIRECTORIES = [
  'packages/react/',
  'docs/',
  '.changeset/',
  '.agents/',
  '.claude/',
  'scripts/',
]

/** Directories inside the excluded ones that the Storybook build runs. */
const KEPT_DIRECTORIES = ['scripts/component-docs/']

/** Whether a tracked path can change the component page records. */
export function isRecordInput(path: string): boolean {
  if (
    EXCLUDED_DIRECTORIES.some((directory) => path.startsWith(directory)) &&
    !KEPT_DIRECTORIES.some((directory) => path.startsWith(directory))
  ) {
    return false
  }
  if (path.toLowerCase().endsWith('.md')) {
    return MARKDOWN_KEPT_UNDER.some((directory) => path.startsWith(directory))
  }
  return true
}

/**
 * The cache key for `git ls-files --stage` entries, each
 * `<mode> <blob> <stage>\t<path>`.
 */
export function recordsKey(stagedEntries: ReadonlyArray<string>): string {
  const hash = createHash('sha256')
  for (const entry of [...stagedEntries].sort()) {
    const path = entry.slice(entry.indexOf('\t') + 1)
    if (isRecordInput(path)) hash.update(`${entry}\n`)
  }
  return `component-pages-records-${KEY_VERSION}-${hash.digest('hex')}`
}

const StagedEntries = Schema.Array(
  Schema.String.check(Schema.isPattern(/^[0-7]{6} [0-9a-f]{40,64} [0-3]\t/u)),
)

const RecordsKey = Schema.String.check(
  Schema.isPattern(/^component-pages-records-v\d+-[0-9a-f]{64}$/u),
)

const command = Command.make('component-pages-records-key', {}, () =>
  Effect.gen(function* () {
    const git = yield* Git
    const path = yield* Path.Path
    const repositoryRoot = yield* path.fromFileUrl(
      new URL('..', import.meta.url),
    )
    const listed = yield* git.run(repositoryRoot, ['ls-files', '--stage', '-z'])
    const entries = yield* Schema.decodeEffect(StagedEntries)(
      listed.split('\0').filter(Boolean),
    )
    yield* Console.log(
      yield* Schema.encodeEffect(RecordsKey)(recordsKey(entries)),
    )
  }),
)

// The command takes no arguments, so it has no built-in flags such as
// `--help` either: they would print something other than the key. A bad
// argument is reported on standard error alone, for the same reason.
const cli = Layer.mergeAll(
  CliConfig.layer({ builtIns: [] }),
  CliOutput.layerPresenter({
    present: (event) =>
      event._tag === 'InvalidInvocation'
        ? Console.error(event.errors.map((error) => error.message).join('\n'))
        : CliOutput.defaultPresenter.present(event),
  }),
)

/** The command run on the process arguments, before its services. */
export const program = Command.run(command, { version: KEY_VERSION }).pipe(
  Effect.provide(cli),
)

/**
 * The program as run from the command line, before its services: errors that
 * `effect/cli` has not already reported go to standard error.
 */
export const main = program.pipe(
  Effect.tapCause((cause) =>
    Runtime.getErrorReported(Cause.squash(cause))
      ? Effect.logError(cause)
      : Effect.void,
  ),
  Effect.provideService(Logger.LogToStderr, true),
)

// Not `import.meta.main`: the root's engines allow Node 24.0 and 24.1, which
// lack it, and there the program would print nothing and exit 0.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main.pipe(
    Effect.provide(Layer.mergeAll(Git.layer, NodeServices.layer)),
    NodeRuntime.runMain({ disableErrorReporting: true }),
  )
}
