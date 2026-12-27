/**
 * Conformance targets: the implementations a behaviour specification governs.
 */

import { featureTags } from '@pathableai/behaviour-specification'
import { interactivePackages } from '@pathableai/component-pages'

/**
 * The packages that ship no behaviour code, so their interactive
 * implementations need no conformance target. Today only the styles package:
 * it ships CSS and no JavaScript. Removing an entry is the deliberate step when
 * that package gains JavaScript; a person approves it, because this file is an
 * oracle path.
 */
export const PACKAGES_WITHOUT_BEHAVIOUR_CODE = Object.freeze([
  '@pathableai/styles',
])

/**
 * The npm package of a component page's `implementations` key: the key is the
 * package's name under `@pathableai/`.
 *
 * @param {string} key
 * @returns {string}
 */
export const packageOfImplementation = (key) => `@pathableai/${key}`

/**
 * @typedef {{
 *   name: string,
 *   examples: Record<string, (page: any, options?: { panels?: number, open?: number[] }) => Promise<void>>,
 *   maxOpen?: Record<string, number>,
 *   configurable?: boolean,
 *   modules?: string[],
 *   clientModules?: string[],
 *   package?: string,
 *   shards?: number,
 * }} Target
 *
 * An example renders its default configuration when it gets no options. A
 * `configurable` target's examples also take a walk configuration, a panel
 * count and the 1-based panels that start open, so an invariant walk draws
 * random ones; any other target's examples take no options. `maxOpen` names
 * the examples that start with at most that many panels open, such as a
 * single-open accordion, so a walk draws no larger set; only a configurable
 * target may name any.
 * `modules` are the repository-relative POSIX paths of the behaviour modules
 * the target implements. Every target but `reference` names at least one;
 * `reference` names none, because its script is a harness self-test. The
 * oracle guard reads the declared targets' modules as the behaviour code.
 * `clientModules` are those of the target's `modules` that hold client code
 * (`'use client'`), each named once; `reference` declares none. The harness's
 * allowed client modules are computed from them.
 * `package` is the npm package the target belongs to. Every target but
 * `reference` declares one, and its modules must belong to it; `reference`
 * ships in no package and declares none.
 * `shards` is the positive whole number of CI jobs a React target's tests are
 * split between, 1 when absent. `reference` declares none: CI's workflow sets
 * its count.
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
  const { configurable } = target
  if (configurable !== undefined && typeof configurable !== 'boolean') {
    throw new Error(
      `configurable of the target "${target.name}" must be a boolean`,
    )
  }
  const { maxOpen = {} } = target
  if (!configurable && Object.keys(maxOpen).length > 0) {
    throw new Error(
      `the target "${target.name}" is not configurable, so maxOpen bounds nothing`,
    )
  }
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
  validatePackage(target)
  validateModules(target)
  validateClientModules(target)
  validateShards(target)
  return target
}

/**
 * Checks the target's optional `shards`: the `reference` target declares none;
 * every other target's is a positive whole number.
 *
 * @param {Target} target
 */
function validateShards(target) {
  const { name, shards } = target
  if (shards === undefined) return
  if (name === 'reference') {
    throw new Error(
      'the target "reference" must not declare shards: the CI workflow sets its count',
    )
  }
  if (!Number.isInteger(shards) || shards < 1) {
    throw new Error(
      `shards of the target "${name}" must be a positive whole number`,
    )
  }
}

/**
 * Checks the target's optional `clientModules`: the `reference` target declares
 * none; every other target's are distinct entries of its `modules`.
 *
 * @param {Target} target
 */
function validateClientModules(target) {
  const { name, modules, clientModules } = target
  if (clientModules === undefined) return
  if (name === 'reference') {
    throw new Error(
      'the target "reference" must not declare clientModules: it names no modules',
    )
  }
  if (!Array.isArray(clientModules)) {
    throw new Error(`clientModules of the target "${name}" must be an array`)
  }
  const seen = new Set()
  for (const path of clientModules) {
    if (!modules.includes(path)) {
      throw new Error(
        `a client module of the target "${name}" must be one of its modules: ${JSON.stringify(path)}`,
      )
    }
    if (seen.has(path)) {
      throw new Error(
        `the target "${name}" names the client module "${path}" twice`,
      )
    }
    seen.add(path)
  }
}

/**
 * Checks the target's `package`: the `reference` target declares none; every
 * other target declares a non-empty string.
 *
 * @param {Target} target
 */
function validatePackage(target) {
  const { name, package: packageName } = target
  if (name === 'reference') {
    if (packageName !== undefined) {
      throw new Error(
        'the target "reference" must not declare a package: it ships in none',
      )
    }
    return
  }
  if (typeof packageName !== 'string' || packageName === '') {
    throw new Error(
      `the target "${name}" needs a package naming the npm package it belongs to`,
    )
  }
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
 * The targets a feature declares with feature-level `@target:<name>` tags, in
 * order: the one place the tag is read.
 *
 * @param {any} feature
 * @returns {{ name: string, line: number }[]}
 */
export function targetTags(feature) {
  return featureTags(feature)
    .filter((tag) => tag.name.startsWith('@target:'))
    .map((tag) => ({ name: tag.name.slice('@target:'.length), line: tag.line }))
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
  const declared = targetTags(feature)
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

/**
 * Checks that each target's behaviour modules belong to its declared package.
 *
 * @param {Target[]} targets
 * @param {(path: string) => string | undefined} packageOf The name of the
 *   package that owns a repository-relative path.
 * @returns {{ message: string }[]}
 */
export function checkTargetPackages(targets, packageOf) {
  const problems = []
  for (const target of targets) {
    for (const module of target.modules ?? []) {
      const found = packageOf(module)
      if (found !== target.package) {
        problems.push({
          message: `the module "${module}" of the target "${target.name}" belongs to ${found ?? 'no package'}, not its declared package ${target.package}`,
        })
      }
    }
  }
  return problems
}

/**
 * Checks conformance coverage: each interactive implementation of a page, in a
 * package that ships behaviour code, has a declared target of that package
 * among the targets the page's behaviour specification tags.
 *
 * @param {{ page: any, file: string, targets: string[] }[]} specifications
 * @param {Target[]} targets
 * @returns {{ file: string, message: string }[]}
 */
export function checkCoverage(specifications, targets) {
  const problems = []
  for (const { page, file, targets: tagged } of specifications) {
    for (const key of interactivePackages(page)) {
      const packageName = packageOfImplementation(key)
      if (PACKAGES_WITHOUT_BEHAVIOUR_CODE.includes(packageName)) continue
      const covered = targets.some(
        (target) =>
          tagged.includes(target.name) && target.package === packageName,
      )
      if (!covered) {
        problems.push({
          file,
          message: `the page "${page.slug}" has an interactive implementation "${key}" in ${packageName}, but its behaviour specification tags no declared target of that package: declare a target with package ${packageName} and tag the specification with it`,
        })
      }
    }
  }
  return problems
}

/**
 * Checks that each declared target is tagged by at least one behaviour
 * specification, so that no declared target is never run.
 *
 * @param {{ page: any, file: string, targets: string[] }[]} specifications
 * @param {Target[]} targets
 * @returns {{ message: string }[]}
 */
export function checkTargetsTagged(specifications, targets) {
  const problems = []
  for (const target of targets) {
    const tagged = specifications.some((specification) =>
      specification.targets.includes(target.name),
    )
    if (!tagged) {
      problems.push({
        message: `the target "${target.name}" is tagged by no behaviour specification, so it would never be run: tag a specification with @target:${target.name} or remove the target`,
      })
    }
  }
  return problems
}
