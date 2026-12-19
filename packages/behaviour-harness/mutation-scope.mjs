/**
 * The mutation-testing plan. The `Mutation testing` workflow
 * (.github/workflows/mutation-testing.yml) asks this module what to mutate and
 * how to split it across parallel jobs, and only applies the answer.
 *
 * - `skip`: a pull request changes no behaviour code (the modules the declared
 *   targets name) and no oracle path (`oracle.mjs`).
 * - `full`: a pull request changes an oracle path, or the event is the weekly
 *   schedule or a manual dispatch. Every behaviour-code file is mutated.
 * - `scoped`: a pull request changes behaviour code and no oracle path. Only
 *   the lines it changes are mutated.
 *
 * Each shard is `{ mutate, mutators, mutants }`: the Stryker `mutate` patterns
 * (a whole file, or `path:start-end`, the 1-based inclusive line range), a
 * group of mutator names, balanced by mutant count, and the mutants it holds,
 * never more than `MAX_MUTANTS_PER_SHARD`. The plan's own `mutate` is the
 * run's patterns: the whole behaviour code for a full run, the changed ranges
 * for a scoped one. Splitting by mutator name keeps every mutant. A mutator
 * with more mutants than the cap is split into shards of its own that each
 * carry only it and line ranges cut where none of its mutants crosses: Stryker
 * keeps a mutant only when its node lies wholly inside a `mutate` range, so
 * such a cut drops none. A scoped run keeps only the mutants wholly inside a
 * changed range and is a skip when there are none.
 *
 * Run as `node mutation-scope.mjs <changed-files.json> <diff-file> <event>` it
 * prints the plan as JSON. The first file holds the paths, or the
 * `{ filename, previous_filename }` records the pull request files API returns.
 * The second is `git diff --unified=0 <base>...<head> -- <behaviour files>`,
 * from the merge base.
 * The event is the GitHub event name; any but `pull_request` is a full run.
 */

import { readFileSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { allMutatorNames } from './mutator-names.mjs'
import { oracleMatches } from './oracle.mjs'
import { behaviourCode } from './target.mjs'
import { targets } from './targets.mjs'

/**
 * The most mutants one shard holds. A shard of 30 mutants hit GitHub's
 * 6-hour job limit after 20 were tested; shards of 13 to 17 finished in 2.5 to
 * 5 hours. The number of shards follows from the mutant total and this cap.
 */
const MAX_MUTANTS_PER_SHARD = 15

/**
 * The fewest mutants a scoped run gives each shard. Every shard pays for its
 * own build and unmutated run, so a small scoped run uses fewer jobs.
 */
const MUTANTS_PER_SCOPED_SHARD = 8

/**
 * @typedef {string | { filename: string, previous_filename?: string }} ChangedFile
 * @typedef {{ file: string, start: number, end: number }} Range
 */

/**
 * The changed line ranges on the new side of each hunk of a zero-context
 * unified diff. A pure deletion (`+N,0`) is the line at the deletion point,
 * clamped to the file.
 *
 * @param {string} diff
 * @param {(file: string) => number} lineCount
 * @returns {Range[]}
 */
function changedRanges(diff, lineCount) {
  /** @type {Range[]} */
  const ranges = []
  let file = null
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ ')) {
      file = line.startsWith('+++ b/') ? line.slice(6) : null
      continue
    }
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line)
    if (!hunk || file === null) continue
    const total = lineCount(file)
    const count = hunk[2] === undefined ? 1 : Number(hunk[2])
    const first = Number(hunk[1])
    // For a deletion git names the line before it; the mutated line is the next.
    const start = count === 0 ? first + 1 : first
    const end = count === 0 ? start : first + count - 1
    const clampedStart = Math.max(1, Math.min(start, total))
    const clampedEnd = Math.max(clampedStart, Math.min(end, total))
    ranges.push({ file, start: clampedStart, end: clampedEnd })
  }
  return merge(ranges)
}

/** @param {Range[]} ranges */
function merge(ranges) {
  const sorted = [...ranges].sort(
    (a, b) => a.file.localeCompare(b.file) || a.start - b.start,
  )
  /** @type {Range[]} */
  const out = []
  for (const range of sorted) {
    const last = out.at(-1)
    if (last && last.file === range.file && range.start <= last.end + 1) {
      last.end = Math.max(last.end, range.end)
    } else out.push({ ...range })
  }
  return out
}

