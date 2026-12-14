/**
 * Compares the markup an example renders with the HTML fixture it pairs with.
 *
 * Both sides are reduced to the same normal form, so differences that do not
 * change what a reader or an assistive technology meets (attribute order,
 * class order, whitespace layout, comments, generated ID values) do not fail,
 * while any other difference does. The parity check feeds it rendered
 * React markup; this module does no rendering.
 */

import { getDiffableHTML } from '@open-wc/semantic-dom-diff/get-diffable-html.js'
import { JSDOM } from 'jsdom'

const { window } = new JSDOM('')
const { document } = window

// getDiffableHTML reads `document`, `Node`, `NodeFilter`, `Element` and `Text` as globals.
for (const name of ['document', 'Node', 'NodeFilter', 'Element', 'Text']) {
  if (!(name in globalThis)) {
    Object.defineProperty(globalThis, name, {
      value: window[name],
      configurable: true,
      writable: true,
    })
  }
}

/** Attributes whose value is a space-separated list of element IDs. */
export const ID_REFERENCE_ATTRIBUTES = [
  'aria-activedescendant',
  'aria-controls',
  'aria-describedby',
  'aria-details',
  'aria-errormessage',
  'aria-flowto',
  'aria-labelledby',
  'aria-owns',
  'for',
  'form',
  'headers',
  'list',
  'popovertarget',
]

/** Attributes whose value can be a fragment link, `#id`, to an element. */
export const FRAGMENT_ATTRIBUTES = ['href']

/** Whitespace as HTML defines it. Unlike `\s`, it leaves `&nbsp;` alone. */
const WHITESPACE = /[ \t\n\f\r]+/gu

/**
 * Inline elements, whose start and end do not separate words. Every other
 * element is treated as a block, which does.
 */
const INLINE_ELEMENTS = new Set([
  'a',
  'abbr',
  'b',
  'bdi',
  'bdo',
  'button',
  'cite',
  'code',
  'data',
  'del',
  'dfn',
  'em',
  'i',
  'img',
  'input',
  'ins',
  'kbd',
  'label',
  'mark',
  'meter',
  'output',
  'progress',
  'q',
  's',
  'samp',
  'select',
  'small',
  'span',
  'strong',
  'sub',
  'sup',
  'svg',
  'textarea',
  'time',
  'u',
  'var',
])

function parse(html) {
  const template = document.createElement('template')
  template.innerHTML = html
  return template.content
}

/**
 * Renumber every `id` in document order and rewrite ID references to match,
 * so generated IDs such as `useId` output compare equal while each reference
 * must still point at the same element. Throws on a duplicate ID or a
 * reference to an ID that does not exist. An empty `id` is not an ID. A
 * fragment link (`href="#id"`) to an element in the markup is rewritten too;
 * one to an ID outside the markup, such as a skip link's target, becomes
 * `#unresolved:<id>`, so it is compared literally and never matches a
 * resolved link.
 */
function renumberIds(root) {
  const renumbered = new Map()

  for (const element of root.querySelectorAll('[id]:not([id=""])')) {
    const id = element.id
    if (renumbered.has(id)) {
      throw new Error(`Duplicate id "${id}"`)
    }
    const replacement = `id-${renumbered.size + 1}`
    renumbered.set(id, replacement)
    element.id = replacement
  }

  for (const attribute of ID_REFERENCE_ATTRIBUTES) {
    for (const element of root.querySelectorAll(`[${attribute}]`)) {
      const references = (element.getAttribute(attribute) ?? '')
        .split(/\s+/u)
        .filter(Boolean)
      const rewritten = references.map((reference) => {
        const replacement = renumbered.get(reference)
        if (replacement === undefined) {
          throw new Error(
            `<${element.localName} ${attribute}="${reference}"> refers to an id that is not in the markup`,
          )
        }
        return replacement
      })
      element.setAttribute(attribute, rewritten.join(' '))
    }
  }

  for (const attribute of FRAGMENT_ATTRIBUTES) {
    for (const element of root.querySelectorAll(`[${attribute}^="#"]`)) {
      const fragment = (element.getAttribute(attribute) ?? '').slice(1)
      const target = renumbered.get(fragment)
      // Mark whether the link resolved, so a dangling `#id-1` never reads
      // the same as a link to the element renumbered `id-1`.
      element.setAttribute(
        attribute,
        target === undefined ? `#unresolved:${fragment}` : `#${target}`,
      )
    }
  }
}

/**
 * Elements `getDiffableHTML` always drops, with their content. Each is
 * renamed to `fixture-<name>` before comparing, so a difference in them still
 * fails.
 */
const DROPPED_ELEMENTS = ['script', 'style', 'svg']

/** Elements whose text is compared exactly, whitespace included. */
const EXACT_TEXT = 'pre, textarea, fixture-script, fixture-style'

/** HTML whitespace at either end of a string; never `&nbsp;`. */
const EDGE_WHITESPACE = /^[ \t\n\f\r]+|[ \t\n\f\r]+$/gu

