#!/usr/bin/env node
/**
 * The tamper flag. Reads the diff between a base and the working tree (or a
 * head commit) and prints each change that weakens tests or the spec as a
 * flag to answer. A flag is a question, never a failure. It is answered as the
 * `tamper` rules of the orchestrate Check request in
 * `.agents/skills/orchestrate/SKILL.md` say, which decide some flags without
 * asking and put others to the person; each answer goes on the
 * `Test changes:` line.
 *
 *   node scripts/test-changes.ts --base <rev> [--head <rev>]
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
import { fileURLToPath } from 'node:url'

import { NodeRuntime, NodeServices } from '@effect/platform-node'
import { Git, GitCommandError, GitProcessError } from '@pathableai/tooling/git'
import {
  Cause,
  Console,
  Effect,
  FileSystem,
  Layer,
  Logger,
  Option,
  Path,
  Runtime,
  Schema,
  Stdio,
} from 'effect'
import { Argument, CliConfig, Command } from 'effect/cli'
import ts from 'typescript'

/** Flag kinds in output order. */
const KINDS = [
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

const isCode = (path: string) => CODE.test(path)
const isFeature = (path: string) => path.endsWith('.feature')
const isTestFile = (path: string) =>
  TEST_FILE.test(path) ||
  /(?:^|\/)__tests__\//.test(path) ||
  (STORY_FILE.test(path) && isCode(path)) ||
  isFeature(path)
const isSnapshot = (path: string) =>
  path.endsWith('.snap') || /(?:^|\/)__snapshots__\//.test(path)
const isFixture = (path: string) =>
  path.startsWith('fixtures/') && !path.startsWith('fixtures/node_modules/')

const count = (text: string, pattern: RegExp) =>
  text.match(pattern)?.length ?? 0

/** One changed file between the base and the head. */
export interface Change {
  readonly status: 'A' | 'M' | 'D' | 'R'
  /** The new path; the old path for a deletion. */
  readonly path: string
  /** Set for a rename. */
  readonly oldPath?: string
  /** Content at the base, null when absent or not read. */
  readonly before: string | null
  /** Content at the head, null when absent or not read. */
  readonly after: string | null
}

/** One change to answer. */
export interface Flag {
  readonly kind: (typeof KINDS)[number]
  readonly path: string
  readonly line?: number
  readonly detail: string
}

/**
 * Added lines of `after` compared with `before`, with 1-based line numbers.
 * A line counts as added when it occurs more often after than before.
 */
const addedLines = (before: string | null, after: string) => {
  const seen = new Map<string, number>()
  for (const text of (before ?? '').split('\n')) {
    seen.set(text, (seen.get(text) ?? 0) + 1)
  }
  const added: Array<{ line: number; text: string }> = []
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
 */
const blankStrings = (text: string, keepTest = false): string => {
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
 */
export const stripComments = (text: string): string => {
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

const scriptKind = (path: string): ts.ScriptKind =>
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
 */
const isTestRoot = (node: ts.Node): boolean => {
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
 */
const countCode = (text: string, path: string) => {
  const file = ts.createSourceFile(
    path,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKind(path),
  )
  const totals = { tests: 0, assertions: 0, expects: 0 }
  const visit = (node: ts.Node) => {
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

const quote = (text: string) => {
  const trimmed = text.trim()
  return `\`${trimmed.length > 120 ? trimmed.slice(0, 120) : trimmed}\``
}

const statusDetail = (change: Change) =>
  change.status === 'D'
    ? '(deleted)'
    : change.status === 'R'
      ? `(renamed from ${change.oldPath})`
      : '(modified)'

/** A `package.json` on either side of the diff does not parse. */
export class InvalidJsonError extends Schema.TaggedError<InvalidJsonError>()(
  'InvalidJsonError',
  { path: Schema.String },
) {
  override get message(): string {
    return `${this.path} is not valid JSON`
  }
}

/** The changes could not be scanned for flags. */
export class FlagScanError extends Schema.TaggedError<FlagScanError>()(
  'FlagScanError',
  { message: Schema.String },
) {}

const decodeJson = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Unknown),
)

const parseJson = (text: string | null, path: string): unknown => {
  if (text === null) return {}
  const parsed = decodeJson(text)
  if (Option.isNone(parsed)) throw new InvalidJsonError({ path })
  return parsed.value
}

/**
 * The `section` of a parsed `package.json`, or an empty object. It fails for a
 * `null` file, with the words of the `TypeError` reading it would throw.
 */
const sectionOf = (manifest: unknown, section: string): unknown => {
  if (manifest === null) {
    throw new FlagScanError({
      message: `Cannot read properties of null (reading '${section}')`,
    })
  }
  const value: unknown = Object.getOwnPropertyDescriptor(
    Object(manifest),
    section,
  )?.value
  return value ?? {}
}

/** `name in previous`, failing in words when `previous` is not an object. */
const has = (previous: unknown, name: string): boolean => {
  if (typeof previous !== 'object' || previous === null) {
    throw new FlagScanError({
      message: `Cannot use 'in' operator to search for '${name}' in ${String(previous)}`,
    })
  }
  return name in previous
}

const scan = (changes: ReadonlyArray<Change>): Array<Flag> => {
  const flags: Array<Flag> = []
  const add = (
    kind: Flag['kind'],
    path: string,
    detail: string,
    line?: number,
  ) =>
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
    const counts = (text: string | null) =>
      code && text !== null ? countCode(text, path) : null
    const countsBefore = counts(change.before)
    const countsAfter = counts(change.after)
    const hasTests = (c: ReturnType<typeof counts>) =>
      c !== null && (c.tests > 0 || c.expects > 0)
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
        const added = sectionOf(now, section)
        // A number or boolean has no entries.
        const entries: Array<[string, unknown]> =
          added !== null &&
          (typeof added === 'object' || typeof added === 'string')
            ? Object.entries(added)
            : []
        for (const [name, range] of entries) {
          if (!has(sectionOf(was, section), name)) {
            add('dependency', path, `${section} ${name}@${String(range)}`)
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

/** Finds the flags in a list of changes, in stable order. */
export const findFlags = (changes: ReadonlyArray<Change>) =>
  Effect.try({
    try: () => scan(changes),
    catch: (cause) =>
      Schema.is(InvalidJsonError)(cause)
        ? cause
        : new FlagScanError({
            message: cause instanceof Error ? cause.message : String(cause),
          }),
  })

/** The report printed for `flags`. */
export const formatFlags = (flags: ReadonlyArray<Flag>): string => {
  if (flags.length === 0) return 'Test changes: none'
  const lines = flags.map(
    (flag) =>
      `- ${flag.kind}: ${flag.path}${flag.line === undefined ? '' : `:${flag.line}`} ${flag.detail}`,
  )
  return [`Test changes: ${flags.length} flag(s) to answer`, ...lines].join(
    '\n',
  )
}

/** The command line is not one the program accepts. */
export class UsageError extends Schema.TaggedError<UsageError>()('UsageError', {
  message: Schema.String,
}) {}

/** A file of the working tree could not be read. */
export class WorkingTreeError extends Schema.TaggedError<WorkingTreeError>()(
  'WorkingTreeError',
  { message: Schema.String },
) {}

/** `git` wrote something other than what the command is documented to write. */
export class GitOutputError extends Schema.TaggedError<GitOutputError>()(
  'GitOutputError',
  { message: Schema.String },
) {}

const Options = Schema.Struct({
  base: Schema.NonEmptyString,
  // Empty when the working tree is compared.
  head: Schema.String,
})

/**
 * Parses the command line. `--base` and `--head` each take the next argument,
 * whatever it looks like, and the last of a repeated one wins.
 */
export const parseArgs = Effect.fnUntraced(function* (
  argv: ReadonlyArray<string>,
) {
  const options = { base: '', head: '' }
  const rest = [...argv]
  while (rest.length > 0) {
    const arg = rest.shift()
    if (arg === '--base' || arg === '--head') {
      const next = rest.shift()
      if (next === undefined) {
        return yield* new UsageError({ message: `${arg} needs a value` })
      }
      options[arg === '--base' ? 'base' : 'head'] = next
    } else {
      return yield* new UsageError({ message: `Unknown argument ${arg}` })
    }
  }
  return yield* Schema.decodeEffect(Options)(options).pipe(
    Effect.mapError(() => new UsageError({ message: '--base is required' })),
  )
})

// The most one git command may write to either stream.
const MAX_BUFFER = 256 * 1024 * 1024

const SystemCause = Schema.Struct({
  reason: Schema.Struct({
    cause: Schema.Struct({ code: Schema.String }),
  }),
})

const FileCause = Schema.Struct({
  reason: Schema.Struct({
    cause: Schema.Struct({ message: Schema.String }),
  }),
})

const spawnFailure = (cwd: string, args: ReadonlyArray<string>, code: string) =>
  new GitProcessError({ cwd, args, cause: `spawnSync git ${code}` })

/** Runs `git` and returns its stdout, a leading byte order mark included. */
const git = Effect.fnUntraced(function* (
  cwd: string,
  args: ReadonlyArray<string>,
) {
  const service = yield* Git
  const { stdout, stderr, exitCode } = yield* service.capture(cwd, args).pipe(
    Effect.mapError((error) =>
      Option.match(
        Schema.decodeUnknownOption(SystemCause)(
          error._tag === 'GitProcessError' ? error.cause : error,
        ),
        {
          onNone: () => error,
          onSome: ({ reason }) => spawnFailure(cwd, args, reason.cause.code),
        },
      ),
    ),
  )
  if (stdout.length > MAX_BUFFER || Buffer.byteLength(stderr) > MAX_BUFFER) {
    return yield* spawnFailure(cwd, args, 'ENOBUFS')
  }
  if (exitCode !== 0) {
    return yield* new GitCommandError({ cwd, args, exitCode, stderr })
  }
  // Not `Git.run`: its decoder drops a byte order mark, which a file's content
  // keeps.
  return yield* Effect.try({
    try: () => Buffer.from(stdout).toString('utf8'),
    catch: (cause) => new GitOutputError({ message: String(cause) }),
  })
})

const readWorkingFile = Effect.fnUntraced(function* (file: string) {
  const fs = yield* FileSystem.FileSystem
  const bytes = yield* fs.readFile(file).pipe(
    Effect.mapError(
      (error) =>
        new WorkingTreeError({
          message: Option.match(Schema.decodeUnknownOption(FileCause)(error), {
            onNone: () => error.message,
            onSome: ({ reason }) => reason.cause.message,
          }),
        }),
    ),
  )
  // Not `readFileString`: it drops a byte order mark, and the base side of the
  // diff keeps one.
  return yield* Effect.try({
    try: () => Buffer.from(bytes).toString('utf8'),
    catch: (cause) =>
      new WorkingTreeError({
        message: cause instanceof Error ? cause.message : String(cause),
      }),
  })
})

const wanted = (path: string) =>
  isCode(path) || isFeature(path) || path.endsWith('package.json')

/** The fields of `-z` output. */
const nulFields = (output: string) =>
  Schema.decodeEffect(Schema.Array(Schema.NonEmptyString))(
    output.split('\0').filter((field) => field !== ''),
  )

// A status letter, with a similarity score for a rename or copy.
const StatusField = Schema.String.check(Schema.isPattern(/^[A-Z]\d*$/u))

/** What to compare: a base with a head commit, or with the working tree. */
export interface Comparison {
  readonly root: string
  readonly base: string
  readonly head?: string
}

/** Collects the changes a comparison covers. */
const collectChanges = Effect.fnUntraced(function* ({
  root,
  base,
  head,
}: Comparison) {
  const path = yield* Path.Path
  const show = (rev: string, file: string) =>
    git(root, ['show', `${rev}:${file}`])
  const read = (file: string) =>
    head ? show(head, file) : readWorkingFile(path.join(root, file))
  yield* git(root, ['rev-parse', '--verify', '--quiet', `${base}^{commit}`])
  if (head) {
    yield* git(root, ['rev-parse', '--verify', '--quiet', `${head}^{commit}`])
  }
  const names = yield* nulFields(
    yield* git(root, [
      'diff',
      '--find-renames',
      '--name-status',
      '-z',
      base,
      ...(head ? [head] : []),
      '--',
    ]),
  )
  const changes: Array<Change> = []
  const build = Effect.fnUntraced(function* (
    status: Change['status'],
    file: string,
    oldPath?: string,
  ) {
    const load = wanted(file) || (oldPath !== undefined && wanted(oldPath))
    changes.push({
      status,
      path: file,
      ...(oldPath === undefined ? {} : { oldPath }),
      before:
        load && status !== 'A' ? yield* show(base, oldPath ?? file) : null,
      after: load && status !== 'D' ? yield* read(file) : null,
    })
  })
  const field = (index: number) =>
    Schema.decodeUnknownEffect(Schema.NonEmptyString)(names[index])
  for (let index = 0; index < names.length;) {
    const status = yield* Schema.decodeUnknownEffect(StatusField)(names[index])
    const code = status[0]
    if (code === 'R' || code === 'C') {
      if (code === 'R') {
        yield* build('R', yield* field(index + 2), yield* field(index + 1))
      } else {
        yield* build('A', yield* field(index + 2))
      }
      index += 3
    } else {
      yield* build(
        code === 'A' || code === 'D' ? code : 'M',
        yield* field(index + 1),
      )
      index += 2
    }
  }
  if (!head) {
    const untracked = yield* nulFields(
      yield* git(root, ['ls-files', '--others', '--exclude-standard', '-z']),
    )
    for (const file of untracked) yield* build('A', file)
  }
  return changes
})

/** The text of a failure, as it follows `Error: ` on standard error. */
const failureText = (
  error:
    | Effect.Error<ReturnType<typeof collectChanges>>
    | Effect.Error<ReturnType<typeof findFlags>>
    | UsageError,
): string => {
  switch (error._tag) {
    // These two keep the wording of `execFileSync`.
    case 'GitCommandError':
      return `Command failed: git ${error.args.join(' ')}${error.stderr === '' ? '' : `\n${error.stderr}`}`
    case 'GitProcessError':
      return String(error.cause)
    default:
      return error.message
  }
}

/** The exit code and the report, or the failure, of one comparison. */
export const testChanges = (options: Comparison) =>
  collectChanges(options).pipe(
    Effect.flatMap(findFlags),
    Effect.map((flags) => ({
      code: flags.length > 0 ? (1 as const) : (0 as const),
      output: formatFlags(flags),
    })),
    Effect.catch((error) =>
      Effect.succeed({
        code: 2 as const,
        output: `Error: ${failureText(error)}`,
      }),
    ),
  )

/** Ends the program with a code after its output is written. */
class ExitStatus extends Schema.TaggedError<ExitStatus>()('ExitStatus', {
  code: Schema.Literals([1, 2]),
}) {
  readonly [Runtime.errorReported] = false
  get [Runtime.errorExitCode](): number {
    return this.code
  }
}

const Report = Schema.String.check(Schema.isStartingWith('Test changes: '))

const run = Effect.fnUntraced(function* (argv: ReadonlyArray<string>) {
  const options = yield* parseArgs(argv)
  const path = yield* Path.Path
  const root = yield* Schema.decodeEffect(Schema.Trim)(
    yield* git(path.resolve('.'), ['rev-parse', '--show-toplevel']),
  )
  return yield* testChanges({ root, ...options })
})

// The operands are taken whole and read by `parseArgs`: `Flag` definitions
// would accept forms such as `--base=x` and word the errors differently.
const command = Command.make(
  'test-changes',
  { argv: Argument.String('argument').pipe(Argument.variadic()) },
  ({ argv }) =>
    Effect.gen(function* () {
      const result = yield* run(argv).pipe(
        Effect.catch((error) =>
          Effect.succeed({
            code: 2 as const,
            output: `Error: ${failureText(error)}`,
          }),
        ),
        // A defect must not exit with 1, which means flags to answer.
        Effect.catchDefect((defect) =>
          Effect.succeed({
            code: 2 as const,
            output: `Error: ${defect instanceof Error ? defect.message : String(defect)}`,
          }),
        ),
      )
      if (result.code === 2) yield* Console.error(result.output)
      else {
        yield* Console.log(yield* Schema.encodeEffect(Report)(result.output))
      }
      if (result.code !== 0) {
        return yield* new ExitStatus({ code: result.code })
      }
    }),
)

// After `--` every argument is an operand, so `effect/cli` reads none as a flag.
const program = Effect.gen(function* () {
  const stdio = yield* Stdio.Stdio
  const argv = yield* stdio.args
  yield* Command.runWith(command, { version: '1.0.0' })(['--', ...argv])
}).pipe(Effect.provide(CliConfig.layer({ builtIns: [] })))

// Errors that are not already reported go to standard error.
const main = program.pipe(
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