/**
 * Stryker's own instrumenter on the given files. A `ranges` list keeps only
 * the mutants whose node lies wholly inside a range, the rule Stryker applies
 * to a `mutate` line range: a mutant that crosses a range's edge is dropped.
 *
 * @param {string[]} files
 * @param {Range[] | null} ranges 1-based inclusive line ranges, or all lines.
 * @param {string[]} excludedMutations mutator names Stryker leaves out
 */
async function instrument(files, ranges, excludedMutations) {
  const { Instrumenter } = await import('@stryker-mutator/instrumenter')
  const quiet = () => {}
  const logger = {
    isDebugEnabled: () => false,
    isTraceEnabled: () => false,
    debug: quiet,
    trace: quiet,
    info: quiet,
    warn: quiet,
    error: quiet,
  }
  const input = files.map((name) => ({
    name,
    content: readFileSync(name, 'utf8'),
    // The line-range form Stryker's project reader builds: 0-based lines.
    mutate: ranges
      ? ranges
          .filter((range) => range.file === name)
          .map(({ start, end }) => ({
            start: { line: start - 1, column: 0 },
            end: { line: end - 1, column: Number.MAX_SAFE_INTEGER },
          }))
      : true,
  }))
  const result = await new Instrumenter(logger).instrument(input, {
    plugins: null,
    excludedMutations,
    ignorers: [],
    noHeader: true,
  })
  return result.mutants
}

/**
 * The identity of a mutant across reports: its file, mutator, replacement and
 * 1-based location, the form Stryker's JSON report uses.
 *
 * @param {string} file
 * @param {{ mutatorName: string, replacement?: string, location: { start: { line: number, column: number }, end: { line: number, column: number } } }} mutant
 */
export function mutantKey(file, mutant) {
  const { start, end } = mutant.location
  return `${file}|${mutant.mutatorName}|${mutant.replacement ?? ''}|${start.line}:${start.column}-${end.line}:${end.column}`
}

/**
 * The identities of the mutants an unsharded run of the `mutate` patterns
 * generates: every mutator, no exclusion. A run split by mutator exclusion can
 * keep a few mutants this set lacks (Stryker's empty-expression and method
 * filters look at sibling mutants), so the summary judges this set only.
 *
 * @param {string[]} mutate Stryker `mutate` patterns: `path` or `path:start-end`.
 * @returns {Promise<Set<string>>}
 */
export async function unshardedMutantKeys(mutate) {
  const ranges = rangesOf(mutate)
  const files = [...new Set(ranges.map((range) => range.file))]
  const mutants = await instrument(files, ranges, [])
  // The instrumenter counts lines and columns from 0; the report from 1.
  const oneBased = ({ line, column }) => ({
    line: line + 1,
    column: column + 1,
  })
  return new Set(
    mutants.map((mutant) =>
      mutantKey(mutant.fileName, {
        ...mutant,
        location: {
          start: oneBased(mutant.location.start),
          end: oneBased(mutant.location.end),
        },
      }),
    ),
  )
}

/**
 * The mutants of the given files, as Stryker's own instrumenter generates
 * them: the count per mutator name, and the 1-based inclusive line span of
 * each mutant per mutator name.
 *
 * @param {string[]} files
 * @param {Range[] | null} ranges
 * @returns {Promise<{ counts: Map<string, number>, spans: Map<string, Range[]> }>}
 */
async function collectMutants(files, ranges) {
  const counts = new Map()
  const spans = new Map()
  for (const mutant of await instrument(files, ranges, [])) {
    const name = mutant.mutatorName
    counts.set(name, (counts.get(name) ?? 0) + 1)
    if (!spans.has(name)) spans.set(name, [])
    spans.get(name).push({
      file: mutant.fileName,
      start: mutant.location.start.line + 1,
      end: mutant.location.end.line + 1,
    })
  }
  return { counts, spans }
}

/**
 * Pack the mutator names into groups balanced by mutant count: largest first,
 * each into the lightest group, a new group when it would not fit under
 * `MAX_MUTANTS_PER_SHARD`. A mutator whose own count exceeds the cap is
 * returned in `oversized` to be split by line range. A name with no mutants
 * goes into the lightest group too, so the groups and `oversized` together
 * name every mutator and a mutator Stryker adds later is still mutated.
 *
 * @param {Map<string, number>} counts mutant count per mutator name
 * @param {string[]} names every mutator name
 * @param {number} perShard the mutants a group aims to hold
 * @returns {{ groups: { mutators: string[], mutants: number }[], oversized: string[] }}
 */
