/**
 * Runs the whole claims check locally as CI splits it: every shard of
 * CLAIMS_SHARDS side by side, plus the declarations run, then merges their
 * reports (claims-merge.mjs) into the usual report path.
 *
 *   node harness/claims-sharded.mjs [--base <git ref>] [--fixtures <dir>]
 *     [<slug> | <slug>/<fixture> …]
 *
 * Writes .cache/claims-report.json (or FIXTURES_CLAIMS_REPORT), and each run's
 * own report in a folder beside it with `.shards` added to its name. Exits 1
 * when any run or the merge does not exit 0. Nothing is retried.
 */

import { spawn } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { pathToFileURL } from 'node:url'
import process from 'node:process'

import { CLAIMS_SHARDS, parseArgs } from './claims.mjs'
import { cachePath } from './fixtures-root.mjs'

const CLAIMS = join(import.meta.dirname, 'claims.mjs')
const MERGE = join(import.meta.dirname, 'claims-merge.mjs')
const ALONE = 'pnpm --filter @pathableai/harness check:claims'

/** A word of a command line, quoted when a shell would not read it as is. */
function quoted(word) {
  return /^[\w./:@=^~-]+$/u.test(word)
    ? word
    : `'${word.replaceAll("'", "'\\''")}'`
}

/**
 * The runs the parsed arguments start: the declarations run, which alone takes
 * `--base`, and one per shard. Each has the arguments of claims.mjs and the
 * command that runs it alone.
 */
export function plannedRuns({ base, targets, fixtures }) {
  const rest = [
    ...targets,
    ...(fixtures === undefined ? [] : ['--fixtures', fixtures]),
  ]
  const run = (id, own) => {
    const args = [...own, ...rest]
    return { id, args, command: [ALONE, ...args.map(quoted)].join(' ') }
  }
  return [
    run('declarations', [
      '--declarations-only',
      ...(base === undefined ? [] : ['--base', base]),
    ]),
    ...CLAIMS_SHARDS.map(({ id }) => run(id, ['--shard', id])),
  ]
}

/**
 * The exit code, and the closing lines, for the ended runs (`code` and
 * `signal` as the child process gave them) and the merge's exit code.
 */
export function outcomeSummary(outcomes, mergeCode) {
  const failed = outcomes.filter(({ code }) => code !== 0)
  const lines = failed.map(
    ({ id, command }) => `failed: ${id}; run it alone: ${command}`,
  )
  if (failed.length === 0 && mergeCode !== 0)
    lines.push('every run passed; only the merge failed')
  return { exitCode: lines.length > 0 ? 1 : 0, lines }
}

/** Parses the command line, refusing the options that would narrow the run. */
function sharedArgs(argv) {
  const options = parseArgs(argv)
  for (const [key, flag] of [
    ['shard', '--shard'],
    ['declarationsOnly', '--declarations-only'],
    ['affected', '--affected'],
  ]) {
    if (options[key] !== undefined) {
      throw new Error(
        `${flag} is not accepted: this command runs every shard and the declarations; use check:claims`,
      )
    }
  }
  return options
}

/** Passes a child's output on line by line, each with its run's id. */
function relay(stream, to, id) {
  createInterface({ input: stream }).on('line', (line) => {
    to.write(`[${id}] ${line}\n`)
  })
}

/**
 * Ends the children still running when this process is told to stop, so no
 * shard keeps running, or writes a report, after it. They then count as failed.
 */
function stopWithParent(children) {
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(signal, () => {
      for (const child of children) child.kill('SIGTERM')
    })
  }
}

/** Starts one run of claims.mjs and resolves with how it ended. */
function start(run, report, children) {
  const began = Date.now()
  const child = spawn(process.execPath, [CLAIMS, ...run.args], {
    env: { ...process.env, FIXTURES_CLAIMS_REPORT: report },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  children.push(child)
  relay(child.stdout, process.stdout, run.id)
  relay(child.stderr, process.stderr, run.id)
  return new Promise((done) => {
    child.on('error', (error) => {
      process.stderr.write(`[${run.id}] ${error.message}\n`)
    })
    child.on('close', (code, signal) => {
      const seconds = ((Date.now() - began) / 1000).toFixed(1)
      const status =
        code === 0
          ? 'passed'
          : `failed (${signal ? `signal ${signal}` : `exit ${code}`})`
      process.stdout.write(
        `[claims:sharded] ${run.id} ${status} in ${seconds} s\n`,
      )
      done({ ...run, code, signal })
    })
  })
}

/** Merges the reports, with this process's output and environment. */
function merge(reports) {
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, [MERGE, ...reports], {
      stdio: 'inherit',
    })
    child.on('error', fail)
    child.on('close', done)
  })
}

async function main(argv) {
  const runs = plannedRuns(sharedArgs(argv))
  const merged = resolve(
    process.env.FIXTURES_CLAIMS_REPORT ?? cachePath('claims-report.json'),
  )
  // Beside the merged report, so runs with different report paths never share
  // a folder.
  const folder = `${merged}.shards`
  const reportOf = ({ id }) => join(folder, `${id}.json`)
  // No report of an earlier run may count for this one.
  rmSync(folder, { recursive: true, force: true })
  rmSync(merged, { force: true })
  const children = []
  stopWithParent(children)
  const outcomes = await Promise.all(
    runs.map((run) => start(run, reportOf(run), children)),
  )
  const mergeCode = await merge(
    runs.map(reportOf).filter((report) => existsSync(report)),
  )
  const { exitCode, lines } = outcomeSummary(outcomes, mergeCode)
  for (const line of lines) process.stderr.write(`[claims:sharded] ${line}\n`)
  process.exitCode = exitCode
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`[claims:sharded] ${error.message}\n`)
    process.exitCode = 1
  })
}
