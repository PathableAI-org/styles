/**
 * Merges the reports of the claims shards (claims.mjs --shard <id>) and of
 * the declarations run (claims.mjs --declarations-only) into one report with
 * the shape and results of an unsharded run.
 *
 *   node harness/claims-merge.mjs [--out <path>] <report.json> …
 *
 * Writes .cache/claims-report.json (or FIXTURES_CLAIMS_REPORT, or --out).
 * Any merge error, declaration error, removed declaration, violation or
 * indeterminate result exits 1.
 */

import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import process from 'node:process'

import {
  CONDITIONS,
  countResults,
  problemsOf,
  renderSummary,
} from './claims.mjs'
import { fixturesRoot } from './folders.mjs'

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** The first value of `values` that differs from the first, or undefined. */
const differing = (values) => values.find((value) => !same(value, values[0]))

/**
 * Merges shard reports; returns `{ report, errors }`. `report` is the merged
 * report (best effort when `errors` is not empty).
 */
export function mergeReports(reports) {
  const errors = []
  const declarations = reports.filter(({ shard }) => shard === 'declarations')
  const shards = reports.filter(({ shard }) => shard !== 'declarations')

  // Exactly one declarations report; it alone holds the base and removed.
  if (declarations.length !== 1) {
    errors.push(
      declarations.length === 0
        ? 'no declarations report was given'
        : `${declarations.length} declarations reports were given, not one`,
    )
  }

  // The same affected set in every report; when nothing is affected only the
  // declarations report is merged and no shard ran.
  const affectedOf = (report) => report.affected ?? null
  if (differing(reports.map(affectedOf)) !== undefined) {
    errors.push('the reports hold different affected sets')
  }
  const affected = affectedOf(reports[0] ?? {})
  const noneAffected = affected?.mode === 'none'
  if (noneAffected && shards.length > 0) {
    errors.push(
      `no component is affected, but ${shards.length} shard report(s) were given`,
    )
  }

  // Every condition runs in exactly one shard.
  const owners = new Map()
  for (const [index, { conditions }] of shards.entries()) {
    for (const { id } of conditions)
      owners.set(id, [...(owners.get(id) ?? []), index])
  }
  const known = new Set(CONDITIONS.map(({ id }) => id))
  for (const id of owners.keys()) {
    if (!known.has(id)) errors.push(`unknown condition ${id}`)
  }
  for (const { id } of noneAffected ? [] : CONDITIONS) {
    const count = owners.get(id)?.length ?? 0
    if (count === 0) errors.push(`condition ${id} is in no shard report`)
    if (count > 1) errors.push(`condition ${id} is in ${count} shard reports`)
  }

  // Plan rows (not enrolled, not applicable) are the same in every shard.
  const planOf = (report) =>
    report.results.filter(({ condition }) => condition === '-')
  const plans = shards.map(planOf)
  if (plans.length > 0 && differing(plans) !== undefined) {
    errors.push('the shard reports hold different plan rows')
  }

  // The same declarations, targets and scope in every report.
  for (const key of ['declarationErrors', 'targets', 'scope']) {
    if (differing(reports.map((report) => report[key])) !== undefined) {
      errors.push(`the reports hold different ${key}`)
    }
  }

  // The base and the removed declarations come from the declarations report.
  const withBase = reports.filter(({ base }) => base)
  const bases = [...new Set(withBase.map(({ base }) => base))]
  if (bases.length > 1)
    errors.push(`the reports compare different bases: ${bases.join(', ')}`)
  const removedFrom = declarations[0]

  // Tools must agree across the shards that ran a browser.
  const ran = shards.filter(({ tools }) => tools?.chromium)
  for (const key of ['node', 'playwright', 'chromium']) {
    if (differing(ran.map(({ tools }) => tools[key])) !== undefined) {
      errors.push(`the shard reports ran with different ${key} versions`)
    }
  }
  const axes = [
    ...new Set(shards.map(({ tools }) => tools?.axe).filter(Boolean)),
  ]
  if (axes.length > 1)
    errors.push(
      `the shard reports ran different axe versions: ${axes.join(', ')}`,
    )
  const tools = { ...(ran[0] ?? shards[0] ?? reports[0])?.tools }
  if (tools.axe !== undefined) tools.axe = axes[0] ?? null

  // Each palette once, in the order an unsharded run first reads it.
  const palettes = {}
  for (const { palette } of CONDITIONS) {
    const owner = palette && shards.find((shard) => shard.palettes?.[palette])
    if (owner && !(palette in palettes))
      palettes[palette] = owner.palettes[palette]
  }

  // Plan rows first, then the browser rows in CONDITIONS order.
  const browser = CONDITIONS.flatMap(({ id }) =>
    shards.flatMap(({ results }) =>
      results.filter(({ condition }) => condition === id),
    ),
  )
  const first = reports[0] ?? {}
  const report = {
    scope: first.scope,
    tools,
    conditions: noneAffected ? [] : CONDITIONS,
    palettes,
    shard: null,
    base: removedFrom?.base ?? null,
    targets: first.targets,
    affected,
    declarationErrors: first.declarationErrors,
    removed: removedFrom?.removed ?? [],
    results: [...(plans[0] ?? []), ...browser],
  }
  return { report, errors }
}