function groupMutators(counts, names, perShard) {
  const unknown = [...counts.keys()].filter((name) => !names.includes(name))
  if (unknown.length > 0) {
    throw new Error(`unknown mutator name: ${unknown.join(', ')}`)
  }
  const count = (name) => counts.get(name) ?? 0
  const oversized = names
    .filter((name) => count(name) > MAX_MUTANTS_PER_SHARD)
    .sort((a, b) => count(b) - count(a) || a.localeCompare(b))
  const withMutants = names
    .filter((name) => count(name) > 0 && count(name) <= MAX_MUTANTS_PER_SHARD)
    .sort((a, b) => count(b) - count(a) || a.localeCompare(b))
  const total = withMutants.reduce((sum, name) => sum + count(name), 0)
  const target = Math.min(
    withMutants.length,
    Math.max(1, Math.ceil(total / perShard)),
  )
  const groups = Array.from({ length: target }, () => ({
    mutators: [],
    mutants: 0,
  }))
  const lightest = () =>
    groups.reduce((a, b) => (b.mutants < a.mutants ? b : a))
  for (const name of withMutants) {
    let group = lightest()
    if (group.mutants + count(name) > MAX_MUTANTS_PER_SHARD) {
      group = { mutators: [], mutants: 0 }
      groups.push(group)
    }
    group.mutators.push(name)
    group.mutants += count(name)
  }
  const empty = names.filter((name) => count(name) === 0)
  if (empty.length > 0 && (groups.length > 0 || oversized.length > 0)) {
    if (groups.length === 0) groups.push({ mutators: [], mutants: 0 })
    for (const name of empty) lightest().mutators.push(name)
  }
  const union = [...groups.flatMap((group) => group.mutators), ...oversized]
  if (union.sort().join() !== [...names].sort().join()) {
    if (groups.length > 0 || oversized.length > 0) {
      throw new Error('the mutator groups do not cover every mutator')
    }
  }
  return { groups, oversized }
}

/**
 * Split one mutator's mutants into pieces of at most `limit` mutants, each a
 * list of line ranges. A cut between line k and k+1 is allowed only when no
 * mutant of the mutator starts at or before k and ends after k, so each mutant
 * lies wholly inside exactly one piece's ranges. The mutants between two
 * allowed cuts are a block no piece can divide. A block larger than `limit`
 * is a piece of its own and raises no other piece's size. The fewest pieces
 * come from filling pieces in order, then the pieces are evened out under the
 * smallest limit that still gives that many.
 *
 * @param {Range[]} spans the line span of each of the mutator's mutants
 * @param {number} limit
 * @returns {{ ranges: Range[], mutants: number, blocks: number }[]}
 */
function splitByLines(spans, limit) {
  /** @type {{ file: string, start: number, end: number, mutants: number }[]} */
  const blocks = []
  const sorted = [...spans].sort(
    (a, b) =>
      a.file.localeCompare(b.file) || a.start - b.start || a.end - b.end,
  )
  for (const span of sorted) {
    const last = blocks.at(-1)
    if (last && last.file === span.file && span.start <= last.end) {
      last.end = Math.max(last.end, span.end)
      last.mutants += 1
    } else blocks.push({ ...span, mutants: 1 })
  }
  const pack = (size) => {
    const pieces = []
    let open = null
    for (const block of blocks) {
      if (block.mutants > size) {
        pieces.push({ blocks: [block], mutants: block.mutants })
        open = null
      } else if (open && open.mutants + block.mutants <= size) {
        open.blocks.push(block)
        open.mutants += block.mutants
      } else {
        open = { blocks: [block], mutants: block.mutants }
        pieces.push(open)
      }
    }
    return pieces
  }
  const fewest = pack(limit).length
  const big = blocks.filter((block) => block.mutants > limit)
  const small =
    spans.length - big.reduce((sum, block) => sum + block.mutants, 0)
  let size = Math.max(1, Math.ceil(small / Math.max(1, fewest - big.length)))
  while (size < limit && pack(size).length > fewest) size += 1
  return pack(Math.min(size, limit)).map((piece) => ({
    ranges: merge(
      piece.blocks.map(({ file, start, end }) => ({ file, start, end })),
    ),
    mutants: piece.mutants,
    blocks: piece.blocks.length,
  }))
}

