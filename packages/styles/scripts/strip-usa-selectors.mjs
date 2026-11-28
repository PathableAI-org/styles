/**
 * Removes every selector that only USWDS (`usa-`) markup can match from
 * compiled CSS, so the package styles `pathable-` classes only.
 *
 * Each component wrapper takes the USWDS rules by `@extend .usa-*`, which
 * keeps the `.usa-*` selector beside the `.pathable-*` one. USWDS writes its
 * component rules as `.usa-*` class selectors, not placeholders, so the
 * wrappers cannot avoid them in Sass; this step removes them after the build.
 *
 * The removal keeps what every selector matches on markup that carries no
 * `usa-` class:
 *
 * - A complex selector with a `usa-` class, or a `[class…=…usa-…]` attribute
 *   selector, outside a pseudo-class argument never matches such markup and is
 *   removed. A rule left with no selector is removed, and so is an at-rule
 *   block left with no rule.
 * - In `:is()`, `:where()`, `:matches()` and `:has()`, an argument that never
 *   matches is removed; a pseudo-class left with no argument never matches, so
 *   its complex selector is removed.
 * - In `:not()`, an argument that never matches is removed. A `:not()` left
 *   with no argument gets `NEVER_MATCHES` instead, so it still matches every
 *   element and keeps the specificity of the class it held.
 *
 * Every complex selector that is kept must keep its specificity, or
 * `stripUsaSelectors` throws, so a rule never moves in the cascade.
 *
 *   node scripts/strip-usa-selectors.mjs <file.css>...   (from packages/styles,
 *     after the sass bundles in `build`; rewrites each file and its source map)
 *
 * The pure functions are exported for scripts/strip-usa-selectors.test.mjs;
 * the files are rewritten only when this file is the entry point.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'

import postcss from 'postcss'
import selectorParser from 'postcss-selector-parser'

/** Whether a class name is a `usa-` class, with or without a responsive prefix (`tablet:usa-…`). */
export const isUsaClassName = (name) => /(?:^|:)usa-/u.test(name)

/**
 * Whether a selector node only matches markup that has a `usa-` class: a
 * `usa-` class, or an attribute selector on `class` whose value names `usa-`.
 */
export function isUsaNode(node) {
  if (node.type === 'class') return isUsaClassName(node.value)
  if (node.type === 'attribute') {
    return (
      node.attribute.toLowerCase() === 'class' && /usa-/u.test(node.value ?? '')
    )
  }
  return false
}

const LIST_PSEUDOS = new Set([':is', ':where', ':matches', ':has'])
const LEGACY_PSEUDO_ELEMENTS = new Set([
  ':before',
  ':after',
  ':first-line',
  ':first-letter',
])

/** Specificity of a complex selector node as `[ids, classes, types]`. */
export function specificity(selector) {
  const total = [0, 0, 0]
  const add = ([a, b, c]) => {
    total[0] += a
    total[1] += b
    total[2] += c
  }
  for (const node of selector.nodes) {
    if (node.type === 'id') add([1, 0, 0])
    else if (node.type === 'class' || node.type === 'attribute') add([0, 1, 0])
    else if (node.type === 'tag') add([0, 0, 1])
    else if (node.type === 'pseudo') add(pseudoSpecificity(node))
  }
  return total
}

const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]

function pseudoSpecificity(node) {
  const name = node.value.toLowerCase()
  if (name.startsWith('::') || LEGACY_PSEUDO_ELEMENTS.has(name)) {
    return [0, 0, 1]
  }
  if (name === ':where') return [0, 0, 0]
  if (name === ':not' || LIST_PSEUDOS.has(name)) {
    return node.nodes
      .map(specificity)
      .reduce((max, s) => (compare(s, max) > 0 ? s : max), [0, 0, 0])
  }
  return [0, 1, 0]
}

/**
 * A `:not()` argument that never matches any element: `~=` with an empty
 * value represents nothing (Selectors Level 3, 6.3.1). It stands in for the
 * removed arguments of a `:not()` and has the specificity of one class, as
 * the `usa-` class it replaces did.
 */