/**
 * Prepare a parsed fragment for `getDiffableHTML`:
 *
 * - rename the elements it would drop;
 * - in ordinary text, collapse runs of HTML whitespace to one space, as
 *   rendering does, so a fixture whose text Prettier wraps still matches,
 *   and write each non-breaking space as `&nbsp;`, because
 *   `getDiffableHTML` trims text nodes with `String.prototype.trim`, which
 *   would drop one at either end;
 * - write the text of `pre`, `textarea`, `script` and `style` as a quoted
 *   string, so the trim cannot touch it and it is compared exactly.
 */
function normalise(root) {
  for (const element of root.querySelectorAll(DROPPED_ELEMENTS.join(','))) {
    const renamed = document.createElement(`fixture-${element.localName}`)
    for (const { name, value } of element.attributes) {
      renamed.setAttribute(name, value)
    }
    renamed.append(...element.childNodes)
    element.replaceWith(renamed)
  }
  const walker = document.createTreeWalker(root, window.NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const value = node.nodeValue ?? ''
    node.nodeValue = node.parentElement?.closest(EXACT_TEXT)
      ? JSON.stringify(value)
      : value.replace(WHITESPACE, ' ').replaceAll('\u00a0', '&nbsp;')
  }
}

function readableText(root) {
  let text = ''
  const visit = (node) => {
    if (node.nodeType === window.Node.TEXT_NODE) {
      text += node.nodeValue
      return
    }
    if (!(node instanceof window.Element)) return
    const separates = !INLINE_ELEMENTS.has(node.localName)
    if (separates) text += ' '
    node.childNodes.forEach(visit)
    if (separates) text += ' '
  }
  root.childNodes.forEach(visit)
  return text.replace(WHITESPACE, ' ').replace(EDGE_WHITESPACE, '')
}

/**
 * Parse an HTML fragment into the form fixture tests compare.
 */
export function toFixtureComparison(html) {
  const root = parse(html)
  renumberIds(root)
  // Read the text before normalise quotes and marks it for the markup diff.
  const text = readableText(root)
  normalise(root)
  const container = document.createElement('div')
  container.append(root)
  return { markup: getDiffableHTML(container.innerHTML), text }
}

/**
 * Assert that `actualHtml` has the same elements, attributes, classes and
 * text as `fixtureHtml`. Attribute order, class order, how whitespace is laid
 * out, comments, empty `class` and `id` attributes and the values of IDs do
 * not matter; ID references must still resolve to the same elements, and the
 * words and the spaces between them must match. Throws an Error whose message
 * starts `rendered markup` or `rendered text` and shows both sides.
 */
export function compareToFixture(actualHtml, fixtureHtml) {
  const actual = toFixtureComparison(actualHtml)
  const expected = toFixtureComparison(fixtureHtml)
  for (const [label, key] of [
    ['rendered markup', 'markup'],
    ['rendered text', 'text'],
  ]) {
    if (actual[key] !== expected[key]) {
      throw new Error(
        `${label} differs from the fixture
--- rendered
${actual[key]}
--- fixture
${expected[key]}
--- diff (- fixture, + rendered)
${lineDiff(expected[key], actual[key])}`,
      )
    }
  }
}

/**
 * A line diff of two texts: `-` lines only in `before`, `+` lines only in
 * `after`, two spaces before lines in both. Longest-common-subsequence based.
 */
export function lineDiff(before, after) {
  const a = before.split('\n')
  const b = after.split('\n')
  const lengths = Array.from({ length: a.length + 1 }, () =>
    new Array(b.length + 1).fill(0),
  )
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lengths[i][j] =
        a[i] === b[j]
          ? lengths[i + 1][j + 1] + 1
          : Math.max(lengths[i + 1][j], lengths[i][j + 1])
    }
  }
  const out = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      out.push(`  ${a[i]}`)
      i += 1
      j += 1
    } else if (
      j >= b.length ||
      (i < a.length && lengths[i + 1][j] >= lengths[i][j + 1])
    ) {
      out.push(`- ${a[i]}`)
      i += 1
    } else {
      out.push(`+ ${b[j]}`)
      j += 1
    }
  }
  return out.join('\n')
}

/**
 * Suffix every `id` in the markup, and every reference to one, with
 * `-<suffix>`, so a second copy of a fixture can sit beside the first without
 * a duplicate ID. References to IDs not in the markup are left as written.
 */
export function uniquifyIds(html, suffix) {
  const root = parse(html)
  const ids = new Set(
    [...root.querySelectorAll('[id]:not([id=""])')].map(
      (element) => element.id,
    ),
  )
  for (const element of root.querySelectorAll('[id]:not([id=""])')) {
    element.id = `${element.id}-${suffix}`
  }
  const rename = (reference) =>
    ids.has(reference) ? `${reference}-${suffix}` : reference
  for (const attribute of ID_REFERENCE_ATTRIBUTES) {
    for (const element of root.querySelectorAll(`[${attribute}]`)) {
      element.setAttribute(
        attribute,
        (element.getAttribute(attribute) ?? '')
          .split(/\s+/u)
          .filter(Boolean)
          .map(rename)
          .join(' '),
      )
    }
  }
  for (const attribute of FRAGMENT_ATTRIBUTES) {
    for (const element of root.querySelectorAll(`[${attribute}^="#"]`)) {
      const fragment = (element.getAttribute(attribute) ?? '').slice(1)
      element.setAttribute(attribute, `#${rename(fragment)}`)
    }
  }
  const container = document.createElement('div')
  container.append(root)
  return container.innerHTML
}
