/**
 * Conformance targets: the implementations a behaviour specification governs.
 */

import { featureTags } from './parse.mjs'

/**
 * @typedef {{
 *   name: string,
 *   examples: Record<string, (page: any) => Promise<void>>,
 * }} Target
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
  return target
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
