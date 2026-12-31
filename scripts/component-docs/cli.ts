#!/usr/bin/env node
/**
 * The `component-docs` bin. Gathers the sources of the component pages
 * (components/, fixtures/, the React examples), has @pathableai/component-pages
 * render them and writes the output. It renders nothing itself and builds no
 * path into another workspace: the caller runs it from its own package folder
 * and names where to write.
 *
 *   component-docs <styles|react|storybook> --out <dir> [--manifest <specifier>] [--cache <dir>]
 *
 * - `--out <dir>` (required): the folder to write, resolved against the
 *   current folder. It must be a folder the target owns: each run deletes
 *   the files there that match the target's pattern and that it does not
 *   produce. The react target also writes the className page class-name.md
 *   and the component index component-index.md one level above it and the
 *   entry point SKILL.md two levels above it;
 * - `--manifest <specifier>`: the CSS manifest as a module specifier, such as
 *   `@pathableai/styles/css/manifest.json`, resolved from the current folder;
 *   the styles and react targets need it;
 * - `--cache <dir>`: where the react target renders its examples (default:
 *   `.cache/component-docs` in the current folder).
 *
 * An option may come before or after the target, and the last of a repeated
 * option counts.
 *
 * The current folder is the caller's package folder: its package.json gives
 * the version and peer dependencies, and `@pathableai/react` resolves from it.
 * The react target writes the className page, the component index and the
 * entry point SKILL.md in the folders above `--out` (keys that start with
 * "../"), then runs the props check (react-props.ts).
 *
 * How to write a source page and its placeholders: components/README.md.
 */

import { realpathSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { NodeRuntime, NodeServices } from '@effect/platform-node'
import { renderTarget, TARGETS } from '@pathableai/component-pages'
import { Cause, Console, Effect, Layer, Schema } from 'effect'
import { CliConfig, CliError, CliOutput, Command, Flag } from 'effect/cli'

import { GenerationFailed, UsageError } from './errors.ts'
import { OutputFolder } from './output-folder.ts'
import { TypeScriptProject } from './project.ts'
import { checkReactPropsIn } from './react-props.ts'
import { Sources } from './sources-service.ts'
import { thrownMessage } from './thrown.ts'
import { OUTPUTS, type Target } from './write.ts'

/** A string option; the last one given counts, and none leaves `undefined`. */
const option = (name: string) =>
  Flag.String(name).pipe(
    Flag.atLeast(0),
    Flag.map((values) => values.at(-1)),
  )

const root = Command.make('cli.mjs').pipe(
  Command.withSharedFlags({
    out: Flag.String('out').pipe(
      Flag.atLeast(1),
      Flag.map((values) => values.at(-1) ?? ''),
      Flag.withSchema(Schema.NonEmptyString),
    ),
    manifest: option('manifest'),
    cache: option('cache'),
  }),
)

const generate = Effect.fn('component-docs')(function* (target: Target) {
  const { out, manifest, cache: cacheOption } = yield* root
  const sources = yield* Sources
  const output = yield* OutputFolder
  const project = yield* TypeScriptProject
  const packageDir = process.cwd()
  const dir = resolve(out)
  const cache = resolve(cacheOption ?? join('.cache', 'component-docs'))
  const { inputs, react } = yield* sources.gather({
    target,
    packageDir,
    manifest,
    cache,
  })
  const files = yield* Effect.try({
    try: () => renderTarget(target, inputs),
    catch: (cause) => new GenerationFailed({ cause }),
  })
  const where = relative(packageDir, dir)
  yield* output.write({ dir, files, pattern: OUTPUTS[target].pattern })
  yield* Console.log(`[component-docs] Wrote ${files.size} file(s) to ${where}`)
  if (react) {
    yield* Effect.try({
      try: () => checkReactPropsIn(project, { ...react, folder: packageDir }),
      catch: (cause) => new GenerationFailed({ cause }),
    })
  }
})

const command = root.pipe(
  Command.withSubcommands(
    TARGETS.map((target) => Command.make(target, {}, () => generate(target))),
  ),
)

// No built-in flags: `--help` and `--version` are usage errors like any other
// unknown option. The parser prints nothing, since `main` turns its errors into
// `UsageError`.
const parsing = Layer.mergeAll(
  CliConfig.layer({ builtIns: [] }),
  CliOutput.layerPresenter({ present: () => Effect.void }),
)

/** The options written with their value as the next argument. */
const SPACED_OPTIONS = new Set(['--out', '--manifest', '--cache'])

/**
 * `argv` as the parser is to read it: "--" is dropped and the targets after it
 * are read like any other argument. Undefined, for a usage error, when the
 * argument after an option starts with "-" (other than "-" itself) or when
 * anything but a target follows "--".
 */
const parserArguments = (argv: ReadonlyArray<string>) => {
  const end = argv.indexOf('--')
  const before = end === -1 ? argv : argv.slice(0, end)
  const after = end === -1 ? [] : argv.slice(end + 1)
  const dashValue = argv.some((argument, index) => {
    const value = argv[index + 1]
    return (
      index < before.length &&
      SPACED_OPTIONS.has(argument) &&
      value !== undefined &&
      value.length > 1 &&
      value.startsWith('-')
    )
  })
  const isTarget = (value: string) => TARGETS.some((target) => target === value)
  return dashValue || !after.every(isTarget) ? undefined : [...before, ...after]
}

/**
 * The program on the arguments `argv`, before its services. Fails with
 * `UsageError` for arguments it does not run, having written nothing.
 */
export const main = (argv: ReadonlyArray<string>) => {
  const usage = new UsageError({ targets: TARGETS, argv })
  const parsed = parserArguments(argv)
  if (parsed === undefined) return Effect.fail(usage)
  return Command.runWith(command, { version: '0.0.0', renderErrors: false })(
    parsed,
  ).pipe(
    Effect.catchIf(CliError.isCliError, () => Effect.fail(usage)),
    Effect.provide(parsing),
  )
}

/** The services of `main` as run from the command line. */
export const layer = Layer.mergeAll(
  Sources.layer,
  OutputFolder.layer,
  TypeScriptProject.layer,
  NodeServices.layer,
)

const isGenerationFailed = Schema.is(GenerationFailed)

/** Writes a failure to standard error, one line for each problem. */
const report = (cause: Cause.Cause<unknown>) => {
  if (Cause.hasInterruptsOnly(cause)) return Effect.void
  const error = Cause.squash(cause)
  const problems = isGenerationFailed(error)
    ? error.problems
    : [thrownMessage(error)]
  return Console.error(
    problems.map((problem) => `[component-docs] ${problem}`).join('\n'),
  )
}

// Not `import.meta.main`: the root's engines allow Node 24.0 and 24.1, which
// lack it, and there the program would write nothing and exit 0.
// `argv[1]` keeps a symlink that `import.meta.url` resolves.
if (
  process.argv[1] !== undefined &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main(process.argv.slice(2)).pipe(
    Effect.tapCause(report),
    Effect.provide(layer),
    NodeRuntime.runMain({ disableErrorReporting: true }),
  )
}
