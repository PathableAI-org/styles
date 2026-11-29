/**
 * Pure decisions about how visual-capture is invoked: default revisions,
 * output directory safety, fixture and viewport overrides. No git access.
 */

import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'

import { VIEWPORT_NAMES } from './select.mjs'

const OPTIONS = {
  base: { type: 'string' },
  head: { type: 'string' },
  out: { type: 'string' },
  fixture: { type: 'string', multiple: true, default: [] },
  viewport: { type: 'string', multiple: true, default: [] },
  classify: { type: 'boolean', default: false },
}

/** Parse the command line; an unknown option throws. */
export function parseCaptureArgs(argv) {
  const { values } = parseArgs({ args: argv, options: OPTIONS, strict: true })
  return values
}

/** The head value that means "a snapshot commit of the working tree". */
export const WORKING_TREE = 'working-tree'

/**
 * Choose the revisions of a run. Give both or neither; with neither, a dirty
 * tree compares HEAD with a working-tree snapshot and a clean one compares
 * HEAD~1 with HEAD.
 */
export function resolveRevisions({ base, head, dirty }) {
  if (base && head) return { base, head, source: 'explicit' }
  if (base || head) {
    throw new Error(
      '--base and --head go together: give both, or neither for the default revisions.',
    )
  }
  if (dirty) return { base: 'HEAD', head: WORKING_TREE, source: 'working-tree' }
  return { base: 'HEAD~1', head: 'HEAD', source: 'last-commit' }
}

/** True when `path` equals `root` or is below it. No file system access. */
export function isInside(path, root) {
  const rel = relative(resolve(root), resolve(path))
  const outside = rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)
  return !outside
}

/**
 * The real path of a possibly missing path: the real path of its nearest
 * existing ancestor joined with the remainder. `realpath` throws for a path
 * that does not exist.
 */
export function realPathOf(path, realpath) {
  let current = resolve(path)
  const rest = []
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
export function isOutputInsideRepo(out, root, realpath) {
  return isInside(realPathOf(out, realpath), realPathOf(root, realpath))
}

/**
 * Expand --fixture requests (`<folder>` or `<folder>/<file>.html`) against the
 * head's fixture IDs. `unknown` lists requests that match nothing.
 */
export function expandFixtureRequests(requests, headFixtureIds) {
  const found = new Set()
  const unknown = []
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
export function isFixtureRequest(request) {
  return /^[^/]+(\/[^/]+\.html)?$/.test(request)
}

/** The requested viewport names in canonical order; all when none requested. */
export function chooseViewports(requests) {
  const unknown = requests.filter((name) => !VIEWPORT_NAMES.includes(name))
  if (unknown.length > 0) {
    throw new Error(
      `Unknown --viewport ${unknown.join(', ')}; use ${VIEWPORT_NAMES.join(', ')}.`,
    )
  }
  if (requests.length === 0) return [...VIEWPORT_NAMES]
  return VIEWPORT_NAMES.filter((name) => requests.includes(name))
}

/** One console line when the capture differs from the automatic selection. */
export function selectionDifference({ automatic, captured, viewports }) {
  const auto = new Set(automatic)
  const taken = new Set(captured)
  const notCaptured = automatic.filter((id) => !taken.has(id)).length
  const added = captured.filter((id) => !auto.has(id)).length
  const narrowed = viewports.length < VIEWPORT_NAMES.length
  if (notCaptured === 0 && added === 0 && !narrowed) return null
  const parts = []
  if (notCaptured > 0) parts.push(`${notCaptured} not captured`)
  if (added > 0) parts.push(`${added} added`)
  const detail = parts.length > 0 ? ` (${parts.join(', ')})` : ''
  return `Selection: captured ${captured.length} fixture file(s) at ${viewports.join(', ')}, by request; the automatic selection has ${automatic.length}${detail}.`
}
