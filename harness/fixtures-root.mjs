/**
 * Where the harness reads the fixtures from, and where it keeps its caches.
 *
 * Every command that reads fixtures takes `--fixtures <dir>`, a folder of
 * fixtures to read instead of the fixtures workspace's own: the harness's own
 * tests use it to run the real commands against a scratch folder. Every read
 * of the fixtures goes through `readFixtures` from `@pathableai/fixtures`
 * with `fixturesFromArgv(argv)` as its `dir`; `undefined` is the reader's own
 * folder. This module lists and reads nothing: it only parses arguments.
 */

import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'

/** The harness package root: its caches and dependencies live here. */
export const packageRoot = import.meta.dirname

/** A report or cache file kept in the harness's own `.cache/` folder. */
export function cachePath(name) {
  return join(packageRoot, '.cache', name)
}

/**
 * The one place `--fixtures` is declared and parsed. Returns the resolved
 * folder (or `undefined` when absent) and the indexes of the arguments that
 * carry it. A missing, empty or option-like value throws.
 */
function parseFixtures(argv) {
  const { tokens } = parseArgs({
    args: argv,
    allowPositionals: true,
    strict: false,
    tokens: true,
    options: { fixtures: { type: 'string' } },
  })
  const drop = new Set()
  let fixtures
  for (const token of tokens) {
    if (token.kind !== 'option' || token.name !== 'fixtures') continue
    if (
      token.value === undefined ||
      token.value === '' ||
      token.value.startsWith('-')
    ) {
      throw new Error('--fixtures needs a folder')
    }
    fixtures = resolve(token.value)
    drop.add(token.index)
    if (token.inlineValue === false) drop.add(token.index + 1)
  }
  return { fixtures, drop }
}

/** Parses a command line that holds only `--fixtures` and folder names. */
function parseStrict(argv) {
  parseFixtures(argv)
  return parseArgs({
    args: argv,
    allowPositionals: true,
    options: { fixtures: { type: 'string' } },
  })
}

/**
 * The folder names on a command line: its positional arguments, each split on
 * whitespace and commas, or `undefined` for none (every folder). It only
 * parses; the reader says whether a folder exists.
 */
export function foldersFromArgv(argv) {
  const { positionals } = parseStrict(argv)
  const named = positionals
    .flatMap((arg) => arg.split(/[\s,]+/u))
    .filter(Boolean)
  return named.length > 0 ? named : undefined
}

/**
 * Takes `--fixtures <dir>` out of a command line: returns `{ fixtures, rest }`,
 * the resolved folder (or `undefined` when absent) and the other arguments
 * untouched, for a command's own parser.
 */
export function takeFixtures(argv) {
  const { fixtures, drop } = parseFixtures(argv)
  return { fixtures, rest: argv.filter((_, index) => !drop.has(index)) }
}

/**
 * The folder named by `--fixtures <dir>` on a command line, resolved to an
 * absolute path, or `undefined` when the option is absent (the reader's own
 * folder).
 */
export function fixturesFromArgv(argv) {
  parseStrict(argv)
  return parseFixtures(argv).fixtures
}
