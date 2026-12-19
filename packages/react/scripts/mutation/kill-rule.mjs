/**
 * The kill rule for one unit (docs/testing/mutation-testing.md): counts the
 * mutants each test case kills in a head report, and a base report when there
 * is one, and decides which test cases fail it.
 *
 * A test case is identified by its test file (package-relative, as the report
 * names it) and its full test name, as the report gives it.
 *
 *   - An added or changed test case that kills no mutant on the head fails.
 *   - An unchanged test case that killed a mutant on the base and kills none
 *     on the head fails.
 *   - An unchanged test case that killed nothing on the base (on the head when
 *     there is no base run) is listed and does not fail.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  classifyAgainst,
  classify,
  git,
  packageDir,
  packagePrefix,
  showAt,
} from './lib.mjs'

const identity = (file, name) => `${file}\u0000${name}`

/** The kill count of every test case in a report, keyed by identity. */
export const killCounts = (report) => {
  const idToIdentity = new Map()
  const tests = new Map()
  for (const [file, entry] of Object.entries(report.testFiles ?? {})) {
    for (const test of entry.tests) {
      const key = identity(file, test.name)
      idToIdentity.set(test.id, key)
      tests.set(key, { file, name: test.name, kills: 0 })
    }
  }
  for (const entry of Object.values(report.files ?? {})) {
    for (const mutant of entry.mutants) {
      for (const id of new Set(mutant.killedBy ?? [])) {
        const key = idToIdentity.get(id)
        if (key) tests.get(key).kills += 1
      }
    }
  }
  return tests
}

/** The score and survivors of a head report, for information only. */
export const scoreOf = (report) => {
  const counts = {
    killed: 0,
    timeout: 0,
    survived: 0,
    noCoverage: 0,
    errors: 0,
  }
  const survivors = []
  for (const [file, entry] of Object.entries(report.files ?? {})) {
    for (const mutant of entry.mutants) {
      switch (mutant.status) {
        case 'Killed':
          counts.killed += 1
          break
        case 'Timeout':
          counts.timeout += 1
          break
        case 'Survived':
        case 'NoCoverage':
          counts[mutant.status === 'Survived' ? 'survived' : 'noCoverage'] += 1
          survivors.push({
            file,
            line: mutant.location.start.line,
            status: mutant.status,
            mutator: mutant.mutatorName,
            replacement: mutant.replacement,
          })
          break
        case 'RuntimeError':
        case 'CompileError':
          counts.errors += 1
          break
        default:
          break
      }
    }
  }
  const detected = counts.killed + counts.timeout
  const valid = detected + counts.survived + counts.noCoverage
  return {
    ...counts,
    score: valid === 0 ? null : Math.round((detected / valid) * 10000) / 100,
    survivors,
  }
}

const helperCache = new Map()

/** Whether a helper file in the unit's __tests__ differs from the base. */
const helperChanged = (file, baseRef) => {
  const found = classify(file)
  if (!found) return false
  const key = `${baseRef}\u0000${found.unit}`
  if (!helperCache.has(key)) {
    const changed = git([
      'diff',
      '--name-only',
      '--no-renames',
      baseRef,
      '--',
      `src/${found.unit}/__tests__`,
    ])
      .split('\n')
      .filter(Boolean)
      .map((path) => path.slice(packagePrefix.length + 1))
      .some((path) => !/\.test\.tsx?$/.test(path))
    helperCache.set(key, changed)
  }
  return helperCache.get(key)
}

/** Whether a head test case is added, changed or unchanged against the base. */
const classifyCase = (file, name, baseRef) => {
  if (!baseRef) return 'unchanged'
  const baseText = showAt(baseRef, file)
  if (baseText === null) return 'added'
  if (helperChanged(file, baseRef)) return 'changed'
  return classifyAgainst(
    file,
    name,
    baseText.toString('utf8'),
    readFileSync(join(packageDir, file), 'utf8'),
  )
}

/**
 * @param {{ headReport: object, baseReport?: object | null, baseRef?: string | null }} input
 * `baseRef` is the merge base used to tell added and changed test cases from
 * unchanged ones; without it nothing counts as added or changed.
 */
export const evaluate = ({ headReport, baseReport = null, baseRef = null }) => {
  const head = killCounts(headReport)
  const base = baseReport ? killCounts(baseReport) : null
  const failures = []
  const zeroKillUnchanged = []
  const tests = []
  for (const [key, test] of head) {
    const state = classifyCase(test.file, test.name, baseRef)
    const baseKills = base?.get(key)?.kills ?? null
    const entry = { ...test, state, baseKills }
    tests.push(entry)
    if (state !== 'unchanged') {
      if (test.kills === 0) {
        failures.push({
          ...entry,
          reason: `${state} test case kills no mutant`,
        })
      }
    } else if (baseKills !== null && baseKills >= 1 && test.kills === 0) {
      failures.push({
        ...entry,
        reason: `unchanged test case killed ${baseKills} mutant(s) on the base and kills none on the head`,
      })
    } else if (test.kills === 0 && (baseKills === null || baseKills === 0)) {
      zeroKillUnchanged.push(entry)
    }
  }
  return { tests, failures, zeroKillUnchanged, ...scoreOf(headReport) }
}
