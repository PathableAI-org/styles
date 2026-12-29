/**
 * A rule-level diff of two compiled stylesheets, and what a set of changed
 * rules touches: the classes their selectors require and the conditions
 * worth capturing. Pure functions; the caller passes in CSS text.
 */

import { createRequire } from 'node:module'

/** The parts of a PostCSS node this module reads. */
type CssNode =
  | {
      readonly type: 'decl'
      readonly prop: string
      readonly value: string
      readonly important?: boolean
    }
  | {
      readonly type: 'rule'
      readonly selector: string
      readonly selectors: ReadonlyArray<string>
      readonly nodes?: ReadonlyArray<CssNode>
    }
  | {
      readonly type: 'atrule'
      readonly name: string
      readonly params: string
      readonly nodes?: ReadonlyArray<CssNode>
    }
  | { readonly type: 'comment' }

/** One rule-like entry of a stylesheet. */
interface Entry {
  readonly context: ReadonlyArray<string>
  readonly selectors: ReadonlyArray<string> | null
  readonly selector: string
  readonly declarations: ReadonlyArray<string>
}

/** A rule that differs between two stylesheets. */
export interface ChangedRule {
  readonly context: ReadonlyArray<string>
  readonly selectors: ReadonlyArray<string> | null
  readonly properties: ReadonlyArray<string>
}

// postcss is a devDependency of @pathableai/styles, not of the repository root,
// so neither an `import` nor its types resolve from here.
const postcss = createRequire(
  createRequire(import.meta.url).resolve('@pathableai/styles/package.json'),
)('postcss') as {
  parse: (css: string) => { readonly nodes?: ReadonlyArray<CssNode> }
}

const squash = (text: string) => text.replace(/\s+/gu, ' ').trim()

const declarationsOf = (node: { readonly nodes?: ReadonlyArray<CssNode> }) =>
  (node.nodes ?? [])
    .filter((child) => child.type === 'decl')
    .map(
      (decl) =>
        `${decl.prop}:${squash(decl.value)}${decl.important ? '!important' : ''}`,
    )

/** Every rule-like entry of a stylesheet. */
function entriesOf(css: string): Array<Entry> {
  const entries: Array<Entry> = []
  const visit = (
    node: { readonly nodes?: ReadonlyArray<CssNode> },
    context: ReadonlyArray<string>,
  ) => {
    for (const child of node.nodes ?? []) {
      if (child.type === 'rule') {
        const inKeyframes = context.some((item) =>
          /^@(?:-\w+-)?keyframes/u.test(item),
        )
        entries.push({
          context,
          selectors: inKeyframes ? null : child.selectors.map(squash),
          selector: squash(child.selector),
          declarations: declarationsOf(child),
        })
        visit(child, context)
      } else if (child.type === 'atrule') {
        const label = squash(`@${child.name} ${child.params}`)
        const holdsDeclarations = (child.nodes ?? []).some(
          (grand) => grand.type === 'decl',
        )
        if (child.nodes === undefined || holdsDeclarations) {
          entries.push({
            context: [...context, label],
            selectors: null,
            selector: '',
            declarations: declarationsOf(child),
          })
        } else {
          visit(child, [...context, label])
        }
      }
    }
  }
  visit(postcss.parse(css), [])
  return entries
}

const keyOf = (entry: Entry) =>
  JSON.stringify([entry.context, entry.selector, entry.declarations])

/**
 * The rules that differ between two stylesheets (the multiset symmetric
 * difference): `[{ context, selectors, properties }]`. `selectors` is `null`
 * for an at-rule that holds declarations or no body, and for a rule inside
 * `@keyframes`.
 */
