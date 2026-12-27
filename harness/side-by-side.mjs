/**
 * The process handling of the commands that run several Node scripts side by
 * side: claims-sharded.mjs and check-all.mjs.
 */

import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import process from 'node:process'

/** A word of a command line, quoted when a shell would not read it as is. */
export function quoted(word) {
  return /^[\w./:@=^~-]+$/u.test(word)
    ? word
    : `'${word.replaceAll("'", "'\\''")}'`
}

/** Passes a child's output on line by line, each with its run's id. */
function relay(stream, to, id) {
  createInterface({ input: stream }).on('line', (line) => {
    to.write(`[${id}] ${line}\n`)
  })
}

/**
 * Ends the children still running when this process is told to stop, so none
 * keeps running, or writes a report, after it. They then count as failed.
 */
export function stopWithParent(children) {
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(signal, () => {
      for (const child of children) child.kill('SIGTERM')
    })
  }
}

/**
 * Starts `script` with `run.args` in a Node process of its own, adds it to
 * `children`, and relays its output under `run.id`. Once it ends, writes a
 * status line starting `[label]` and resolves with `run` and how it ended
 * (`code` and `signal`).
 */
export function start(run, { script, label, env = process.env }, children) {
  const began = Date.now()
  const child = spawn(process.execPath, [script, ...run.args], {
    env,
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
      process.stdout.write(`[${label}] ${run.id} ${status} in ${seconds} s\n`)
      done({ ...run, code, signal })
    })
  })
}

/**
 * The closing line for each ended run whose `code` is not 0 (one ended by a
 * signal has none): its id and the command that runs it alone.
 */
export function failedLines(outcomes) {
  return outcomes
    .filter(({ code }) => code !== 0)
    .map(({ id, command }) => `failed: ${id}; run it alone: ${command}`)
}
