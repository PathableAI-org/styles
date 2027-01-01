/** The rules the CSS files of the packed styles package keep. */

import { posix } from 'node:path'

import postcss, { type AtRule } from 'postcss'
import selectorParser from 'postcss-selector-parser'

import { relativeUrls } from './css-reader.ts'
import { isUsaNode } from './usa-selectors.ts'

/** The complex selectors in `css` that name a `usa-` class or class attribute value. */
export function usaSelectors(css: string): Array<string> {
  const found: Array<string> = []
  postcss.parse(css).walkRules((rule) => {
    if (
      rule.parent?.type === 'atrule' &&
      /keyframes$/iu.test((rule.parent as AtRule).name)
    )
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
function classesOfPage(css: string, slug: string) {
  const own = new RegExp(`^pathable-${slug}(?:__|--|$)`, 'u')
  const classes = new Set<string>()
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
  files: ReadonlyMap<string, string>,
  sources: ReadonlyArray<string>,
  packedPaths: Iterable<string> = files.keys(),
): Array<string> {
  const problems: Array<string> = []
  for (const slug of sources) {
    const path = `${INTERNAL_PREFIX}${slug}.css`
    const css = files.get(path)
    if (css === undefined) {
      problems.push(`the packed package lacks ${path}`)
      continue
    }
    const packed = new Set(packedPaths)
    for (const url of relativeUrls(css)) {
      if (!packed.has(posix.join(INTERNAL_PREFIX, url))) {
        problems.push(
          `${path} names ${url}, which is not a file of the packed package: inline the asset as a data URI`,
        )
      }
    }
    const classes = classesOfPage(css, slug)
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
