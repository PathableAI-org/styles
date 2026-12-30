import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, assert, it } from '@effect/vitest'

import {
  CLASS_INDEX_PLACEHOLDER,
  IMPLEMENTATION_PACKAGES,
  REQUIRED_SECTIONS,
  accessibilityProblems,
  behaviourFileProblems,
  fieldsProblems,
  implementationOf,
  interactivePackages,
  isComponentPage,
  isInteractiveAnywhere,
  isInteractiveIn,
  isInternalOnly,
  isStaticPublic,
  pageProblems,
  parseFrontMatter,
  UTILITY_INDEX_PLACEHOLDER,
  reactProblems,
  renderClassNamePage,
  renderIndex,
  notesReactBehaviour,
  showsReactBehaviour,
  type Page,
} from '../index.ts'
import type { ImplementationsPage } from '../implementations.ts'

const entry = (behaviour: string, visibility: string) => ({
  behaviour,
  visibility,
})
type Entry = ReturnType<typeof entry>
const withImplementations = (implementations: Record<string, Entry>) => ({
  data: { kind: 'component', implementations },
})

it('the helpers answer for one package at a time', () => {
  const mixed = withImplementations({
    styles: entry('static', 'public'),
    react: entry('interactive', 'public'),
  })
  assert.deepStrictEqual(
    implementationOf(mixed, 'react'),
    entry('interactive', 'public'),
  )
  assert.strictEqual(implementationOf(mixed, 'vue'), undefined)
  assert.strictEqual(isStaticPublic(mixed, 'styles'), true)
  assert.strictEqual(isStaticPublic(mixed, 'react'), false)
  assert.strictEqual(isInteractiveIn(mixed, 'react'), true)
  assert.strictEqual(isInteractiveIn(mixed, 'styles'), false)
  assert.strictEqual(isInteractiveAnywhere(mixed), true)
  assert.deepStrictEqual(interactivePackages(mixed), ['react'])
  assert.strictEqual(isInternalOnly(mixed), false)
  assert.strictEqual(isComponentPage(mixed), true)

  const internal = withImplementations({
    styles: entry('interactive', 'internal'),
  })
  assert.strictEqual(isStaticPublic(internal, 'styles'), false)
  assert.strictEqual(isInternalOnly(internal), true)

  const staticInternal = withImplementations({
    styles: entry('static', 'internal'),
  })
  assert.strictEqual(isStaticPublic(staticInternal, 'styles'), false)
})

it('a public, interactive React implementation shows its behaviour, noted on a static public styles page', () => {
  const styles = entry('static', 'public')
  const react = entry('interactive', 'public')
  const cases: ReadonlyArray<
    readonly [Record<string, Entry>, boolean, boolean]
  > = [
    [{ styles, react }, true, true],
    [{ styles: entry('static', 'internal'), react }, true, false],
    [{ styles: entry('interactive', 'public'), react }, true, false],
    [{ react }, true, false],
    [{ styles, react: entry('static', 'public') }, false, false],
    [{ styles, react: entry('interactive', 'internal') }, false, false],
    [{ styles }, false, false],
  ]
  for (const [implementations, shows, notes] of cases) {
    const page = withImplementations(implementations)
    const label = JSON.stringify(implementations)
    assert.strictEqual(showsReactBehaviour(page), shows, label)
    assert.strictEqual(notesReactBehaviour(page), notes, label)
  }
})

it('the helpers are safe on malformed data and other kinds', () => {
  const malformed: ReadonlyArray<ImplementationsPage> = [
    undefined,
    {},
    { data: null },
    { data: { kind: 'component' } },
    { data: { kind: 'component', implementations: 'styles' } },
    { data: { kind: 'component', implementations: [] } },
    { data: { kind: 'component', implementations: { styles: 'public' } } },
    { data: { kind: 'component', implementations: { styles: null } } },
    {
      data: {
        kind: 'utility',
        implementations: { styles: entry('static', 'public') },
      },
    },
  ]
  for (const page of malformed) {
    for (const pkg of IMPLEMENTATION_PACKAGES) {
      assert.strictEqual(implementationOf(page, pkg), undefined)
      assert.strictEqual(isStaticPublic(page, pkg), false)
      assert.strictEqual(isInteractiveIn(page, pkg), false)
    }
    assert.strictEqual(isInteractiveAnywhere(page), false)
    assert.strictEqual(isInternalOnly(page), false)
    assert.strictEqual(showsReactBehaviour(page), false)
    assert.strictEqual(notesReactBehaviour(page), false)
  }
  assert.strictEqual(isComponentPage({ data: { kind: 'static' } }), false)
  assert.strictEqual(isComponentPage(undefined), false)
})

// ---------------------------------------------------------------------------
// A page static and public in styles and interactive in React

const front = (implementationsText: string, extra = '') => `---
name: Widget
slug: widget
kind: component
${implementationsText}summary: A test widget.
styles-class: pathable-widget
variants: []
guarantees:
  - id: looks-right
    claim: It looks right.
accessibility:
  families: {}
${extra}---
`

type Declared = readonly [behaviour: string, visibility: string]

