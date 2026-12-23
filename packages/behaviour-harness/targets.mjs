/**
 * The declared conformance targets: those of every `*.mjs` file directly in
 * `targets/`, each of which exports a non-empty `targets` array. Importing
 * this module throws when a file or a declaration is wrong, so no consumer
 * runs with part of the targets.
 */

import { readdirSync } from 'node:fs'
import { defineTarget } from './target.mjs'

/**
 * The targets the given target files declare, in the files' order. Throws an
 * Error naming every problem: no target file at all, a file with no `targets`
 * array or an empty one, an entry that is not a target, and a name declared
 * twice.
 *
 * @param {{ file: string, module: { targets?: unknown } }[]} entries
 * @returns {import('./target.mjs').Target[]}
 */
export function collectTargets(entries) {
  const problems = []
  const collected = []
  const declaredIn = new Map()
  if (entries.length === 0) problems.push('no target file declares a target')
  for (const { file, module } of entries) {
    const { targets: declared } = module
    if (!Array.isArray(declared) || declared.length === 0) {
      problems.push(`${file} must export a non-empty targets array`)
      continue
    }
    for (const [index, entry] of declared.entries()) {
      let target
      try {
        target = defineTarget(entry)
      } catch (error) {
        problems.push(
          `${file}: targets[${index}] is not a target: ${error.message}`,
        )
        continue
      }
      const first = declaredIn.get(target.name)
      if (first !== undefined) {
        problems.push(
          `the target "${target.name}" is declared twice, in ${first} and ${file}`,
        )
        continue
      }
      declaredIn.set(target.name, file)
      collected.push(target)
    }
  }
  if (problems.length > 0) {
    throw new Error(
      `the conformance target declarations are wrong:\n${problems.join('\n')}`,
    )
  }
  return collected
}

const directory = new URL('./targets/', import.meta.url)
const files = readdirSync(directory, { withFileTypes: true })
  .filter((entry) => !entry.isDirectory() && entry.name.endsWith('.mjs'))
  .map((entry) => entry.name)
  .sort()

/** @type {import('./target.mjs').Target[]} */
export const targets = collectTargets(
  await Promise.all(
    files.map(async (name) => ({
      file: `targets/${name}`,
      module: await import(new URL(name, directory).href),
    })),
  ),
)
