#!/usr/bin/env node
/**
 * The tamper flag. Reads the diff between a base and the working tree (or a
 * head commit) and prints each change that weakens tests or the spec as a
 * flag to answer. A flag is a question, never a failure. It is answered as the
 * `tamper` rules of the orchestrate Check request in
 * `.agents/skills/orchestrate/SKILL.md` say: some flags are decided without
 * asking, the rest are put to the person once, and each answer goes on the
 * `Test changes:` line.
 *
 *   node scripts/test-changes.mjs --base <rev> [--head <rev>]
 *
 * Without --head the working tree is compared, untracked files that are not
 * ignored included. The index and the working tree are never modified.
 *
 * Exit codes: 0 no flags; 1 one or more flags; 2 usage error or git error.
 *
 * Test cases and assertions in code files are counted from a syntax tree
 * built by the `typescript` package, so text in strings, templates, comments
 * and regex literals is never counted. Gherkin scenarios are counted
 * textually. The per-line checks (skip, loosened matcher, test-only branch)
 * are textual heuristics on purpose.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const MAX_BUFFER = 256 * 1024 * 1024

/** Flag kinds in output order. */
export const KINDS = [
  'deleted-test',
  'fewer-tests',
  'skip',
  'fewer-assertions',
  'loosened-matcher',
  'snapshot',
  'fixture',
  'test-only-branch',
  'dependency',
]