const patterns = (ranges) =>
  ranges.map(({ file, start, end }) => `${file}:${start}-${end}`)

/**
 * The ranges of Stryker `mutate` patterns: `path` or `path:start-end`.
 *
 * @param {string[]} mutate
 * @returns {Range[]}
 */
function rangesOf(mutate) {
  return mutate.map((pattern) => {
    const match = /^(.*?)(?::(\d+)-(\d+))?$/.exec(pattern)
    return {
      file: match[1],
      start: match[2] ? Number(match[2]) : 1,
      end: match[3] ? Number(match[3]) : Number.MAX_SAFE_INTEGER - 1,
    }
  })
}

/**
 * The mutants a shard really runs: Stryker's instrumenter on the shard's own
 * patterns with every other mutator excluded, minus the ignored ones. With
 * the others excluded Stryker's sibling-looking filters can keep mutants an
 * unsharded run drops, so this can exceed the planned count.
 *
 * @param {string[]} mutate
 * @param {string[]} mutators
 * @param {string[]} names every mutator name
 * @returns {Promise<number>}
 */
async function realCount(mutate, mutators, names) {
  const ranges = rangesOf(mutate)
  const mutants = await instrument(
    [...new Set(ranges.map((range) => range.file))],
    ranges,
    names.filter((name) => !mutators.includes(name)),
  )
  return mutants.filter((mutant) => mutant.status !== 'Ignored').length
}

/**
 * The shards of a run: the mutator groups over the run's own patterns, then
 * each mutator too big for one shard split by line range into shards of its
 * own. Every shard's `mutants` is what it really runs, and a group whose real
 * count is over the cap gives up a mutator until it fits.
 *
 * @param {{ counts: Map<string, number>, spans: Map<string, Range[]> }} found
 * @param {string[]} names
 * @param {string[]} mutate the run's patterns
 * @param {number} perShard
 * @returns {Promise<{ shards: { mutate: string[], mutators: string[], mutants: number }[], notes: string[] }>}
 */
async function buildShards({ counts, spans }, names, mutate, perShard) {
  const { groups, oversized } = groupMutators(counts, names, perShard)
  const count = (name) => counts.get(name) ?? 0
  const shards = []
  const notes = []
  const split = [...oversized]
  const queue = groups.map((group) => group.mutators)
  while (queue.length > 0) {
    const mutators = queue.shift()
    const mutants = await realCount(mutate, mutators, names)
    const movable = mutators.filter((name) => count(name) > 0)
    if (mutants > MAX_MUTANTS_PER_SHARD && movable.length > 1) {
      const out = movable.at(-1)
      queue.push(
        [out],
        mutators.filter((name) => name !== out),
      )
    } else if (mutants > MAX_MUTANTS_PER_SHARD && movable.length === 1) {
      split.push(movable[0])
      const rest = mutators.filter((name) => name !== movable[0])
      if (rest.length > 0) queue.push(rest)
    } else shards.push({ mutate, mutators, mutants })
  }
  for (const name of split) {
    let limit = MAX_MUTANTS_PER_SHARD
    let pieces
    for (;;) {
      pieces = []
      for (const piece of splitByLines(spans.get(name), limit)) {
        const pieceMutate = patterns(piece.ranges)
        pieces.push({
          mutate: pieceMutate,
          mutators: [name],
          planned: piece.mutants,
          blocks: piece.blocks,
          mutants: await realCount(pieceMutate, [name], names),
        })
      }
      const bad = pieces.filter(
        (piece) => piece.mutants > MAX_MUTANTS_PER_SHARD,
      )
      // A smaller limit helps only a piece of several blocks.
      if (bad.every((piece) => piece.blocks === 1) || limit <= 1) break
      limit -= 1
    }
    for (const { mutate: pieceMutate, mutators, mutants, planned } of pieces) {
      if (mutants > MAX_MUTANTS_PER_SHARD) {
        notes.push(
          `${name} has a block no cut divides: a shard of ${mutants} mutants (${planned} planned) on ${pieceMutate.join(', ')} stays over ${MAX_MUTANTS_PER_SHARD}`,
        )
      }
      shards.push({ mutate: pieceMutate, mutators, mutants })
    }
  }
  return { shards, notes }
}

/**
 * @param {{
 *   files?: ChangedFile[],
 *   diff?: string,
 *   event?: string,
 * }} input
 * @returns {Promise<{
 *   mode: 'skip' | 'full' | 'scoped',
 *   reason: string,
 *   mutate: string[],
 *   shards: { mutate: string[], mutators: string[], mutants: number }[],
 *   behaviourCode: string[],
 *   oracle: string[],
 * }>}
 */
