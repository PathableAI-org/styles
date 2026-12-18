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
 * (a whole file, or `path:start-end`, the 1-based inclusive line range) and a
 * group of mutator names, balanced by mutant count. Splitting a run by mutator
 * name, not by line range, keeps every mutant: Stryker keeps a mutant only
 * when its node lies wholly inside a `mutate` range, so a line-range chunk
 * boundary would drop the mutants that cross it. A scoped run keeps only the
 * mutants wholly inside a changed range and is a skip when there are none.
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

/** The most parallel jobs a run is split across. */
const SHARDS = 6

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
  /** @type {Range[]} */
  const ranges = []
  for (const pattern of mutate) {
    const match = /^(.*?)(?::(\d+)-(\d+))?$/.exec(pattern)
    ranges.push({
      file: match[1],
      start: match[2] ? Number(match[2]) : 1,
      end: match[3] ? Number(match[3]) : Number.MAX_SAFE_INTEGER - 1,
    })
  }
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
 * The mutants of the given files, by mutator name, as Stryker's own
 * instrumenter generates them.
 *
 * @param {string[]} files
 * @param {Range[] | null} ranges
 * @returns {Promise<Map<string, number>>}
 */
async function countMutants(files, ranges) {
  const counts = new Map()
  for (const mutant of await instrument(files, ranges, [])) {
    counts.set(mutant.mutatorName, (counts.get(mutant.mutatorName) ?? 0) + 1)
  }
  return counts
}

/**
 * Pack the mutator names into at most `count` groups balanced by mutant
 * count: largest first, each into the lightest group. A name with no mutants
 * goes into the lightest group too, so the groups together name every mutator
 * and a mutator Stryker adds later is still mutated.
 *
 * @param {Map<string, number>} counts mutant count per mutator name
 * @param {string[]} names every mutator name
 * @param {number} count
 * @returns {{ mutators: string[], mutants: number }[]}
 */
function groupMutators(counts, names, count) {
  const unknown = [...counts.keys()].filter((name) => !names.includes(name))
  if (unknown.length > 0) {
    throw new Error(`unknown mutator name: ${unknown.join(', ')}`)
  }
  const withMutants = names
    .filter((name) => (counts.get(name) ?? 0) > 0)
    .sort((a, b) => counts.get(b) - counts.get(a) || a.localeCompare(b))
  const groups = Array.from(
    { length: Math.min(count, withMutants.length) },
    () => ({ mutators: [], mutants: 0 }),
  )
  const lightest = () =>
    groups.reduce((a, b) => (b.mutants < a.mutants ? b : a))
  for (const name of withMutants) {
    const group = lightest()
    group.mutators.push(name)
    group.mutants += counts.get(name)
  }
  if (groups.length > 0) {
    for (const name of names.filter((n) => !withMutants.includes(n))) {
      lightest().mutators.push(name)
    }
    const union = groups.flatMap((group) => group.mutators).sort()
    if (union.join() !== [...names].sort().join()) {
      throw new Error('the mutator groups do not cover every mutator')
    }
  }
  return groups
}

const patterns = (ranges) =>
  ranges.map(({ file, start, end }) => `${file}:${start}-${end}`)

/**
 * @param {{
 *   files?: ChangedFile[],
 *   diff?: string,
 *   event?: string,
 * }} input
 * @returns {Promise<{
 *   mode: 'skip' | 'full' | 'scoped',
 *   reason: string,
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
    const groups = groupMutators(await countMutants(code, null), names, SHARDS)
    if (groups.length === 0)
      throw new Error('the behaviour code has no mutants')
    return groups.map((group) => ({ mutate: code, ...group }))
  }

  if (event !== 'pull_request') {
    return {
      mode: 'full',
      reason: `a full run: no scope decision for a ${event}`,
      shards: await fullShards(),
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
      shards: [],
      behaviourCode: [],
      oracle: [],
    }
  }
  if (oracleFiles.length > 0) {
    return {
      mode: 'full',
      reason: 'the pull request changes an oracle path',
      shards: await fullShards(),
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
  const counts = await countMutants(
    [...new Set(ranges.map((range) => range.file))],
    ranges,
  )
  const found = [...counts.values()].reduce((sum, n) => sum + n, 0)
  const groups = groupMutators(
    counts,
    names,
    Math.min(SHARDS, Math.max(1, Math.ceil(found / MUTANTS_PER_SCOPED_SHARD))),
  )
  if (groups.length === 0) {
    return {
      mode: 'skip',
      reason: 'no mutant falls on the changed lines',
      shards: [],
      behaviourCode: codeFiles,
      oracle: [],
    }
  }
  const total = groups.reduce((sum, group) => sum + group.mutants, 0)
  return {
    mode: 'scoped',
    reason: `the pull request changes behaviour code only: ${total} mutants on ${lines} changed lines are mutated`,
    shards: groups.map((group) => ({ mutate: patterns(ranges), ...group })),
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
