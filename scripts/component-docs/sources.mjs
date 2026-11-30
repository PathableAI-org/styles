/**
 * Reads the three sources a component page is built from: the source page in
 * components/, the HTML fixtures in fixtures/<slug>/ and, for components the
 * React package covers, the React examples in fixtures/<slug>/<state>.jsx.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'

import { fixturesDir } from './paths.mjs'

const DESCRIPTION = /^\s*<!--\s*description:([\s\S]*?)-->[ \t]*\n?/u

/**
 * Splits a fixture into its optional leading description comment and its
 * markup. The markup is the rest of the file, verbatim.
 */
export function parseFixture(source) {
  const match = source.match(DESCRIPTION)
  if (!match) return { description: undefined, html: source }
  return {
    description: match[1].replace(/\s+/gu, ' ').trim(),
    html: source.slice(match[0].length),
  }
}

/** The fixtures of one component folder: state name to parsed fixture. */
export function readFixtures(slug, root = fixturesDir) {
  const dir = join(root, slug)
  if (!existsSync(dir)) return new Map()
  return new Map(
    readdirSync(dir)
      .filter((file) => file.endsWith('.html'))
      .sort()
      .map((file) => [
        basename(file, '.html'),
        parseFixture(readFileSync(join(dir, file), 'utf8')),
      ]),
  )
}

/**
 * The React examples of one component folder: state name to the source of
 * `fixtures/<slug>/<state>.jsx`, verbatim.
 */
export function readExamples(slug, root = fixturesDir) {
  const dir = join(root, slug)
  if (!existsSync(dir)) return new Map()
  return new Map(
    readdirSync(dir)
      .filter((file) => file.endsWith('.jsx'))
      .sort()
      .map((file) => [
        basename(file, '.jsx'),
        readFileSync(join(dir, file), 'utf8'),
      ]),
  )
}

/**
 * The React package's coverage: every fixture folder (page slug) that holds at
 * least one `.jsx` React example, as a Map of slug to {}.
 */
export function readCoverage(root = fixturesDir) {
  if (!existsSync(root)) return new Map()
  return new Map(
    readdirSync(root, { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isDirectory() &&
          readdirSync(join(root, entry.name)).some((file) =>
            file.endsWith('.jsx'),
          ),
      )
      .map((entry) => [entry.name, {}])
      .sort(([a], [b]) => a.localeCompare(b)),
  )
}

export { fixturesDir, repoRoot } from './paths.mjs'