export function changedRules(
  baseCss: string,
  headCss: string,
): Array<ChangedRule> {
  const counts = new Map<string, number>()
  const sample = new Map<string, Entry>()
  const tally = (css: string, step: number) => {
    for (const entry of entriesOf(css)) {
      const key = keyOf(entry)
      counts.set(key, (counts.get(key) ?? 0) + step)
      sample.set(key, entry)
    }
  }
  tally(baseCss, -1)
  tally(headCss, 1)
  const changed: Array<ChangedRule> = []
  for (const [key, count] of counts) {
    const entry = sample.get(key)!
    for (let i = 0; i < Math.abs(count); i++) {
      changed.push({
        context: entry.context,
        selectors: entry.selectors,
        properties: entry.declarations.map((item) =>
          item.slice(0, item.indexOf(':')),
        ),
      })
    }
  }
  return changed
}

/** Remove `:not(…)`, `:is(…)`, `:where(…)` and `:has(…)`, parentheses balanced. */
function withoutNegations(selector: string): string {
  const opener = /:(?:not|is|where|has)\(/giu
  let text = selector
  for (;;) {
    opener.lastIndex = 0
    const found = opener.exec(text)
    if (!found) return text
    let depth = 1
    let end = found.index + found[0].length
    while (end < text.length && depth > 0) {
      if (text[end] === '(') depth++
      else if (text[end] === ')') depth--
      end++
    }
    text = text.slice(0, found.index) + text.slice(end)
  }
}

/**
 * The class names a selector requires, as a Set, unescaped to equal the raw
 * class attribute value (`.tablet\:grid-col` gives `tablet:grid-col`).
 */
export function selectorClasses(selector: string): Set<string> {
  const text = withoutNegations(selector).replace(/\[[^\]]*\]/gu, '')
  const classes = new Set<string>()
  for (const found of text.matchAll(
    /\.((?:\\.|[A-Za-z0-9_-]|[^\0-\x7f])+)/gu,
  )) {
    classes.add(found[1]!.replace(/\\(.)/gu, '$1'))
  }
  return classes
}

/**
 * The classes the changed rules touch: `null` when any rule has no selectors
 * or any selector requires no class (it could affect any fixture), otherwise
 * one class array per distinct selector.
 */
export function moduleTouch(
  rules: ReadonlyArray<ChangedRule>,
): Array<Array<string>> | null {
  const touched = new Map<string, Array<string>>()
  for (const rule of rules) {
    if (rule.selectors === null) return null
    for (const selector of rule.selectors) {
      const classes = [...selectorClasses(selector)].sort()
      if (classes.length === 0) return null
      touched.set(classes.join(' '), classes)
    }
  }
  return [...touched.values()]
}

const COLOUR_PROPERTY =
  /^(?:color|background(?:-color|-image)?|border(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?(?:-color)?|outline(?:-color)?|fill|stroke|box-shadow|text-shadow|text-decoration(?:-color)?|accent-color|caret-color|column-rule(?:-color)?|forced-color-adjust|--.*)$/u

/**
 * The extra capture conditions changed rules call for, in the order
 * `focus`, `forced-colors`, `reduced-motion`.
 */
export function conditionsForRules(
  rules: ReadonlyArray<ChangedRule>,
): Array<string> {
  const conditions: Array<string> = []
  if (
    rules.some((rule) =>
      (rule.selectors ?? []).some((selector) => selector.includes(':focus')),
    )
  ) {
    conditions.push('focus')
  }
  const some = (test: {
    property: (property: string) => boolean
    context: (item: string) => boolean
  }) =>
    rules.some(
      (rule) =>
        rule.properties.some((property) => test.property(property)) ||
        rule.context.some((item) => test.context(item)),
    )
  if (
    some({
      property: (property) => COLOUR_PROPERTY.test(property),
      context: (item) => item.includes('forced-colors'),
    })
  ) {
    conditions.push('forced-colors')
  }
  if (
    some({
      property: (property) =>
        property.startsWith('transition') || property.startsWith('animation'),
      context: (item) =>
        item.includes('@keyframes') || item.includes('prefers-reduced-motion'),
    })
  ) {
    conditions.push('reduced-motion')
  }
  return conditions
}