export const NEVER_MATCHES = '[class~=""]'

/**
 * Removes the parts of `selector` (a complex selector node) that only `usa-`
 * markup can match. Returns false when the selector can never match markup
 * without a `usa-` class, so the caller removes it.
 */
export function stripSelector(selector) {
  for (const node of [...selector.nodes]) {
    if (node.type !== 'pseudo' || node.nodes.length === 0) continue
    const name = node.value.toLowerCase()
    if (name !== ':not' && !LIST_PSEUDOS.has(name)) continue
    const count = node.nodes.length
    for (const argument of [...node.nodes]) {
      if (!stripSelector(argument)) argument.remove()
    }
    if (node.nodes.length > 0) {
      // The new first argument keeps the space it had after a comma.
      if (node.nodes.length < count) node.first.first.spaces.before = ''
      continue
    }
    if (name !== ':not') return false
    node.append(
      selectorParser.selector().append(
        selectorParser.attribute({
          attribute: 'class',
          operator: '~=',
          value: '""',
          quoteMark: '"',
          raws: { value: '""' },
        }),
      ),
    )
  }
  return !selector.nodes.some(isUsaNode)
}

const inKeyframes = (rule) =>
  rule.parent?.type === 'atrule' && /keyframes$/iu.test(rule.parent.name)

/**
 * Removes `usa-`-only selectors from a PostCSS root in place. Returns the
 * number of complex selectors and rules removed. Throws if a kept selector's
 * specificity changes.
 */
export function stripUsaSelectors(root) {
  const counts = { selectors: 0, rules: 0, blocks: 0 }
  const emptied = new Set()
  root.walkRules((rule) => {
    if (inKeyframes(rule)) return
    const result = selectorParser((selectors) => {
      for (const selector of [...selectors.nodes]) {
        const before = specificity(selector)
        const text = selector.toString().trim()
        if (!stripSelector(selector)) {
          selector.remove()
          counts.selectors++
        } else if (compare(specificity(selector), before) !== 0) {
          throw new Error(
            `removing usa- selectors changes the specificity of ${text} to that of ${selector.toString().trim()}`,
          )
        }
      }
    }).processSync(rule.selector)
    if (result.trim() === '') {
      emptied.add(rule.parent)
      rule.remove()
      counts.rules++
    } else if (result !== rule.selector) {
      rule.selector = result.replace(/^\s+/u, '')
    }
  })
  // Remove each at-rule block left with no rule, then any parent it empties.
  let pending = [...emptied]
  while (pending.length > 0) {
    const next = []
    for (const block of pending) {
      if (block.type !== 'atrule' || !block.nodes) continue
      if (block.nodes.some((node) => node.type !== 'comment')) continue
      next.push(block.parent)
      block.remove()
      counts.blocks++
    }
    pending = next
  }
  return counts
}

/** Rewrites one compiled CSS file and its source map, if it has one, when it has a usa- selector. */
export function stripFile(file) {
  const css = readFileSync(file, 'utf8')
  const mapFile = `${file}.map`
  const hasMap = existsSync(mapFile)
  const root = postcss.parse(css, { from: file })
  const counts = stripUsaSelectors(root)
  if (counts.selectors === 0) return counts
  const result = root.toResult({
    from: file,
    to: file,
    map: hasMap
      ? {
          prev: readFileSync(mapFile, 'utf8'),
          inline: false,
          annotation: `${basename(file)}.map`,
        }
      : false,
  })
  // PostCSS drops the newline sass ends the file with; keep the file as sass wrote it.
  writeFileSync(
    file,
    css.endsWith('\n') && !result.css.endsWith('\n')
      ? `${result.css}\n`
      : result.css,
  )
  if (hasMap) writeFileSync(mapFile, result.map.toString())
  return counts
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const file of process.argv.slice(2)) {
    const { selectors, rules, blocks } = stripFile(resolve(file))
    console.log(
      `[strip-usa-selectors] ${file}: removed ${selectors} usa- selectors, ${rules} rules and ${blocks} empty blocks`,
    )
  }
}
