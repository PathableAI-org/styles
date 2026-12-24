/**
 * The behaviour harness check. It always checks the step registry against its
 * definitions, that each target's modules belong to its declared package and
 * the conformance coverage of the repository's pages; it also lints the
 * feature files, checks their steps and runs the target contract check: those
 * given as paths, or with none the repository's own behaviour specifications.
 */

import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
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
import {
  checkCoverage,
  checkTargetContract,
  checkTargetPackages,
  checkTargetsTagged,
  targetTags,
} from './target.mjs'
import { targets as realTargets } from './targets.mjs'
import { DEFAULT_WALK_KEYS, walkKeys, WALK_KEYS_TAG } from './walk-plan.mjs'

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
 * Checks the `@walk-keys:<key>,<key>` tag: at most one, and each key one the
 * `key` parameter type accepts, not already in the walks' alphabet (Escape
 * joins it when a scenario presses it) and listed once.
 *
 * @returns {import('@pathableai/behaviour-specification').Problem[]}
 */
function checkWalkKeys(feature, file, parameterTypes) {
  const tags = feature.tags.filter((tag) => WALK_KEYS_TAG.test(tag.name))
  if (tags.length === 0) return []
  const problem = (message, tag = tags[0]) => ({
    file,
    line: tag.location.line,
    message,
  })
  const problems = tags
    .slice(1)
    .map((tag) => problem('the feature has more than one @walk-keys tag', tag))
  const { regexp } = parameterTypes.find((type) => type.name === 'key')
  const accepted = new RegExp(`^(?:${regexp.source})$`)
  const seen = new Set()
  for (const tag of tags) {
    for (const key of walkKeys([tag])) {
      if (!accepted.test(key)) {
        problems.push(
          problem(`@walk-keys names "${key}", which is not a key`, tag),
        )
      } else if (DEFAULT_WALK_KEYS.includes(key)) {
        problems.push(
          problem(`@walk-keys names "${key}", which every walk presses`, tag),
        )
      } else if (key === 'Escape') {
        problems.push(
          problem(
            '@walk-keys names "Escape", which a walk presses when a scenario does',
            tag,
          ),
        )
      } else if (seen.has(key)) {
        problems.push(problem(`@walk-keys names "${key}" twice`, tag))
      }
      seen.add(key)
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
    ...checkWalkKeys(feature, file, parameterTypes),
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

const repositoryRoot = resolve(fileURLToPath(import.meta.url), '../../..')

/**
 * The name of the package that owns a repository-relative path: that of the
 * nearest `package.json` above it, within the repository.
 */
export function packageOf(path, root = repositoryRoot) {
  let dir = dirname(resolve(root, path))
  while (dir.startsWith(root)) {
    const manifest = join(dir, 'package.json')
    if (existsSync(manifest)) {
      return JSON.parse(readFileSync(manifest, 'utf8')).name
    }
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  return undefined
}

/**
 * The behaviour specification of each interactive page and the target names it
 * tags; a missing feature file tags none.
 */
export function repositorySpecifications(pages = readPages(), dir = pagesDir) {
  return behaviourSpecificationPaths(pages, dir).map(({ page, path }) => {
    let names = []
    if (existsSync(path)) {
      const { document } = lintFeature(readFileSync(path, 'utf8'), path)
      if (document?.feature) {
        names = targetTags(document.feature).map(({ name }) => name)
      }
    }
    return { page, file: relative(process.cwd(), path), targets: names }
  })
}

function main(args) {
  const paths = args.length > 0 ? args : repositoryFeaturePaths()
  const specifications = repositorySpecifications()
  const problems = [
    ...checkRegistry(),
    ...checkTargetPackages(realTargets, (path) => packageOf(path)),
    ...checkCoverage(specifications, realTargets),
    ...checkTargetsTagged(specifications, realTargets),
  ]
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