/** Parses `[--out <path>] <report.json> …`. */
function parseArgs(argv) {
  let out
  const files = []
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--out') {
      out = argv[(index += 1)]
      if (!out) throw new Error('--out needs a path')
    } else if (arg.startsWith('--')) {
      throw new Error(`unknown option ${arg}`)
    } else {
      files.push(arg)
    }
  }
  if (files.length === 0) throw new Error('name the shard reports to merge')
  return { out, files }
}

function main(argv) {
  const { out, files } = parseArgs(argv)
  const reports = files.map((file) => {
    try {
      return JSON.parse(readFileSync(file, 'utf8'))
    } catch (error) {
      throw new Error(
        `cannot read the shard report ${file}: ${error.message}`,
        {
          cause: error,
        },
      )
    }
  })
  const { report, errors } = mergeReports(reports)
  const reportPath = resolve(
    out ??
      process.env.FIXTURES_CLAIMS_REPORT ??
      join(fixturesRoot, '.cache/claims-report.json'),
  )
  mkdirSync(dirname(reportPath), { recursive: true })
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`)

  for (const error of errors)
    process.stderr.write(`[fixtures:claims] merge: ${error}\n`)
  const declared = [...report.declarationErrors, ...report.removed]
  for (const error of declared)
    process.stderr.write(`[fixtures:claims] ${error}\n`)
  const problems = problemsOf(report.results)
  for (const row of problems) {
    const where = [row.component, row.fixture, row.state]
      .filter((part) => part !== '-')
      .join('/')
    process.stderr.write(
      `[fixtures:claims] ${where} (${row.condition}) ${row.checker}: ${row.result}: ${row.detail}\n`,
    )
  }
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, renderSummary(report))
  const counts = countResults(report.results)
  const count = (kind) => counts[kind] ?? 0
  process.stdout.write(
    `[fixtures:claims] ${report.results.length} result(s): ${count('pass')} pass, ${count('violation')} violation(s), ${count('indeterminate')} indeterminate, ${count('not-applicable')} not applicable, ${count('not-enrolled')} not enrolled; ${report.declarationErrors.length} declaration error(s), ${report.removed.length} removed declaration(s); ${report.base ? `compared with ${report.base}` : 'no --base: removed declarations were not compared'}; merged ${files.length} report(s); report: ${reportPath}\n`,
  )
  if (errors.length > 0 || declared.length > 0 || problems.length > 0)
    process.exitCode = 1
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    process.stderr.write(`[fixtures:claims] ${error.stack ?? error.message}\n`)
    process.exitCode = 1
  }
}
