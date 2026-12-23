/**
 * The fixture reader: the one way anything reads `fixtures/<folder>/`.
 *
 * Each component folder holds `<state>.html` fixtures and `<state>.jsx` React
 * examples. `readFixtures` reads them all, checks the folder layout, the file
 * names, the pairing of each example with a fixture and the description
 * comment, and throws one error naming every problem, or returns the records.
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

/** A fixture file name: a kebab-case state name ending in `.html`. */
const STATE_FILE_NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*\.html$/u

/** An example file name: a kebab-case state name ending in `.jsx`. */
const REACT_EXAMPLE_NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*\.jsx$/u

/** Folders under fixtures/ that are never component folders. */
const SKIPPED_DIRS = new Set(['node_modules', 'checks'])

/** The description comment: first in the file, then the markup, verbatim. */
const DESCRIPTION = /^\s*<!--\s*description:([\s\S]*?)-->[ \t]*\n?/u
const DESCRIPTION_START = /^\s*<!--\s*description:/u
const DESCRIPTION_ANYWHERE = /<!--\s*description:/u

const fixturesDir = join(import.meta.dirname, '..')

/** The description and markup of a fixture file, with a problem when malformed. */
function splitFixture(source) {
  const match = DESCRIPTION.exec(source)
  if (match) {
    return {
      description: match[1].replace(/\s+/gu, ' ').trim(),
      html: source.slice(match[0].length),
    }
  }
  if (DESCRIPTION_START.test(source)) {
    return { html: source, problem: 'the description comment is not closed' }
  }
  if (DESCRIPTION_ANYWHERE.test(source)) {
    return {
      html: source,
      problem: 'a description comment must come first in the file',
    }
  }
  return { html: source }
}

function componentFolders(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        !entry.name.startsWith('.') &&
        !SKIPPED_DIRS.has(entry.name),
    )
    .map((entry) => entry.name)
    .sort()
}

/** Reads one component folder; returns its record and its problems. */
function readFolder(dir, folder) {
  const problems = []
  const fixtures = new Map()
  const examples = new Map()
  const entries = readdirSync(join(dir, folder), { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.'))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  const names = new Set(entries.map((entry) => entry.name))
  for (const { name, isDirectory } of entries.map((entry) => ({
    name: entry.name,
    isDirectory: entry.isDirectory(),
  }))) {
    const file = `${folder}/${name}`
    if (isDirectory) {
      problems.push(
        `${file}/: component folders hold only <state>.html fixtures and <state>.jsx React examples, not subfolders`,
      )
    } else if (name.endsWith('.html')) {
      if (!STATE_FILE_NAME.test(name)) {
        problems.push(
          `${file}: a fixture file name must be a kebab-case state name, such as no-actions.html`,
        )
        continue
      }
      const source = readFileSync(join(dir, file), 'utf8')
      const { description, html, problem } = splitFixture(source)
      if (problem) problems.push(`${file}: ${problem}`)
      fixtures.set(name.slice(0, -'.html'.length), {
        file,
        description,
        html,
        source,
      })
    } else if (name.endsWith('.jsx')) {
      if (!REACT_EXAMPLE_NAME.test(name)) {
        problems.push(
          `${file}: a React example file name must be a kebab-case state name, such as no-actions.jsx`,
        )
        continue
      }
      const html = name.replace(/\.jsx$/u, '.html')
      if (!names.has(html)) {
        problems.push(`${file}: no matching ${html} fixture beside it`)
      }
      examples.set(name.slice(0, -'.jsx'.length), {
        file,
        source: readFileSync(join(dir, file), 'utf8'),
      })
    } else {
      problems.push(
        `${file}: component folders hold only <state>.html fixtures and <state>.jsx React examples; this file would not be checked`,
      )
    }
  }
  return { record: { folder, fixtures, examples }, problems }
}

/**
 * The fixtures in `dir` (default: this workspace's folder), as
 * `[{ folder, fixtures, examples }]` sorted by folder. `fixtures` maps a state
 * name to `{ file, description, html, source }` and `examples` maps it to
 * `{ file, source }`; `source` is the whole file and `html` the markup after
 * the description comment, byte for byte. `folders` limits the read to the
 * named component folders.
 *
 * Throws one `Error` naming every malformed file when any is malformed.
 */
export function readFixtures(dir = fixturesDir, { folders } = {}) {
  const wanted = folders ? [...new Set(folders)].sort() : componentFolders(dir)
  const problems = []
  const records = []
  for (const folder of wanted) {
    if (
      !existsSync(join(dir, folder)) ||
      !statSync(join(dir, folder)).isDirectory()
    ) {
      problems.push(`${folder}/: no such folder under fixtures/`)
      continue
    }
    const read = readFolder(dir, folder)
    problems.push(...read.problems)
    records.push(read.record)
  }
  if (problems.length > 0) {
    throw new Error(
      `Cannot read ${problems.length} fixture(s):\n${problems.map((line) => `  ${line}`).join('\n')}`,
    )
  }
  return records
}

export {
  REACT_PACKAGE,
  analyseReactExample,
  checkClientOnly,
  checkOfficialFolder,
  checkReactCoverage,
  checkReactExample,
  parseReactExample,
} from './react-examples.mjs'
