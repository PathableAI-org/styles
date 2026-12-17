/**
 * The behaviour harness check. It always checks the step registry against its
 * definitions; it also lints the feature files, checks their steps and runs
 * the target contract check: those given as paths, or with none the
 * repository's own behaviour specifications.
 */

import { readFileSync } from 'node:fs'
import { relative } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import {
  behaviourSpecificationPaths,
  pagesDir,
  readPages,
} from '@pathableai/component-pages'
import { definitions as realDefinitions } from './definitions.mjs'
import { lintFeature } from '@pathableai/behaviour-specification'
import {
  parameterTypes as realParameterTypes,
  registry as realRegistry,
} from './registry.mjs'
import { checkInvariantSteps, checkSteps, compilePatterns } from './steps.mjs'
import { checkTargetContract } from './target.mjs'
import { targets as realTargets } from './targets.mjs'

/** The kinds of step: naming an example, acting, or asserting. */
export const STEP_KINDS = ['given', 'action', 'assertion']

/**
 * Checks a registry against its definitions.
 *
 * @returns {import('@pathableai/behaviour-specification').Problem[]}
 */
export function checkRegistry(
  registry = realRegistry,
  definitions = realDefinitions,
  parameterTypes = realParameterTypes,
) {
  const problems = []
  for (const type of parameterTypes) {
    if (!type.meaning?.trim()) {
      problems.push({
        message: `the parameter type "${type.name}" has no meaning`,
      })
    }
  }
  const seen = new Set()
  for (const { pattern, meaning, kind } of registry) {
    if (seen.has(pattern)) {
      problems.push({ message: `the pattern "${pattern}" is listed twice` })
    }
    seen.add(pattern)
    if (!meaning?.trim()) {
      problems.push({ message: `the pattern "${pattern}" has no meaning` })
    }
    if (!STEP_KINDS.includes(kind)) {
      problems.push({
        message: `the pattern "${pattern}" has no kind: one of ${STEP_KINDS.join(', ')}`,
      })
    }
    if (typeof definitions[pattern] !== 'function') {
      problems.push({ message: `the pattern "${pattern}" has no definition` })
    }
  }
  problems.push(...compilePatterns([...seen], parameterTypes).problems)
  for (const key of Object.keys(definitions)) {
    if (!seen.has(key)) {
      problems.push({
        message: `the definition "${key}" has no registry entry`,
      })
    }
  }
  return problems
}

/**
 * Lints one feature's text, checks its steps and its target contract.
 *
 * @returns {import('@pathableai/behaviour-specification').Problem[]}
 */
export function checkFeature(
  text,
  file,
  {
    registry = realRegistry,
    parameterTypes = realParameterTypes,
    targets = realTargets,
  } = {},
) {
  const linted = lintFeature(text, file)
  if (!linted.document?.feature) return linted.problems
  const { feature } = linted.document
  const { problems, examples } = checkSteps(
    feature,
    file,
    registry,
    parameterTypes,
  )
  return [
    ...linted.problems,
    ...problems,
    ...checkInvariantSteps(feature, file, registry, parameterTypes),
    ...checkTargetContract(feature, file, examples, targets),
  ]
}

/** Formats a problem as `file:line: message`, or just the message. */
export function formatProblem({ file, line, message }) {
  if (!file) return message
  return `${file}${line ? `:${line}` : ''}: ${message}`
}

/**
 * The repository's behaviour specifications: the `<slug>.feature` beside each
 * interactive component page, found through the pages' reader.
 *
 * @returns {string[]} Absolute paths.
 */
export function repositoryFeaturePaths(pages = readPages(), dir = pagesDir) {
  return behaviourSpecificationPaths(pages, dir).map(({ path }) => path)
}

function main(args) {
  const paths = args.length > 0 ? args : repositoryFeaturePaths()
  const problems = checkRegistry()
  for (const path of paths) {
    const shown = args.length > 0 ? path : relative(process.cwd(), path)
    problems.push(...checkFeature(readFileSync(path, 'utf8'), shown))
  }
  for (const problem of problems) {
    process.stderr.write(`${formatProblem(problem)}\n`)
  }
  process.exitCode = problems.length > 0 ? 1 : 0
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2))
}
