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
 * `usaSelectors` is exported for scripts/strip-usa-selectors.test.mjs.
 */

import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'

import postcss from 'postcss'
import selectorParser from 'postcss-selector-parser'

import { isUsaNode } from './strip-usa-selectors.mjs'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** The complex selectors in `css` that name a `usa-` class or class attribute value. */
export function usaSelectors(css) {
  const found = []
  postcss.parse(css).walkRules((rule) => {
    if (rule.parent?.type === 'atrule' && /keyframes$/iu.test(rule.parent.name))
      return
    selectorParser((selectors) => {
      selectors.each((selector) => {
        let usa = false
        selector.walk((node) => {
          if (isUsaNode(node)) usa = true
        })
        if (usa) found.push(selector.toString().trim())
      })
    }).processSync(rule.selector)
  })
  return found
}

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
    return {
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
  const { checked, failures } = checkPackedCss()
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
