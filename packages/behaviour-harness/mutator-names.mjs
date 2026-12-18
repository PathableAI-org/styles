/**
 * The names of every mutator StrykerJS knows. `@stryker-mutator/instrumenter`
 * does not export the list, so it is read from the installed package's
 * mutators folder, where each `*-mutator.js` file declares `name: '<Name>'`;
 * the list is never typed by hand and follows the installed version.
 */

import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** @returns {string[]} The mutator names, sorted. */
export function allMutatorNames() {
  const folder = join(
    dirname(
      fileURLToPath(
        import.meta.resolve('@stryker-mutator/instrumenter/package.json'),
      ),
    ),
    'dist',
    'src',
    'mutators',
  )
  const names = readdirSync(folder)
    .filter((file) => file.endsWith('-mutator.js'))
    .map(
      (file) =>
        /^\s+name: '(\w+)',?$/m.exec(
          readFileSync(join(folder, file), 'utf8'),
        )?.[1],
    )
  // `node-mutator.js` declares the interface, not a mutator: it has no name.
  const found = names.filter((name) => name !== undefined)
  if (found.length === 0) {
    throw new Error(`could not read the mutator names from ${folder}`)
  }
  return found.sort()
}
