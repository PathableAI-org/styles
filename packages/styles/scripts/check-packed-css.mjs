/**
 * Fails when any CSS file in the packed package has a selector that only
 * USWDS (`usa-`) markup can match: a `usa-` class, with or without a
 * responsive prefix, or a `[class…=…usa-…]` attribute selector, anywhere in a
 * selector, pseudo-class arguments included. The package styles `pathable-`
 * classes only.
 *
 *   node scripts/check-packed-css.mjs    (from packages/styles, after the
 *                                          rest of `build`)
 *
 * It packs the package with `pnpm pack` into a temporary directory, so it
 * reads exactly the files a consumer installs, then removes the directory.
 */

import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'

import { internalCssProblems, usaSelectors } from '@pathableai/styles-build/css'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function cssFiles(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.css'))
    .map((entry) => join(entry.parentPath, entry.name))
}

/** Packs the package and returns `{ file, selectors }` for each packed CSS file with a `usa-` selector. */
export function checkPackedCss() {
  const work = mkdtempSync(join(tmpdir(), 'pathable-styles-pack-'))
  try {
    execFileSync('pnpm', ['pack', '--pack-destination', work], {
      cwd: packageRoot,
      stdio: 'ignore',
    })
    const tarball = readdirSync(work).find((name) => name.endsWith('.tgz'))
    if (!tarball) throw new Error('pnpm pack wrote no tarball')
    execFileSync('tar', ['-xzf', join(work, tarball), '-C', work])
    const unpacked = join(work, 'package')
    const files = cssFiles(unpacked)
    if (files.length === 0) throw new Error('the packed package has no CSS')
    const texts = new Map(
      [...files, join(unpacked, 'dist/css/manifest.json')].map((file) => [
        relative(unpacked, file),
        readFileSync(file, 'utf8'),
      ]),
    )
    const internalDir = join(packageRoot, 'src/internal')
    const sources = existsSync(internalDir)
      ? readdirSync(internalDir, { withFileTypes: true })
          .map((entry) =>
            entry.isDirectory()
              ? undefined
              : entry.name.replace(/^_/u, '').replace(/\.scss$/u, ''),
          )
          .filter(Boolean)
      : []
    return {
      internal: internalCssProblems(
        texts,
        sources,
        readdirSync(unpacked, { recursive: true }).map((path) =>
          path.split(sep).join('/'),
        ),
      ),
      checked: files.length,
      failures: files
        .map((file) => ({
          file: relative(unpacked, file),
          selectors: usaSelectors(readFileSync(file, 'utf8')),
        }))
        .filter(({ selectors }) => selectors.length > 0),
    }
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { checked, failures, internal } = checkPackedCss()
  if (internal.length > 0) {
    for (const problem of internal)
      console.error(`[check-packed-css] ${problem}`)
    process.exit(1)
  }
  if (failures.length > 0) {
    for (const { file, selectors } of failures) {
      console.error(
        `[check-packed-css] ${file} has ${selectors.length} usa- selector(s), for example ${selectors.slice(0, 3).join(' | ')}`,
      )
    }
    process.exit(1)
  }
  console.log(
    `[check-packed-css] ${checked} packed CSS files have no usa- selector`,
  )
}
