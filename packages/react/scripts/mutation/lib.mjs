/**
 * Shared helpers for the React unit-test mutation check
 * (docs/testing/mutation-testing.md): units, git, and the test cases of a
 * test file. Paths are relative to packages/react unless a name says
 * `repoPath`.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

export const packageDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../..',
)
export const packagePrefix = relative(
  execFileSync('git', ['rev-parse', '--show-toplevel'], {
    cwd: packageDir,
    encoding: 'utf8',
  }).trim(),
  packageDir,
)

/** Folders under src whose children are candidate units. */
const unitParents = ['components', 'internal']

export const git = (args, options = {}) =>
  execFileSync('git', args, {
    cwd: packageDir,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    ...options,
  })

/** The content of a package-relative path at a revision, or null if absent. */
export const showAt = (ref, path) => {
  try {
    return execFileSync('git', ['show', `${ref}:${packagePrefix}/${path}`], {
      cwd: packageDir,
      maxBuffer: 256 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
  } catch {
    return null
  }
}

export const isTypeTest = (path) => /\.types\.test\.tsx?$/.test(path)
export const isRuntimeTest = (path) =>
  /\.test\.tsx?$/.test(path) && !isTypeTest(path)

const walk = (directory) =>
  readdirSync(directory).flatMap((entry) => {
    const full = join(directory, entry)
    return statSync(full).isDirectory() ? walk(full) : [full]
  })

/**
 * The units of the working tree: every folder directly under
 * src/components or src/internal whose __tests__ folder holds at least one
 * runtime test. Read from the tree at run time, never listed by hand.
 */
export const discoverUnits = () => {
  const units = []
  for (const parent of unitParents) {
    const parentDir = join(packageDir, 'src', parent)
    if (!existsSync(parentDir)) continue
    for (const name of readdirSync(parentDir).sort()) {
      const testsDir = join(parentDir, name, '__tests__')
      if (!existsSync(testsDir) || !statSync(testsDir).isDirectory()) continue
      if (walk(testsDir).some(isRuntimeTest)) units.push(`${parent}/${name}`)
    }
  }
  return units
}

export const unitSlug = (unit) => unit.replaceAll('/', '-')

/**
 * The unit a package-relative path belongs to, with whether the path is a
 * test file of the unit (anything under __tests__ other than a type test) or
 * unit source; null when the path is in no unit folder.
 */
export const classify = (path) => {
  const match = /^src\/(components|internal)\/([^/]+)\/(.+)$/.exec(path)
  if (!match) return null
  const [, parent, name, rest] = match
  const unit = `${parent}/${name}`
  if (rest.startsWith('__tests__/')) {
    return isTypeTest(rest)
      ? { unit, kind: 'type-test' }
      : { unit, kind: 'test' }
  }
  return { unit, kind: 'source' }
}

const testCallRoots = new Set(['it', 'test', 'describe'])

/** The root identifier and the property names of a callee such as it.skip. */
const calleeParts = (expression) => {
  const properties = []
  let current = expression
  while (ts.isPropertyAccessExpression(current)) {
    properties.unshift(current.name.text)
    current = current.expression
  }
  // it.each(table)(name, fn) is a call whose callee is itself a call.
  if (ts.isCallExpression(current)) {
    const inner = calleeParts(current.expression)
    return inner && { ...inner, curried: true }
  }
  return ts.isIdentifier(current)
    ? { root: current.text, properties, curried: false }
    : null
}

/**
 * The test cases of a test file, keyed by full test name: the enclosing
 * describe names and the test name joined with " > ", the way Stryker's
 * Vitest runner reports them. Each case holds its own source text, and
 * `spans` holds the start and end offset of each such call. `unresolved` is
 * true when the file has any test call whose name cannot be read statically
 * (it.each, a template with substitutions).
 *
 * @param {string} fileName
 * @param {string} text
 * @returns {{ cases: Map<string, string>, unresolved: boolean, spans: Array<[number, number]> }}
 */
export const testCases = (fileName, text) => {
  const source = ts.createSourceFile(
    fileName,
    text,
    ts.ScriptTarget.Latest,
    true,
    fileName.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
  const cases = new Map()
  const spans = []
  let unresolved = false

  const visit = (node, names, resolvable) => {
    if (ts.isCallExpression(node)) {
      const parts = calleeParts(node.expression)
      if (parts && testCallRoots.has(parts.root)) {
        const first = node.arguments[0]
        const literal =
          first &&
          (ts.isStringLiteral(first) ||
            ts.isNoSubstitutionTemplateLiteral(first))
        const dynamic = parts.curried || parts.properties.includes('each')
        const named = literal && !dynamic
        if (!named) unresolved = true
        const nextResolvable = resolvable && named
        const nextNames = named ? [...names, first.text] : names
        if (parts.root === 'describe') {
          node.arguments.forEach((argument) =>
            visit(argument, nextNames, nextResolvable),
          )
        } else if (nextResolvable) {
          const key = nextNames.join(' > ')
          cases.set(key, `${cases.get(key) ?? ''}${node.getText(source)}\n`)
          spans.push([node.getStart(source), node.getEnd()])
        }
        return
      }
    }
    ts.forEachChild(node, (child) => visit(child, names, resolvable))
  }
  visit(source, [], true)
  return { cases, unresolved, spans }
}

/**
 * The text of a test file outside its resolvable test-case calls, whitespace
 * collapsed: helpers, fixtures, hooks, mocks, describe-level code and every
 * it.each or other call whose name is not readable statically stay in it.
 */
export const sharedText = (fileName, text) => {
  const { spans } = testCases(fileName, text)
  let out = ''
  let at = 0
  for (const [start, end] of [...spans].sort((a, b) => a[0] - b[0])) {
    out += `${text.slice(at, start)} `
    at = end
  }
  return `${out}${text.slice(at)}`.replace(/\s+/g, ' ').trim()
}

/**
 * Whether a head test case is added, changed or unchanged against the base
 * text of its file (null when the file is absent at the base).
 */
export const classifyAgainst = (fileName, name, baseText, headText) => {
  if (baseText === null) return 'added'
  if (sharedText(fileName, baseText) !== sharedText(fileName, headText))
    return 'changed'
  const head = testCases(fileName, headText)
  const base = testCases(fileName, baseText)
  // A name the static parse does not know is generated by it.each when the
  // file has such calls, and its text is then in the unchanged shared text.
  // In a file without them, the name failed to match: count it as changed.
  if (!head.cases.has(name)) return head.unresolved ? 'unchanged' : 'changed'
  if (!base.cases.has(name)) return 'added'
  return head.cases.get(name) === base.cases.get(name) ? 'unchanged' : 'changed'
}
