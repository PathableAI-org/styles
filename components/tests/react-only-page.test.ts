import { assert, it } from '@effect/vitest'

import {
  isReactOnly,
  pageProblems,
  parseFrontMatter,
  type Page,
} from '../index.ts'

type Declared = readonly [behaviour: string, visibility: string]

const implementations = (styles: Declared, react: Declared) =>
  `implementations:\n  styles:\n    behaviour: ${styles[0]}\n    visibility: ${styles[1]}\n  react:\n    behaviour: ${react[0]}\n    visibility: ${react[1]}\n`

const REACT_ONLY = implementations(
  ['interactive', 'internal'],
  ['interactive', 'public'],
)

const VARIANTS = `variants:
  - axis: size
    default: medium
    values:
      - value: medium
        description: The usual size.
        styles: none
        react:
          prop: size
          value: medium
      - value: large
        description: A larger size.
        styles: pathable-widget--large
        react:
          prop: size
          value: large
`

const REACT = (extraExport = '') => `react:
  export: Widget
  props: []
  additional-exports:
    - export: WidgetItem
${extraExport}      props: []
`

const body = `
# Widget

A test widget. It does little.

## When to use

Text.

## Guarantees

Text.

<!-- behaviour -->

## The consumer owns

Text.
`

const page = (extra: string): Page => {
  const markdown = `---
name: Widget
slug: widget
kind: component
summary: A test widget.
${extra}---
${body}`
  return {
    file: 'widget.md',
    slug: 'widget',
    markdown,
    ...parseFrontMatter(markdown),
  }
}

const messages = (record: Page) => pageProblems([record]).map((p) => p.message)
const includes = (list: ReadonlyArray<string>, text: string) =>
  list.some((message) => message.includes(text))

it('isReactOnly is true only for a public interactive React page with internal styles', () => {
  assert.strictEqual(isReactOnly(page(REACT_ONLY)), true)
  assert.strictEqual(
    isReactOnly(
      page(
        implementations(['interactive', 'public'], ['interactive', 'public']),
      ),
    ),
    false,
  )
  assert.strictEqual(
    isReactOnly(
      page(
        implementations(
          ['interactive', 'internal'],
          ['interactive', 'internal'],
        ),
      ),
    ),
    false,
  )
  // Static public React with internal styles is not React-only.
  assert.strictEqual(
    isReactOnly(
      page(implementations(['interactive', 'internal'], ['static', 'public'])),
    ),
    false,
  )
})

it('a React-only page may declare variants with a react binding', () => {
  assert.deepStrictEqual(messages(page(REACT_ONLY + VARIANTS + REACT())), [])
  assert.deepStrictEqual(messages(page(REACT_ONLY + VARIANTS)), [])
})

it('a React-only page that declares react binds every variant value', () => {
  const unbound = VARIANTS.replace(
    '        react:\n          prop: size\n          value: large\n',
    '',
  )
  assert.ok(
    includes(
      messages(page(REACT_ONLY + unbound + REACT())),
      'needs a react binding',
    ),
  )
})

it('a React-only page reports a variant value with no react binding, with or without react declared', () => {
  const unbound = VARIANTS.replace(
    '        react:\n          prop: size\n          value: large\n',
    '',
  )
  for (const extra of [REACT_ONLY + unbound, REACT_ONLY + unbound + REACT()]) {
    assert.ok(
      includes(
        messages(page(extra)),
        'variant "size=large" needs a react binding',
      ),
    )
  }
})

it('a React-only variant value binds styles to none or a pathable-* class', () => {
  const bad = VARIANTS.replace('styles: pathable-widget--large', 'styles: .big')
  assert.ok(
    includes(
      messages(page(REACT_ONLY + bad)),
      'variant "size=large": the styles binding ".big" must be none or a pathable-* class name',
    ),
  )
  assert.deepStrictEqual(messages(page(REACT_ONLY + VARIANTS)), [])
})

it('variants stay rejected on an internal-only interactive page', () => {
  const internalOnly = implementations(
    ['interactive', 'internal'],
    ['interactive', 'internal'],
  )
  assert.ok(
    includes(
      messages(page(internalOnly + VARIANTS)),
      'belongs only to a page whose styles implementation is static and public',
    ),
  )
})

it('a further export of a React-only page declaring classes is rejected', () => {
  const problems = messages(
    page(
      REACT_ONLY + REACT('      classes:\n        - pathable-widget-item\n'),
    ),
  )
  assert.ok(
    includes(
      problems,
      'react.additional-exports[0] declares "classes", but the styles implementation of this page is internal: a further export of a React-only page names no classes',
    ),
  )
})

it('a further export of a React-only page needs no classes', () => {
  assert.deepStrictEqual(messages(page(REACT_ONLY + REACT())), [])
})

it('a further export of a static page still needs classes', () => {
  const staticPage = implementations(['static', 'public'], ['static', 'public'])
  const problems = messages(page(staticPage + REACT()))
  assert.ok(
    includes(
      problems,
      'react.additional-exports[0].classes must be a non-empty list of the pathable-* classes the export renders',
    ),
  )
})
