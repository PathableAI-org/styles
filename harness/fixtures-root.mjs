/**
 * Where the harness reads the fixtures from, and where it keeps its caches.
 *
 * The one place `FIXTURES_ROOT` is read: the harness's own tests set it to
 * run the real commands against a scratch folder; nothing else should. Every
 * read of the fixtures goes through `readFixtures` from `@pathableai/fixtures`
 * with `fixturesRoot` as its `dir`; `undefined` is the reader's own folder.
 */

import { join, resolve } from 'node:path'
import process from 'node:process'

import { readFixtures } from '@pathableai/fixtures'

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

/** The reader's record for one component folder. */
export function readFolder(folder, root = fixturesRoot) {
  return readFixtures(root, { folders: [folder] })[0]
}

/** The reader's record for a folder that may not exist, else undefined. */
export function findFolder(folder, root = fixturesRoot) {
  return readFixtures(root).find((record) => record.folder === folder)
}

/**
 * The React examples of the folders that exist, as `{ folder, file, state,
 * source }` in the order of `folders`; a folder that does not exist has none.
 */
export function readExamples(folders, root = fixturesRoot) {
  const records = new Map(
    readFixtures(root).map((record) => [record.folder, record]),
  )
  return folders.flatMap((folder) =>
    [...(records.get(folder)?.examples ?? [])].map(([state, { source }]) => ({
      folder,
      file: `${state}.jsx`,
      state,
      source,
    })),
  )
}

/** The `.html` fixture file names of one component folder, sorted. */
export function fixtureFiles(folder, root = fixturesRoot) {
  return [...readFolder(folder, root).fixtures.keys()].map(
    (state) => `${state}.html`,
  )
}

/** The `.jsx` React example file names of one component folder, sorted. */
export function reactExampleFiles(folder, root = fixturesRoot) {
  return [...readFolder(folder, root).examples.keys()].map(
    (state) => `${state}.jsx`,
  )
}

/**
 * The folders a check runs on: the command-line arguments if any were given
 * (whitespace- or comma-separated), otherwise every folder.
 */
export function foldersFromArgs(argv, root = fixturesRoot) {
  const named = argv.flatMap((arg) => arg.split(/[\s,]+/u)).filter(Boolean)
  return named.length > 0
    ? [...new Set(named)].sort()
    : readFixtures(root).map(({ folder }) => folder)
}
