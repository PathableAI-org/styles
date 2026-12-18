/**
 * Conformance targets: the implementations a behaviour specification governs.
 */

import { featureTags } from '@pathableai/behaviour-specification'

/**
 * @typedef {{
 *   name: string,
 *   examples: Record<string, (page: any, options?: { panels?: number, open?: number[] }) => Promise<void>>,
 *   maxOpen?: Record<string, number>,
 *   modules?: string[],
 * }} Target
 *
 * An example renders its default configuration when it gets no options; an
 * invariant walk may pass a panel count and the 1-based panels that start
 * open. `maxOpen` names the examples that start with at most that many panels
 * open, such as a single-open accordion, so a walk draws no larger set.
 * `modules` are the repository-relative POSIX paths of the behaviour modules
 * the target implements. Every target but `reference` names at least one;
 * `reference` names none, because its script is a harness self-test. The
 * oracle guard reads the declared targets' modules as the behaviour code.
 */

/**
 * Validates a target's shape and returns it.
 *
 * @param {Target} target
 * @returns {Target}
 */
export function defineTarget(target) {
  if (!target || typeof target.name !== 'string' || target.name === '') {
    throw new Error('a target needs a non-empty name')
  }
  const { examples } = target
  if (!examples || typeof examples !== 'object' || Array.isArray(examples)) {
    throw new Error(`the target "${target.name}" needs an examples object`)
  }
  for (const [name, render] of Object.entries(examples)) {
    if (typeof render !== 'function') {
      throw new Error(
        `the example "${name}" of the target "${target.name}" must be a function`,
      )
    }
  }
  const { maxOpen = {} } = target
  for (const [name, limit] of Object.entries(maxOpen)) {
    if (!Object.hasOwn(examples, name)) {
      throw new Error(
        `maxOpen names "${name}", which is not an example of the target "${target.name}"`,
      )
    }
    if (!Number.isInteger(limit) || limit < 0) {
      throw new Error(
        `maxOpen for "${name}" of the target "${target.name}" must be a whole number`,
      )
    }
  }
  validateModules(target)
  return target
}

/**
 * Checks the target's `modules`: the `reference` target names none; every
 * other target names a non-empty list of distinct, relative POSIX paths.
 *
 * @param {Target} target
 */
function validateModules(target) {
  const { name, modules } = target
  if (name === 'reference') {
    if (modules !== undefined) {
      throw new Error(
        'the target "reference" must not name modules: its script is a harness self-test',
      )
    }
    return
  }
  if (!Array.isArray(modules) || modules.length === 0) {
    throw new Error(
      `the target "${name}" needs a non-empty modules array naming the behaviour modules it implements`,
    )
  }
  const seen = new Set()
  for (const path of modules) {
    if (
      typeof path !== 'string' ||
      path === '' ||
      path.startsWith('/') ||
      path.includes('\\') ||
      path.split('/').includes('..')
    ) {
      throw new Error(
        `a module of the target "${name}" must be a relative POSIX path without "..": ${JSON.stringify(path)}`,
      )
    }
    if (seen.has(path)) {
      throw new Error(`the target "${name}" names the module "${path}" twice`)
    }
    seen.add(path)
  }
}

/**
 * The behaviour code: the sorted, de-duplicated union of the modules the given
 * targets name.
 *
 * @param {Target[]} targets
 * @returns {string[]}
 */
export function behaviourCode(targets) {
  return [...new Set(targets.flatMap((target) => target.modules ?? []))].sort()
}

/**
 * Checks a feature against the declared targets: each `@target:<name>` names a
 * declared target, the feature declares one, and each target provides every
 * example the feature's steps name.
 *
 * @param {any} feature
 * @param {string} file
 * @param {{ name: string, line: number }[]} examples
 * @param {Target[]} targets
 */
export function checkTargetContract(feature, file, examples, targets) {
  const problems = []
  const declared = featureTags(feature)
    .filter((tag) => tag.name.startsWith('@target:'))
    .map((tag) => ({ name: tag.name.slice('@target:'.length), line: tag.line }))
  if (declared.length === 0) {
    problems.push({
      file,
      line: feature.location.line,
      message:
        'the feature declares no @target:<name> tag, so it would run against nothing',
    })
  }
  for (const { name, line } of declared) {
    const target = targets.find((each) => each.name === name)
    if (!target) {
      problems.push({
        file,
        line,
        message: `@target:${name} names no declared target`,
      })
      continue
    }
    for (const example of examples) {
      if (!Object.hasOwn(target.examples, example.name)) {
        problems.push({
          file,
          line: example.line,
          message: `the example "${example.name}" is not provided by the target "${name}"`,
        })
      }
    }
  }
  return problems
}
