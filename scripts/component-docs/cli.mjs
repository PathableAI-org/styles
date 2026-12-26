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
 * The current folder is the caller's package folder: its package.json gives
 * the version and peer dependencies, and `@pathableai/react` resolves from it.
 * The react target writes the className page, the component index and the
 * entry point SKILL.md in the folders above `--out` (keys that start with
 * "../"), then runs the props check (react-props.mjs).
 *
 * How to write a source page and its placeholders: components/README.md.
 */

import { join, relative, resolve } from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

import {
  TARGETS,
  readEntryPoint,
  readPages,
  renderTarget,
} from '@pathableai/component-pages'

import { checkReactProps } from './react-props.mjs'
import { coverageOf } from './sources.mjs'
import { OUTPUTS, gatherTarget, writeFiles } from './write.mjs'

const usage = (argv) =>
  new Error(
    `usage: cli.mjs <${TARGETS.join('|')}> --out <dir> [--manifest <specifier>] [--cache <dir>]; received "${argv.join(' ')}"`,
  )

export async function main(argv) {
  let parsed
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        out: { type: 'string' },
        manifest: { type: 'string' },
        cache: { type: 'string' },
      },
    })
  } catch {
    throw usage(argv)
  }
  const {
    positionals: [target, ...rest],
    values,
  } = parsed
  if (!TARGETS.includes(target) || rest.length > 0 || !values.out) {
    throw usage(argv)
  }
  const packageDir = process.cwd()
  const dir = resolve(values.out)
  const cache = resolve(values.cache ?? join('.cache', 'component-docs'))
  const { pattern } = OUTPUTS[target]
  const pages = target === 'react' ? readPages() : undefined
  const coverage = target === 'react' ? coverageOf() : undefined
  // The react target's file map also holds the className page, the component
  // index and the entry point, above --out (keys that start with "../").
  const inputs = await gatherTarget(target, {
    packageDir,
    manifest: values.manifest,
    cache,
    pages,
    coverage,
    ...(target === 'react' && {
      entryPoint: readEntryPoint(),
      classNamePage: true,
    }),
  })
  const files = renderTarget(target, inputs)
  const where = relative(packageDir, dir)
  writeFiles(dir, files, pattern)
  console.log(`[component-docs] Wrote ${files.size} file(s) to ${where}`)
  if (target === 'react')
    checkReactProps({ pages, coverage, folder: packageDir })
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(
      error.problems
        ? error.problems
            .map((problem) => `[component-docs] ${problem}`)
            .join('\n')
        : `[component-docs] ${error.message}`,
    )
    process.exitCode = 1
  })
}