const impl = (styles: Declared, react?: Declared) =>
  `implementations:\n${(
    [
      ['styles', styles],
      ['react', react],
    ] as const
  )
    .map(([name, value]) =>
      value
        ? `  ${name}:\n    behaviour: ${value[0]}\n    visibility: ${value[1]}\n`
        : '',
    )
    .join('')}`

const body = (marker: string) => `
# Widget

A test widget. It does little.

${REQUIRED_SECTIONS.map(
  (name) =>
    `## ${name}\n\nText.\n${name === 'Guarantees' ? `\n${marker}` : ''}`,
).join('\n')}

\`\`\`html
<span class="pathable-widget"></span>
\`\`\`
`

const record = (markdown: string): Page => ({
  file: 'widget.md',
  slug: 'widget',
  markdown,
  ...parseFrontMatter(markdown),
})

const messages = (page: Page) =>
  pageProblems([page]).map((item) => item.message)

const MIXED = impl(['static', 'public'], ['interactive', 'public'])

it('a page static and public in styles and interactive in React passes the page rules and is counted by the static checks', () => {
  const page = record(front(MIXED) + body('<!-- behaviour -->\n'))
  assert.deepStrictEqual(messages(page), [])
  assert.deepStrictEqual(fieldsProblems(page), [])
  assert.deepStrictEqual(accessibilityProblems(page, { depth: 'presence' }), [])
  // The static checks count it.
  assert.strictEqual(isStaticPublic(page, 'styles'), true)
  assert.match(renderIndex([page]), /## Components\n\n- \[Widget/u)
  // Another styles page documents the same class: the mixed page is its owner
  // because it is in the static set, so only widget.md is named.
  const rendered = renderClassNamePage({
    prose: `${CLASS_INDEX_PLACEHOLDER}\n${UTILITY_INDEX_PLACEHOLDER}\n`,
    stylesPages: new Map([
      ['widget.md', 'Use `pathable-widget` here.'],
      ['other.md', 'Also `pathable-widget`.'],
    ]),
    pages: [page],
    rendered: new Map(),
  })
  const row = rendered
    .split('\n')
    .find((line) => line.includes('`pathable-widget`'))
  assert.ok(row)
  assert.match(row, /components\/widget\.md/u)
  assert.notMatch(row, /other\.md/u)
})

it('such a page needs its behaviour marker and its .feature file', () => {
  const without = record(front(MIXED) + body(''))
  assert.ok(
    messages(without).some((message) =>
      message.includes('needs exactly one "<!-- behaviour -->"; found 0'),
    ),
  )
  const dir = mkdtempSync(join(tmpdir(), 'implementations-'))
  dirs.push(dir)
  const problems = behaviourFileProblems([without], dir)
  assert.strictEqual(problems.length, 1)
  const [problem] = problems
  assert.ok(problem)
  assert.match(problem.message, /widget\.feature/u)
  assert.match(problem.message, /\(react\)/u)
  writeFileSync(join(dir, 'widget.feature'), 'Feature: Widget\n')
  assert.deepStrictEqual(behaviourFileProblems([without], dir), [])
})

it('a behaviour marker without an interactive implementation fails', () => {
  const page = record(
    front(impl(['static', 'public'], ['static', 'public'])) +
      body('<!-- behaviour -->\n'),
  )
  assert.ok(
    messages(page).some((message) =>
      message.includes('only for a page with an interactive implementation'),
    ),
  )
})

const dirs: Array<string> = []
afterAll(() =>
  dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })),
)

// ---------------------------------------------------------------------------
// A page that names only styles

const REACT_FIELD = 'react:\n  export: Widget\n  props: []\n'

it('a page naming only styles passes, and a react field on it fails', () => {
  const styles = impl(['static', 'public'], undefined)
  const page = record(front(styles) + body(''))
  assert.deepStrictEqual(messages(page), [])
  assert.deepStrictEqual(reactProblems(page), [])
  const declared = record(front(styles, REACT_FIELD) + body(''))
  assert.ok(
    fieldsProblems(declared).some((problem) =>
      problem.message.includes('no React implementation has no "react"'),
    ),
  )
  const covered = record(
    front(MIXED, REACT_FIELD) + body('<!-- behaviour -->\n'),
  )
  assert.deepStrictEqual(fieldsProblems(covered), [])
})

it('an interactive component page needs a public React implementation', () => {
  const problem =
    'an interactive component page must declare its React implementation "visibility: public"'
  // Interactive in React only, where React is internal: a page with no other problem.
  const internalReact = record(
    front(impl(['static', 'public'], ['interactive', 'internal'])) +
      body('<!-- behaviour -->\n'),
  )
  assert.deepStrictEqual(messages(internalReact), [problem])
  // Interactive in styles with no React implementation: the rule adds exactly
  // one problem to those of the same page with a public, static React one.
  const styles = ['interactive', 'internal'] as const
  const others = messages(
    record(front(impl(styles, ['static', 'public'])) + body('')),
  )
  assert.deepStrictEqual(messages(record(front(impl(styles)) + body(''))), [
    problem,
    ...others,
  ])
})