async function plan(input) {
  const { files: changed = [], diff = '', event = 'pull_request' } = input
  const code = behaviourCode(targets)
  const lineCount = (file) => readFileSync(file, 'utf8').split('\n').length - 1
  const names = allMutatorNames()
  const wholeFile = (file) => ({ file, start: 1, end: lineCount(file) })

  const fullShards = async () => {
    const { shards, notes } = await buildShards(
      await collectMutants(code, null),
      names,
      code,
      MAX_MUTANTS_PER_SHARD,
    )
    if (shards.length === 0)
      throw new Error('the behaviour code has no mutants')
    return { shards, notes }
  }
  const withNotes = (reason, notes) =>
    notes.length > 0 ? `${reason}; ${notes.join('; ')}` : reason

  if (event !== 'pull_request') {
    const { shards, notes } = await fullShards()
    return {
      mode: 'full',
      reason: withNotes(`a full run: no scope decision for a ${event}`, notes),
      mutate: code,
      shards,
      behaviourCode: code,
      oracle: [],
    }
  }

  // A renamed file counts by both its names: moving a file out of the
  // behaviour code or the oracle is a change to it.
  const paths = [
    ...new Set(
      changed.flatMap((file) =>
        typeof file === 'string'
          ? [file]
          : [file.filename, file.previous_filename ?? file.filename],
      ),
    ),
  ].sort()
  const codeSet = new Set(code)
  const codeFiles = paths.filter((path) => codeSet.has(path))
  const oracleFiles = paths.filter((path) => oracleMatches(path).length > 0)

  if (codeFiles.length === 0 && oracleFiles.length === 0) {
    return {
      mode: 'skip',
      reason: 'no behaviour code or oracle path changed',
      mutate: [],
      shards: [],
      behaviourCode: [],
      oracle: [],
    }
  }
  if (oracleFiles.length > 0) {
    const { shards, notes } = await fullShards()
    return {
      mode: 'full',
      reason: withNotes('the pull request changes an oracle path', notes),
      mutate: code,
      shards,
      behaviourCode: codeFiles,
      oracle: oracleFiles,
    }
  }

  // A renamed behaviour file is all lines changed in its new name.
  const renamed = new Set(
    changed
      .filter(
        (file) =>
          typeof file !== 'string' &&
          file.previous_filename &&
          file.previous_filename !== file.filename,
      )
      .map((file) => file.filename),
  )
  // Only a behaviour file the pull request's file list names keeps its
  // ranges: the diff is read from the merge base and is not the list.
  const named = new Set(codeFiles)
  const fromDiff = changedRanges(diff, lineCount).filter(
    (range) => named.has(range.file) && !renamed.has(range.file),
  )
  const covered = new Set(fromDiff.map((range) => range.file))
  const whole = codeFiles
    .filter((file) => renamed.has(file) || !covered.has(file))
    .filter((file) => lineCount(file) > 0)
    .map(wholeFile)
  const ranges = merge([...fromDiff, ...whole])
  const lines = ranges.reduce((sum, r) => sum + r.end - r.start + 1, 0)
  const mutate = patterns(ranges)
  const { shards, notes } = await buildShards(
    await collectMutants(
      [...new Set(ranges.map((range) => range.file))],
      ranges,
    ),
    names,
    mutate,
    MUTANTS_PER_SCOPED_SHARD,
  )
  if (shards.length === 0) {
    return {
      mode: 'skip',
      reason: 'no mutant falls on the changed lines',
      mutate: [],
      shards: [],
      behaviourCode: codeFiles,
      oracle: [],
    }
  }
  const total = shards.reduce((sum, shard) => sum + shard.mutants, 0)
  return {
    mode: 'scoped',
    reason: withNotes(
      `the pull request changes behaviour code only: ${total} mutants on ${lines} changed lines are mutated`,
      notes,
    ),
    mutate,
    shards,
    behaviourCode: codeFiles,
    oracle: [],
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = JSON.parse(readFileSync(process.argv[2], 'utf8'))
  const diff = process.argv[3] ? readFileSync(process.argv[3], 'utf8') : ''
  process.stdout.write(
    `${JSON.stringify(await plan({ files, diff, event: process.argv[4] ?? 'pull_request' }))}\n`,
  )
}
