/**
 * Removes every selector that only USWDS (`usa-`) markup can match from
 * compiled CSS, so the package styles `pathable-` classes only.
 *
 * Each component wrapper takes the USWDS rules by `@extend .usa-*`, which
 * keeps the `.usa-*` selector beside the `.pathable-*` one. USWDS writes its
 * component rules as `.usa-*` class selectors, not placeholders, so the
 * wrappers cannot avoid them in Sass; the build removes them after Sass.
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
 * `stripUsaSelectors` fails, so a rule never moves in the cascade.
 */

import { basename } from 'node:path'

import { Result, Schema } from 'effect'
import postcss, { type Container, type Document, type Root } from 'postcss'
import selectorParser from 'postcss-selector-parser'

/** Removing the `usa-` parts of a selector would change its specificity. */
export class SpecificityChanged extends Schema.TaggedError<SpecificityChanged>()(
  'SpecificityChanged',
  { before: Schema.String, after: Schema.String },
) {
  override get message(): string {
    return `removing usa- selectors changes the specificity of ${this.before} to that of ${this.after}`
  }
}

/** Whether a class name is a `usa-` class, with or without a responsive prefix (`tablet:usa-…`). */
export const isUsaClassName = (name: string): boolean =>
  /(?:^|:)usa-/u.test(name)

/**
 * Whether a selector node only matches markup that has a `usa-` class: a
 * `usa-` class, or an attribute selector on `class` whose value names `usa-`.
 */
export function isUsaNode(node: selectorParser.Node): boolean {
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

type Specificity = [number, number, number]

/** Specificity of a complex selector node as `[ids, classes, types]`. */
function specificity(selector: selectorParser.Selector): Specificity {
  const total: Specificity = [0, 0, 0]
  const add = ([a, b, c]: Specificity) => {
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

const compare = (a: Specificity, b: Specificity) =>
  a[0] - b[0] || a[1] - b[1] || a[2] - b[2]

function pseudoSpecificity(node: selectorParser.Pseudo): Specificity {
  const name = (node.value ?? '').toLowerCase()
  if (name.startsWith('::') || LEGACY_PSEUDO_ELEMENTS.has(name)) {
    return [0, 0, 1]
  }
  if (name === ':where') return [0, 0, 0]
  if (name === ':not' || LIST_PSEUDOS.has(name)) {
    return node.nodes
      .map((child) => specificity(child as selectorParser.Selector))
      .reduce<Specificity>(
        (max, s) => (compare(s, max) > 0 ? s : max),
        [0, 0, 0],
      )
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
function stripSelector(selector: selectorParser.Selector): boolean {
  for (const node of [...selector.nodes]) {
    if (node.type !== 'pseudo' || node.nodes.length === 0) continue
    const name = (node.value ?? '').toLowerCase()
    if (name !== ':not' && !LIST_PSEUDOS.has(name)) continue
    const count = node.nodes.length
    for (const argument of [...node.nodes] as Array<selectorParser.Selector>) {
      if (!stripSelector(argument)) argument.remove()
    }
    if (node.nodes.length > 0) {
      // The new first argument keeps the space it had after a comma.
      if (node.nodes.length < count) {
        const first = node.first as selectorParser.Selector
        first.first!.spaces.before = ''
      }
      continue
    }
    if (name !== ':not') return false
    node.append(
      selectorParser.selector({ value: '' }).append(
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

const inKeyframes = (rule: postcss.Rule) =>
  rule.parent?.type === 'atrule' &&
  /keyframes$/iu.test((rule.parent as postcss.AtRule).name)

/** What `stripUsaSelectors` removed. */
export interface StripCounts {
  selectors: number
  rules: number
  blocks: number
}

/**
 * Removes `usa-`-only selectors from a PostCSS root in place. Returns the
 * number of complex selectors and rules removed. Fails if a kept selector's
 * specificity changes, and the root is then partly rewritten.
 */
export function stripUsaSelectors(
  root: Root,
): Result.Result<StripCounts, SpecificityChanged> {
  const counts: StripCounts = { selectors: 0, rules: 0, blocks: 0 }
  const emptied = new Set<Container | Document | undefined>()
  let changed: SpecificityChanged | undefined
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
          changed ??= new SpecificityChanged({
            before: text,
            after: selector.toString().trim(),
          })
        }
      }
    }).processSync(rule.selector)
    if (changed) return false
    if (result.trim() === '') {
      emptied.add(rule.parent)
      rule.remove()
      counts.rules++
    } else if (result !== rule.selector) {
      rule.selector = result.replace(/^\s+/u, '')
    }
    return undefined
  })
  if (changed) return Result.fail(changed)
  // Remove each at-rule block left with no rule, then any parent it empties.
  let pending = [...emptied]
  while (pending.length > 0) {
    const next: Array<Container | Document | undefined> = []
    for (const block of pending) {
      if (block?.type !== 'atrule') continue
      const atRule = block as postcss.AtRule
      if (!atRule.nodes) continue
      if (atRule.nodes.some((node) => node.type !== 'comment')) continue
      next.push(atRule.parent)
      atRule.remove()
      counts.blocks++
    }
    pending = next
  }
  return Result.succeed(counts)
}

/** The rewrite of one compiled CSS file: nothing to write when no selector was removed. */
export interface Stripped {
  readonly counts: StripCounts
  readonly output:
    { readonly css: string; readonly map: string | undefined } | undefined
}

/**
 * The new text of the compiled CSS file at the absolute path `file`, and of
 * its source map when `map` is the text of one.
 */
export function stripFile(
  file: string,
  css: string,
  map: string | undefined,
): Result.Result<Stripped, SpecificityChanged> {
  // The previous map is passed in, so PostCSS reads none from disk.
  const root = postcss.parse(css, {
    from: file,
    map: map === undefined ? false : { prev: map },
  })
  return Result.map(stripUsaSelectors(root), (counts) => {
    if (counts.selectors === 0) return { counts, output: undefined }
    const result = root.toResult({
      from: file,
      to: file,
      map:
        map === undefined
          ? false
          : {
              prev: map,
              inline: false,
              annotation: `${basename(file)}.map`,
            },
    })
    return {
      counts,
      output: {
        // PostCSS drops the newline sass ends the file with; keep the file as sass wrote it.
        css:
          css.endsWith('\n') && !result.css.endsWith('\n')
            ? `${result.css}\n`
            : result.css,
        map: map === undefined ? undefined : result.map.toString(),
      },
    }
  })
}
