/** What the checks and the build read from compiled CSS. */

import postcss from 'postcss'
import selectorParser from 'postcss-selector-parser'

/** The class names a selector list names, anywhere in it (`:is()` and `:not()` included). */
export function classesInSelector(selector: string): Set<string> {
  const classes = new Set<string>()
  selectorParser((selectors) => {
    selectors.walkClasses((node) => {
      classes.add(node.value)
    })
  }).processSync(selector)
  return classes
}

/**
 * Parses compiled CSS into the facts the checks use: every class that appears
 * in a rule's selector. Comments are not rules, so a class named only in a
 * comment is not found.
 */
export function readCss(css: string): { classes: Set<string> } {
  const classes = new Set<string>()

  postcss.parse(css).walkRules((rule) => {
    for (const name of classesInSelector(rule.selector)) classes.add(name)
  })
  return { classes }
}

/** The relative, non-data url() targets in CSS, without query or fragment. */
export function relativeUrls(css: string): Set<string> {
  const urls = new Set<string>()
  for (const match of css.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/gu)) {
    const url = (match[2] ?? '').trim()
    if (url === '' || /^(?:data:|[a-z][a-z0-9+.-]*:|\/)/iu.test(url)) continue
    urls.add(url.split(/[?#]/u, 1)[0] ?? '')
  }
  return urls
}
