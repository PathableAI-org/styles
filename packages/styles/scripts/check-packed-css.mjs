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
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, posix, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'

import postcss from 'postcss'
import selectorParser from 'postcss-selector-parser'

import { relativeUrls } from './build-css-modules.mjs'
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

const INTERNAL_PREFIX = 'dist/internal/'

/** The classes in the selectors of `css` that belong to the page `slug`: `pathable-<slug>` and its elements and modifiers. */
function classesOfPage(css, slug) {
  const own = new RegExp(`^pathable-${slug}(?:__|--|$)`, 'u')
  const classes = new Set()
  postcss.parse(css).walkRules((rule) => {
    selectorParser((selectors) => {
      selectors.walkClasses((node) => {
        if (own.test(node.value)) classes.add(node.value)
      })
    }).processSync(rule.selector)
  })
  return classes
}

/**
 * The problems of the internal stylesheets of a packed package. `files` maps a
 * package-relative path to its text, for every CSS file and
 * `dist/css/manifest.json`; `sources` lists the page slugs that have a source
 * `src/internal/` entry. Each slug needs `dist/internal/<slug>.css`, and the
 * classes it defines for its page (`pathable-<slug>` and its elements and
 * modifiers) may appear in no CSS file outside `dist/internal/` and not in the
 * CSS file manifest, so an internal file stays out of every public bundle,
 * module and entry point.
 */
export function internalCssProblems(
  files,
  sources,
  packedPaths = files.keys(),
) {
  const problems = []
  for (const slug of sources) {
    const path = `${INTERNAL_PREFIX}${slug}.css`
    if (!files.has(path)) {
      problems.push(`the packed package lacks ${path}`)
      continue
    }
    const packed = new Set(packedPaths)
    for (const url of relativeUrls(files.get(path))) {
      if (!packed.has(posix.join(INTERNAL_PREFIX, url))) {
        problems.push(
          `${path} names ${url}, which is not a file of the packed package: inline the asset as a data URI`,
        )
      }
    }
    const classes = classesOfPage(files.get(path), slug)
    if (classes.size === 0) {
      problems.push(`${path} defines no pathable-${slug} class`)
    }
    for (const [other, text] of files) {
      if (other.startsWith(INTERNAL_PREFIX)) continue
      const found = other.endsWith('.css')
        ? classesOfPage(text, slug)
        : new Set([...classes].filter((name) => text.includes(name)))
      for (const name of [...found].sort()) {
        problems.push(
          `${other} holds .${name}, an internal class of ${path}: the internal file stays out of every public CSS file and the CSS file manifest`,
        )
      }
    }
  }
  return problems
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
