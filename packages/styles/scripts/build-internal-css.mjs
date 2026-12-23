/**
 * Builds every internal component stylesheet: each top-level file
 * `src/internal/_<slug>.scss` is compiled to `dist/internal/<slug>.css`, then
 * has its usa- selectors stripped (scripts/strip-usa-selectors.mjs) and its
 * USWDS icons inlined (scripts/inline-internal-icons.mjs). Subdirectories of
 * `src/internal/` hold partials and are not entries.
 *
 *   node scripts/build-internal-css.mjs    (from packages/styles, in `build`;
 *                                           needs `sass` on PATH, as pnpm
 *                                           scripts have it)
 *
 * scripts/check-packed-css.mjs keeps its own, wider rule: it requires packed
 * output for every top-level file of `src/internal/`, so a file this script
 * skips, such as one without the leading underscore, still fails the build.
 */

import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const ENTRY = /^_(.+)\.scss$/u

/** The slugs of the internal stylesheet entries of the package at `root`, sorted. */
function internalSlugs(root = packageRoot) {
  const dir = join(root, 'src/internal')
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => ENTRY.exec(entry.name)?.[1])
    .filter(Boolean)
    .sort()
}

function run(command, args) {
  execFileSync(command, args, { cwd: packageRoot, stdio: 'inherit' })
}

function main() {
  const outputs = internalSlugs().map((slug) => {
    const output = `dist/internal/${slug}.css`
    run('sass', [
      '--quiet-deps',
      '--load-path=node_modules/@uswds/uswds/packages',
      `src/internal/_${slug}.scss`,
      output,
    ])
    return output
  })
  run(process.execPath, ['scripts/strip-usa-selectors.mjs', ...outputs])
  run(process.execPath, ['scripts/inline-internal-icons.mjs', ...outputs])
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
