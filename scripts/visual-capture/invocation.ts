/**
 * Pure decisions about how visual-capture is invoked: default revisions,
 * output directory safety, fixture and viewport overrides. No git access.
 */

import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { parseArgs, type ParseArgsConfig } from 'node:util'

import { Result, Schema } from 'effect'

import { VIEWPORT_NAMES } from './select.ts'

/** The command line could not be parsed; `message` is Node's own wording. */
export class CaptureArgumentsError extends Schema.TaggedError<CaptureArgumentsError>()(
  'CaptureArgumentsError',
  { message: Schema.String },
) {}

/** Only one of `--base` and `--head` was given. */
export class RevisionPairError extends Schema.TaggedError<RevisionPairError>()(
  'RevisionPairError',
  {},
) {
  override get message(): string {
    return '--base and --head go together: give both, or neither for the default revisions.'
  }
}

/** A `--viewport` names no viewport. */
export class UnknownViewportError extends Schema.TaggedError<UnknownViewportError>()(
  'UnknownViewportError',
  { unknown: Schema.Array(Schema.String) },
) {
  override get message(): string {
    return `Unknown --viewport ${this.unknown.join(', ')}; use ${VIEWPORT_NAMES.join(', ')}.`
  }
}

const CaptureArgs = Schema.Struct({
  base: Schema.optionalKey(Schema.String),
  head: Schema.optionalKey(Schema.String),
  out: Schema.optionalKey(Schema.String),
  fixture: Schema.Array(Schema.String),
  viewport: Schema.Array(Schema.String),
  classify: Schema.Boolean,
})

const decodeCaptureArgs = Schema.decodeUnknownResult(CaptureArgs)

const OPTIONS = {
  base: { type: 'string' },
  head: { type: 'string' },
  out: { type: 'string' },
  fixture: { type: 'string', multiple: true, default: [] },
  viewport: { type: 'string', multiple: true, default: [] },
  classify: { type: 'boolean', default: false },
} satisfies ParseArgsConfig['options']

/** Parse the command line; an unknown option is a failure. */
export function parseCaptureArgs(
  argv: ReadonlyArray<string>,
): Result.Result<typeof CaptureArgs.Type, CaptureArgumentsError> {
  const toError = (error: unknown) =>
    new CaptureArgumentsError({
      message: error instanceof Error ? error.message : String(error),
    })
  return Result.try({
    try: () =>
      parseArgs({ args: [...argv], options: OPTIONS, strict: true }).values,
    catch: toError,
  }).pipe(
    Result.flatMap((values) =>
      Result.mapError(decodeCaptureArgs(values), toError),
    ),
  )
}

/** The head value that means "a snapshot commit of the working tree". */
export const WORKING_TREE = 'working-tree'

/**
 * Choose the revisions of a run. Give both or neither; with neither, a dirty
 * tree compares HEAD with a working-tree snapshot and a clean one compares
 * HEAD~1 with HEAD.
 */
export function resolveRevisions({
  base,
  head,
  dirty,
}: {
  readonly base?: string | undefined
  readonly head?: string | undefined
  readonly dirty: boolean
}): Result.Result<
  {
    base: string
    head: string
    source: 'explicit' | 'working-tree' | 'last-commit'
  },
  RevisionPairError
> {
  if (base && head) return Result.succeed({ base, head, source: 'explicit' })
  if (base || head) return Result.fail(new RevisionPairError())
  if (dirty) {
    return Result.succeed({
      base: 'HEAD',
      head: WORKING_TREE,
      source: 'working-tree',
    })
  }
  return Result.succeed({
    base: 'HEAD~1',
    head: 'HEAD',
    source: 'last-commit',
  })
}

/** True when `path` equals `root` or is below it. No file system access. */
export function isInside(path: string, root: string): boolean {
  const rel = relative(resolve(root), resolve(path))
  const outside = rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)
  return !outside
}

/**
 * The real path of a possibly missing path: the real path of its nearest
 * existing ancestor joined with the remainder. `realpath` throws for a path
 * that does not exist.
 */
export function realPathOf(
  path: string,
  realpath: (path: string) => string,
): string {
  let current = resolve(path)
  const rest: Array<string> = []
  for (;;) {
    try {
      return join(realpath(current), ...rest)
    } catch {
      const parent = resolve(current, '..')
      if (parent === current) return resolve(path)
      rest.unshift(
        current.slice(parent.length + (parent.endsWith(sep) ? 0 : 1)),
      )
      current = parent
    }
  }
}

/** True when the output directory, by real path, is inside the repository. */
export function isOutputInsideRepo(
  out: string,
  root: string,
  realpath: (path: string) => string,
): boolean {
  return isInside(realPathOf(out, realpath), realPathOf(root, realpath))
}

/**
 * Expand --fixture requests (`<folder>` or `<folder>/<file>.html`) against the
 * head's fixture IDs. `unknown` lists requests that match nothing.
 */
export function expandFixtureRequests(
  requests: ReadonlyArray<string>,
  headFixtureIds: ReadonlyArray<string>,
) {
  const found = new Set<string>()
  const unknown: Array<string> = []
  for (const request of requests) {
    const matches = request.includes('/')
      ? headFixtureIds.filter((id) => id === request)
      : headFixtureIds.filter((id) => id.startsWith(`${request}/`))
    if (matches.length === 0) unknown.push(request)
    for (const id of matches) found.add(id)
  }
  return { fixtures: [...found].sort(), unknown }
}

/** Whether a request is `<folder>` or `<folder>/<file>.html`. */
export function isFixtureRequest(request: string): boolean {
  return /^[^/]+(\/[^/]+\.html)?$/.test(request)
}

/** The requested viewport names in canonical order; all when none requested. */
export function chooseViewports(
  requests: ReadonlyArray<string>,
): Result.Result<Array<string>, UnknownViewportError> {
  const unknown = requests.filter((name) => !VIEWPORT_NAMES.includes(name))
  if (unknown.length > 0) {
    return Result.fail(new UnknownViewportError({ unknown }))
  }
  if (requests.length === 0) return Result.succeed([...VIEWPORT_NAMES])
  return Result.succeed(
    VIEWPORT_NAMES.filter((name) => requests.includes(name)),
  )
}

/** One console line when the capture differs from the automatic selection. */
export function selectionDifference({
  automatic,
  captured,
  viewports,
}: {
  readonly automatic: ReadonlyArray<string>
  readonly captured: ReadonlyArray<string>
  readonly viewports: ReadonlyArray<string>
}): string | null {
  const auto = new Set(automatic)
  const taken = new Set(captured)
  const notCaptured = automatic.filter((id) => !taken.has(id)).length
  const added = captured.filter((id) => !auto.has(id)).length
  const narrowed = viewports.length < VIEWPORT_NAMES.length
  if (notCaptured === 0 && added === 0 && !narrowed) return null
  const parts: Array<string> = []
  if (notCaptured > 0) parts.push(`${notCaptured} not captured`)
  if (added > 0) parts.push(`${added} added`)
  const detail = parts.length > 0 ? ` (${parts.join(', ')})` : ''
  return `Selection: captured ${captured.length} fixture file(s) at ${viewports.join(', ')}, by request; the automatic selection has ${automatic.length}${detail}.`
}
