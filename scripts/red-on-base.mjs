#!/usr/bin/env node
/**
 * Runs new or changed test and fixture paths against a base commit's code in
 * a throwaway worktree, and reports whether the check is red there.
 *
 *   node scripts/red-on-base.mjs --base <rev> [--build <cmd>]... --check <cmd>
 *     [--expect red|green] [--] <path>...
 *
 * Exit codes: 0 expected result (red, green); 1 unexpected result
 * (passes-on-base, fails-on-base); 2 error, usage error or worktree failure.
 * A build or check that did not complete is an error, never red: one that
 * could not start (shell status 126 or 127), was killed (a signal, or shell
 * status above 128) or overflowed its output buffer.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const TAIL_LINES = 20
const MAX_BUFFER = 256 * 1024 * 1024

const git = (cwd, ...args) =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()

const tail = (text) => text.trimEnd().split('\n').slice(-TAIL_LINES).join('\n')

/**
 * Parses the command line. Throws an Error with a usage message.
 * @param {readonly string[]} argv
 * @param {string} root repository root the paths are checked against
 */
export const parseArgs = (argv, root) => {
  const options = { base: '', build: [], check: '', expect: 'red', paths: [] }
  const rest = [...argv]
  const value = (flag) => {
    const next = rest.shift()
    if (next === undefined) throw new Error(`${flag} needs a value`)
    return next
  }
  while (rest.length > 0) {
    const arg = rest.shift()
    if (arg === '--') {
      options.paths.push(...rest.splice(0))
    } else if (arg === '--base') {
      options.base = value(arg)
    } else if (arg === '--build') {
      options.build.push(value(arg))
    } else if (arg === '--check') {
      options.check = value(arg)
    } else if (arg === '--expect') {
      options.expect = value(arg)
    } else if (arg.startsWith('--')) {
      throw new Error(`Unknown option ${arg}`)
    } else {
      options.paths.push(arg)
    }
  }
  if (!options.base) throw new Error('--base is required')
  if (!options.check) throw new Error('--check is required')
  if (options.expect !== 'red' && options.expect !== 'green') {
    throw new Error('--expect must be red or green')
  }
  for (const path of options.paths) {
    const rel = relative(root, resolve(root, path))
    if (rel.startsWith('..') || isAbsolute(rel)) {
      throw new Error(`Path ${path} is outside the repository`)
    }
    if (!existsSync(resolve(root, path))) {
      throw new Error(`Path ${path} does not exist in the working tree`)
    }
  }
  return options
}

const shell = (command, cwd) => {
  // A check that runs `node --test` must not join an outer test run.
  const { NODE_TEST_CONTEXT: _context, ...env } = process.env
  const result = spawnSync(command, {
    cwd,
    env,
    encoding: 'utf8',
    maxBuffer: MAX_BUFFER,
    shell: true,
  })
  let incomplete = null
  if (result.error) {
    incomplete = `spawnSync ${result.error.code ?? result.error.message}`
  } else if (result.signal) {
    incomplete = `signal ${result.signal}`
  } else if (typeof result.status !== 'number') {
    incomplete = 'no exit status'
  } else if (result.status === 126 || result.status === 127) {
    // The shell could not run the command: not executable or not found.
    incomplete = `exit status ${result.status}`
  } else if (result.status > 128) {
    // The shell forked the command and it was killed by signal status - 128.
    incomplete = `exit status ${result.status}`
  }
  return {
    incomplete,
    ok: result.status === 0 && incomplete === null,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}`,
  }
}

/**
 * @param {object} options
 * @param {string} options.root
 * @param {string} options.base
 * @param {readonly string[]} options.paths
 * @param {readonly string[]} [options.build]
 * @param {string} options.check
 * @param {'red' | 'green'} [options.expect]
 * @returns {{ verdict: string, code: number, output: string }}
 */
export const redOnBase = ({
  root,
  base,
  paths,
  build = [],
  check,
  expect = 'red',
}) => {
  let sha
  try {
    sha = git(root, 'rev-parse', '--verify', `${base}^{commit}`)
  } catch {
    return {
      code: 2,
      output: `Error: ${base} is not a commit`,
      verdict: 'error',
    }
  }
  const temp = realpathSync(mkdtempSync(join(tmpdir(), 'red-on-base-')))
  const worktree = join(temp, 'base')
  let added = false
  const cleanup = () => {
    if (added) {
      try {
        git(root, 'worktree', 'remove', '--force', worktree)
      } catch {
        // Pruned below.
      }
    }
    rmSync(temp, { force: true, recursive: true })
    try {
      git(root, 'worktree', 'prune')
    } catch {
      // Nothing left to prune.
    }
  }
  const onSignal = (signal) => {
    cleanup()
    process.exit(signal === 'SIGINT' ? 130 : 143)
  }
  process.once('SIGINT', onSignal)
  process.once('SIGTERM', onSignal)
  try {
    git(root, 'worktree', 'add', '--detach', worktree, sha)
    added = true
    for (const path of paths) {
      const target = join(worktree, path)
      mkdirSync(dirname(target), { recursive: true })
      cpSync(join(root, path), target, { recursive: true })
    }
    for (const command of build) {
      const built = shell(command, worktree)
      if (!built.ok) {
        const cause = built.incomplete
          ? `base build did not complete (${built.incomplete}): ${command}`
          : `base build failed: ${command}`
        return {
          code: 2,
          output: `${tail(built.output)}\nVerdict: error: ${cause}`,
          verdict: 'error',
        }
      }
    }
    const checked = shell(check, worktree)
    if (checked.incomplete) {
      return {
        code: 2,
        output: `${tail(checked.output)}\nVerdict: error: check did not complete (${checked.incomplete})`,
        verdict: 'error',
      }
    }
    const verdicts = {
      green: ['green', 'check passes on base'],
      red: ['red', 'check fails on base'],
    }
    let verdict
    let explanation
    let code
    if (expect === 'red') {
      ;[verdict, explanation] = checked.ok
        ? ['passes-on-base', 'check passes on base, so it proves nothing']
        : verdicts.red
      code = checked.ok ? 1 : 0
    } else {
      ;[verdict, explanation] = checked.ok
        ? verdicts.green
        : ['fails-on-base', 'check fails on base']
      code = checked.ok ? 0 : 1
    }
    return {
      code,
      output: `${tail(checked.output)}\nVerdict: ${verdict}: ${explanation}`,
      verdict,
    }
  } catch (error) {
    return {
      code: 2,
      output: `Error: ${error instanceof Error ? error.message : error}`,
      verdict: 'error',
    }
  } finally {
    process.removeListener('SIGINT', onSignal)
    process.removeListener('SIGTERM', onSignal)
    cleanup()
  }
}

const main = () => {
  let root
  let options
  try {
    root = git(process.cwd(), 'rev-parse', '--show-toplevel')
    options = parseArgs(process.argv.slice(2), root)
  } catch (error) {
    console.error(`Error: ${error instanceof Error ? error.message : error}`)
    process.exit(2)
  }
  const result = redOnBase({ root, ...options })
  console.log(result.output)
  process.exit(result.code)
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main()
}
