/**
 * Where the harness reads the fixtures from, and where it keeps its caches.
 *
 * The one place `FIXTURES_ROOT` is read: the harness's own tests set it to
 * run the real commands against a scratch folder; nothing else should. Every
 * read of the fixtures goes through `readFixtures` from `@pathableai/fixtures`
 * with `fixturesRoot` as its `dir`; `undefined` is the reader's own folder.
 * This module lists and reads nothing: `foldersFromArgv` only parses
 * arguments.
 */

import { join, resolve } from 'node:path'
import process from 'node:process'
import { parseArgs } from 'node:util'

/** The harness package root: its caches and dependencies live here. */
export const packageRoot = import.meta.dirname

/** The fixtures folder to read, or undefined for the reader's own. */
export const fixturesRoot = process.env.FIXTURES_ROOT
  ? resolve(process.env.FIXTURES_ROOT)
  : undefined

/** A report or cache file kept in the harness's own `.cache/` folder. */
export function cachePath(name) {
  return join(packageRoot, '.cache', name)
}

/**
 * The folder names on a command line: its positional arguments, each split on
 * whitespace and commas, or `undefined` for none (every folder). It only
 * parses; the reader says whether a folder exists.
 */
export function foldersFromArgv(argv) {
  const { positionals } = parseArgs({ args: argv, allowPositionals: true })
  const named = positionals
    .flatMap((arg) => arg.split(/[\s,]+/u))
    .filter(Boolean)
  return named.length > 0 ? named : undefined
}