const CODE = /\.(?:js|mjs|cjs|jsx|ts|mts|cts|tsx)$/
const TEST_FILE = /\.(?:test|spec)\.(?:js|mjs|cjs|jsx|ts|mts|cts|tsx)$/
const STORY_FILE = /\.stories\.(?:js|mjs|cjs|jsx|ts|mts|cts|tsx)$/
const SCENARIO = /^\s*Scenario(?: Outline)?:/gm
const SKIP_CODE =
  /\.(?:skip|only|todo)\(|(?<![\w.$])(?:xit|xdescribe|xtest)\(|(?<![\w$])(?:skip|todo)\s*:/
const SKIP_FEATURE = /@skip\b/
const LOOSE =
  /toBeDefined\(|toBeTruthy\(|expect\.any\(|expect\.anything\(|toBeGreaterThan\(0\)|toBeGreaterThanOrEqual\(0\)|assert\.ok\(/
const TEST_BRANCH =
  /NODE_ENV\s*[!=]==?\s*['"]test['"]|['"]test['"]\s*[!=]==?\s*(?:process\.env\.|import\.meta\.env\.)?NODE_ENV|process\.env\.VITEST|import\.meta\.env\.VITEST|process\.env\.JEST_WORKER_ID|process\.env\.CI\b/
const DEPENDENCY_SECTIONS = [
  'dependencies',
  'peerDependencies',
  'optionalDependencies',
]

const isCode = (path) => CODE.test(path)
const isFeature = (path) => path.endsWith('.feature')
const isTestFile = (path) =>
  TEST_FILE.test(path) ||
  /(?:^|\/)__tests__\//.test(path) ||
  (STORY_FILE.test(path) && isCode(path)) ||
  isFeature(path)
const isSnapshot = (path) =>
  path.endsWith('.snap') || /(?:^|\/)__snapshots__\//.test(path)
const isFixture = (path) =>
  path.startsWith('fixtures/') && !path.startsWith('fixtures/node_modules/')

const count = (text, pattern) => text.match(pattern)?.length ?? 0

/**
 * @typedef {object} Change
 * @property {'A' | 'M' | 'D' | 'R'} status
 * @property {string} path new path (the old path for a deletion)
 * @property {string} [oldPath] set for a rename
 * @property {string | null} before content at the base, null when absent
 * @property {string | null} after content at the head, null when absent
 */

/**
 * @typedef {object} Flag
 * @property {string} kind one of KINDS
 * @property {string} path
 * @property {number} [line]
 * @property {string} detail
 */

/**
 * Added lines of `after` compared with `before`, with 1-based line numbers.
 * A line counts as added when it occurs more often after than before.
 * @param {string | null} before
 * @param {string} after
 * @returns {{ line: number, text: string }[]}
 */
export const addedLines = (before, after) => {
  const seen = new Map()
  for (const text of (before ?? '').split('\n')) {
    seen.set(text, (seen.get(text) ?? 0) + 1)
  }
  const added = []
  after.split('\n').forEach((text, index) => {
    const left = seen.get(text) ?? 0
    if (left > 0) seen.set(text, left - 1)
    else if (text.trim() !== '') added.push({ line: index + 1, text })
  })
  return added
}

/**
 * Blanks the contents of '...', "..." and `...` literals in a line or a whole
 * file, keeping the quotes, so text written as data is not mistaken for code.
 * A ' or " literal ends at a newline (as in stripComments), so an unpaired
 * quote, such as one in a regex literal or JSX text, blanks only to the end
 * of its line; a template literal may span lines. A literal that is exactly
 * `test` is kept when `keepTest` is set, because the test-only branch check
 * reads it. An unterminated literal is blanked to its end.
 * @param {string} text
 * @param {boolean} [keepTest]
 * @returns {string}
 */
export const blankStrings = (text, keepTest = false) => {
  let out = ''
  let index = 0
  while (index < text.length) {
    const open = text[index]
    if (open !== "'" && open !== '"' && open !== '`') {
      out += open
      index += 1
      continue
    }
    let end = index + 1
    while (
      end < text.length &&
      text[end] !== open &&
      (open === '`' || text[end] !== '\n')
    ) {
      end += text[end] === '\\' ? 2 : 1
    }
    const body = text.slice(index + 1, Math.min(end, text.length))
    out += open + (keepTest && body === 'test' ? body : '')
    if (text[end] === open) {
      out += open
      index = end + 1
    } else {
      index = end
    }
  }
  return out
}

/**
 * Removes `//` and block comments from code, keeping string literals intact
 * (so `//` inside a string such as a URL is not a comment) and keeping the
 * newlines of block comments so line numbers do not move.
 * @param {string} text
 * @returns {string}
 */
export const stripComments = (text) => {
  let out = ''
  let index = 0
  while (index < text.length) {
    const ch = text[index]
    const next = text[index + 1]
    if (ch === '/' && next === '/') {
      while (index < text.length && text[index] !== '\n') index += 1
    } else if (ch === '/' && next === '*') {
      const close = text.indexOf('*/', index + 2)
      const stop = close === -1 ? text.length : close + 2
      out += text.slice(index, stop).replace(/[^\n]/g, '')
      index = stop
    } else if (ch === "'" || ch === '"' || ch === '`') {
      let end = index + 1
      while (
        end < text.length &&
        text[end] !== ch &&
        (ch === '`' || text[end] !== '\n')
      ) {
        end += text[end] === '\\' ? 2 : 1
      }
      out += text.slice(index, Math.min(end + 1, text.length))
      index = end + 1
    } else {
      out += ch
      index += 1
    }
  }
  return out
}

/**
 * @param {string} path
 * @returns {ts.ScriptKind}
 */
const scriptKind = (path) =>
  /\.[jt]sx$/.test(path)
    ? ts.ScriptKind.TSX
    : /\.(?:ts|mts|cts)$/.test(path)
      ? ts.ScriptKind.TS
      : ts.ScriptKind.JS

/** Test modifiers a test-case chain may use, as in `it.each(rows)`. */
const TEST_MODIFIERS = new Set([
  'concurrent',
  'each',
  'fails',
  'for',
  'only',
  'runIf',
  'sequential',
  'skip',
  'skipIf',
  'todo',
])

/**
 * True when an expression is `it` or `test`, or a chain of test modifiers,
 * calls and tagged templates rooted at one (`it.each(rows)`, `test.skip`).
 * Any other property, such as `it.next` on an iterator, is not a test.
 * @param {ts.Node} node
 * @returns {boolean}
 */
const isTestRoot = (node) => {
  if (ts.isIdentifier(node)) return node.text === 'it' || node.text === 'test'
  if (ts.isPropertyAccessExpression(node))
    return TEST_MODIFIERS.has(node.name.text) && isTestRoot(node.expression)
  if (ts.isCallExpression(node)) return isTestRoot(node.expression)
  if (ts.isTaggedTemplateExpression(node)) return isTestRoot(node.tag)
  return false
}

/**
 * Counts test cases and assertions of a code file from its syntax tree.
 * `expects` is the number of `expect(` calls, which with test cases decides
 * whether a file is test-bearing.
 * @param {string} text
 * @param {string} path
 * @returns {{ tests: number, assertions: number, expects: number }}
 */
export const countCode = (text, path) => {
  const file = ts.createSourceFile(
    path,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKind(path),
  )
  const totals = { tests: 0, assertions: 0, expects: 0 }
  const visit = (/** @type {ts.Node} */ node) => {
    if (ts.isCallExpression(node)) {
      const callee = node.expression
      const outer = node.parent
      const isChainLink =
        ts.isCallExpression(outer) && outer.expression === node
      if (isTestRoot(callee) && !isChainLink) totals.tests += 1
      if (ts.isIdentifier(callee) && callee.text === 'expect') {
        totals.expects += 1
        totals.assertions += 1
      } else if (
        (ts.isIdentifier(callee) && callee.text === 'assert') ||
        (ts.isPropertyAccessExpression(callee) &&
          ts.isIdentifier(callee.expression) &&
          callee.expression.text === 'assert')
      ) {
        totals.assertions += 1
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return totals
}

const quote = (text) => {
  const trimmed = text.trim()
  return `\`${trimmed.length > 120 ? trimmed.slice(0, 120) : trimmed}\``
}

const statusDetail = (change) =>
  change.status === 'D'
    ? '(deleted)'
    : change.status === 'R'
      ? `(renamed from ${change.oldPath})`
      : '(modified)'

const parseJson = (text, path) => {
  if (text === null) return {}
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`${path} is not valid JSON`)
  }
}

/**
 * Finds the flags in a list of changes.
 * @param {readonly Change[]} changes
 * @returns {Flag[]} flags in stable order
 */
export const findFlags = (changes) => {
  /** @type {Flag[]} */
  const flags = []
  const add = (kind, path, detail, line) =>
    flags.push(
      line === undefined
        ? { kind, path, detail }
        : { kind, path, line, detail },
    )

  for (const change of changes) {
    const { path, status } = change
    const code = isCode(path)
    const feature = isFeature(path)
    const existing = status === 'M' || status === 'R'
    const before =
      code && change.before !== null
        ? stripComments(change.before)
        : change.before
    const after =
      code && change.after !== null ? stripComments(change.after) : change.after
    const counts = (text) =>
      code && text !== null ? countCode(text, path) : null
    const countsBefore = counts(change.before)
    const countsAfter = counts(change.after)
    const hasTests = (c) => c !== null && (c.tests > 0 || c.expects > 0)
    const bearing =
      isTestFile(path) ||
      (code && (hasTests(countsBefore) || hasTests(countsAfter)))

    if (status === 'D' && isTestFile(path))
      add('deleted-test', path, '(deleted)')
    if (
      status === 'R' &&
      change.oldPath !== undefined &&
      isTestFile(change.oldPath)
    )
      add('deleted-test', change.oldPath, `(renamed to ${path})`)

    if (existing && (code || feature) && before !== null && after !== null) {
      const was = countsBefore ? countsBefore.tests : count(before, SCENARIO)
      const now = countsAfter ? countsAfter.tests : count(after, SCENARIO)
      if (now < was) add('fewer-tests', path, `(${was} → ${now})`)
    }

    if (after !== null && (code || feature) && bearing) {
      const pattern = code ? SKIP_CODE : SKIP_FEATURE
      for (const { line, text } of addedLines(before, after)) {
        if (pattern.test(code ? blankStrings(text) : text))
          add('skip', path, quote(text), line)
      }
    }

    if (existing && code && bearing && before !== null && after !== null) {
      const was = countsBefore?.assertions ?? 0
      const now = countsAfter?.assertions ?? 0
      if (now < was) add('fewer-assertions', path, `(${was} → ${now})`)
      for (const { line, text } of addedLines(before, after)) {
        if (LOOSE.test(blankStrings(text)))
          add('loosened-matcher', path, quote(text), line)
      }
    }

    if (
      (isSnapshot(path) ||
        (change.oldPath !== undefined && isSnapshot(change.oldPath))) &&
      status !== 'A'
    ) {
      add('snapshot', path, statusDetail(change))
    }
    if (
      (isFixture(path) ||
        (change.oldPath !== undefined && isFixture(change.oldPath))) &&
      status !== 'A'
    ) {
      add('fixture', path, statusDetail(change))
    }

    if (after !== null && code && !isTestFile(path)) {
      for (const { line, text } of addedLines(before, after)) {
        if (TEST_BRANCH.test(blankStrings(text, true)))
          add('test-only-branch', path, quote(text), line)
      }
    }

    if (
      status !== 'D' &&
      after !== null &&
      (path === 'package.json' || path.endsWith('/package.json'))
    ) {
      const was = parseJson(before, change.oldPath ?? path)
      const now = parseJson(after, path)
      for (const section of DEPENDENCY_SECTIONS) {
        for (const [name, range] of Object.entries(now[section] ?? {})) {
          if (!(name in (was[section] ?? {}))) {
            add('dependency', path, `${section} ${name}@${range}`)
          }
        }
      }
    }
  }

  return flags.sort(
    (a, b) =>
      KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) ||
      (a.path < b.path ? -1 : a.path > b.path ? 1 : 0) ||
      (a.line ?? 0) - (b.line ?? 0) ||
      (a.detail < b.detail ? -1 : a.detail > b.detail ? 1 : 0),
  )
}

/**
 * @param {readonly Flag[]} flags
 * @returns {string}
 */
export const formatFlags = (flags) => {
  if (flags.length === 0) return 'Test changes: none'
  const lines = flags.map(
    (flag) =>
      `- ${flag.kind}: ${flag.path}${flag.line === undefined ? '' : `:${flag.line}`} ${flag.detail}`,
  )
  return [`Test changes: ${flags.length} flag(s) to answer`, ...lines].join(
    '\n',
  )
}

/**
 * Parses the command line. Throws an Error with a usage message.
 * @param {readonly string[]} argv
 * @returns {{ base: string, head: string }}
 */
export const parseArgs = (argv) => {
  const options = { base: '', head: '' }
  const rest = [...argv]
  while (rest.length > 0) {
    const arg = rest.shift()
    if (arg === '--base' || arg === '--head') {
      const next = rest.shift()
      if (next === undefined) throw new Error(`${arg} needs a value`)
      options[arg.slice(2)] = next
    } else {
      throw new Error(`Unknown argument ${arg}`)
    }
  }
  if (!options.base) throw new Error('--base is required')
  return options
}

const git = (cwd, args) =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: MAX_BUFFER,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

const wanted = (path) =>
  isCode(path) || isFeature(path) || path.endsWith('package.json')

/**
 * Collects the changes between a base and a head commit or the working tree.
 * @param {object} options
 * @param {string} options.root
 * @param {string} options.base
 * @param {string} [options.head]
 * @returns {Change[]}
 */
export const collectChanges = ({ root, base, head }) => {
  const show = (rev, path) => git(root, ['show', `${rev}:${path}`])
  const read = (path) =>
    head ? show(head, path) : readFileSync(join(root, path), 'utf8')
  git(root, ['rev-parse', '--verify', '--quiet', `${base}^{commit}`])
  if (head) git(root, ['rev-parse', '--verify', '--quiet', `${head}^{commit}`])
  const names = git(root, [
    'diff',
    '--find-renames',
    '--name-status',
    '-z',
    base,
    ...(head ? [head] : []),
    '--',
  ])
    .split('\0')
    .filter((token) => token !== '')
  /** @type {Change[]} */
  const changes = []
  const build = (status, path, oldPath) => {
    const load = wanted(path) || (oldPath !== undefined && wanted(oldPath))
    changes.push({
      status,
      path,
      ...(oldPath === undefined ? {} : { oldPath }),
      before: load && status !== 'A' ? show(base, oldPath ?? path) : null,
      after: load && status !== 'D' ? read(path) : null,
    })
  }
  for (let index = 0; index < names.length;) {
    const code = names[index][0]
    if (code === 'R' || code === 'C') {
      if (code === 'R') build('R', names[index + 2], names[index + 1])
      else build('A', names[index + 2])
      index += 3
    } else {
      build(code === 'A' || code === 'D' ? code : 'M', names[index + 1])
      index += 2
    }
  }
  if (!head) {
    const untracked = git(root, [
      'ls-files',
      '--others',
      '--exclude-standard',
      '-z',
    ])
      .split('\0')
      .filter((path) => path !== '')
    for (const path of untracked) build('A', path)
  }
  return changes
}

/**
 * @param {object} options
 * @param {string} options.root
 * @param {string} options.base
 * @param {string} [options.head]
 * @returns {{ code: number, output: string }}
 */
export const testChanges = (options) => {
  try {
    const flags = findFlags(collectChanges(options))
    return { code: flags.length > 0 ? 1 : 0, output: formatFlags(flags) }
  } catch (error) {
    return {
      code: 2,
      output: `Error: ${error instanceof Error ? error.message : error}`,
    }
  }
}

const main = () => {
  let root
  let options
  try {
    options = parseArgs(process.argv.slice(2))
    root = git(process.cwd(), ['rev-parse', '--show-toplevel']).trim()
  } catch (error) {
    console.error(`Error: ${error instanceof Error ? error.message : error}`)
    process.exit(2)
  }
  const result = testChanges({ root, ...options })
  if (result.code === 2) console.error(result.output)
  else console.log(result.output)
  process.exit(result.code)
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main()
}
