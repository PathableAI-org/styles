import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'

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
} from '../index.mjs'

const entry = (behaviour, visibility) => ({ behaviour, visibility })
const withImplementations = (implementations) => ({
  data: { kind: 'component', implementations },
})

test('the helpers answer for one package at a time', () => {
  const mixed = withImplementations({
    styles: entry('static', 'public'),
    react: entry('interactive', 'public'),
  })
  assert.deepEqual(
    implementationOf(mixed, 'react'),
    entry('interactive', 'public'),
  )
  assert.equal(implementationOf(mixed, 'vue'), undefined)
  assert.equal(isStaticPublic(mixed, 'styles'), true)
  assert.equal(isStaticPublic(mixed, 'react'), false)
  assert.equal(isInteractiveIn(mixed, 'react'), true)
  assert.equal(isInteractiveIn(mixed, 'styles'), false)
  assert.equal(isInteractiveAnywhere(mixed), true)
  assert.deepEqual(interactivePackages(mixed), ['react'])
  assert.equal(isInternalOnly(mixed), false)
  assert.equal(isComponentPage(mixed), true)

  const internal = withImplementations({
    styles: entry('interactive', 'internal'),
  })
  assert.equal(isStaticPublic(internal, 'styles'), false)
  assert.equal(isInternalOnly(internal), true)

  const staticInternal = withImplementations({
    styles: entry('static', 'internal'),
  })
  assert.equal(isStaticPublic(staticInternal, 'styles'), false)
})

test('a public, interactive React implementation shows its behaviour, noted on a static public styles page', () => {
  const styles = entry('static', 'public')
  const react = entry('interactive', 'public')
  const cases = [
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
    assert.equal(showsReactBehaviour(page), shows, label)
    assert.equal(notesReactBehaviour(page), notes, label)
  }
})

test('the helpers are safe on malformed data and other kinds', () => {
  const malformed = [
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
      assert.equal(implementationOf(page, pkg), undefined)
      assert.equal(isStaticPublic(page, pkg), false)
      assert.equal(isInteractiveIn(page, pkg), false)
    }
    assert.equal(isInteractiveAnywhere(page), false)
    assert.equal(isInternalOnly(page), false)
    assert.equal(showsReactBehaviour(page), false)
    assert.equal(notesReactBehaviour(page), false)
  }
  assert.equal(isComponentPage({ data: { kind: 'static' } }), false)
  assert.equal(isComponentPage(undefined), false)
})

// ---------------------------------------------------------------------------
// A page static and public in styles and interactive in React

const front = (implementationsText, extra = '') => `---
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

const impl = (styles, react) =>
  `implementations:\n${[
    ['styles', styles],
    ['react', react],
  ]
    .filter(([, value]) => value)
    .map(
      ([name, [behaviour, visibility]]) =>
        `  ${name}:\n    behaviour: ${behaviour}\n    visibility: ${visibility}\n`,
    )
    .join('')}`

const body = (marker) => `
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

const record = (markdown) => ({
  file: 'widget.md',
  slug: 'widget',
  markdown,
  ...parseFrontMatter(markdown),
})

const messages = (page) => pageProblems([page]).map((item) => item.message)

const MIXED = impl(['static', 'public'], ['interactive', 'public'])

test('a page static and public in styles and interactive in React passes the page rules and is counted by the static checks', () => {
  const page = record(front(MIXED) + body('<!-- behaviour -->\n'))
  assert.deepEqual(messages(page), [])
  assert.deepEqual(fieldsProblems(page), [])
  assert.deepEqual(accessibilityProblems(page, { depth: 'presence' }), [])
  // The static checks count it.
  assert.equal(isStaticPublic(page, 'styles'), true)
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
  assert.match(row, /components\/widget\.md/u)
  assert.doesNotMatch(row, /other\.md/u)
})

test('such a page needs its behaviour marker and its .feature file', () => {
  const without = record(front(MIXED) + body(''))
  assert.ok(
    messages(without).some((message) =>
      message.includes('needs exactly one "<!-- behaviour -->"; found 0'),
    ),
  )
  const dir = mkdtempSync(join(tmpdir(), 'implementations-'))
  dirs.push(dir)
  const problems = behaviourFileProblems([without], dir)
  assert.equal(problems.length, 1)
  assert.match(problems[0].message, /widget\.feature/u)
  assert.match(problems[0].message, /\(react\)/u)
  writeFileSync(join(dir, 'widget.feature'), 'Feature: Widget\n')
  assert.deepEqual(behaviourFileProblems([without], dir), [])
})

test('a behaviour marker without an interactive implementation fails', () => {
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

const dirs = []
after(() =>
  dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })),
)

// ---------------------------------------------------------------------------
// A page that names only styles

const REACT_FIELD = 'react:\n  export: Widget\n  props: []\n'

test('a page naming only styles passes, and a react field on it fails', () => {
  const styles = impl(['static', 'public'], undefined)
  const page = record(front(styles) + body(''))
  assert.deepEqual(messages(page), [])
  assert.deepEqual(reactProblems(page), [])
  const declared = record(front(styles, REACT_FIELD) + body(''))
  assert.ok(
    fieldsProblems(declared).some((problem) =>
      problem.message.includes('no React implementation has no "react"'),
    ),
  )
  const covered = record(
    front(MIXED, REACT_FIELD) + body('<!-- behaviour -->\n'),
  )
  assert.deepEqual(fieldsProblems(covered), [])
})

test('an interactive component page needs a public React implementation', () => {
  const problem =
    'an interactive component page must declare its React implementation "visibility: public"'
  // Interactive in React only, where React is internal: a page with no other problem.
  const internalReact = record(
    front(impl(['static', 'public'], ['interactive', 'internal'])) +
      body('<!-- behaviour -->\n'),
  )
  assert.deepEqual(messages(internalReact), [problem])
  // Interactive in styles with no React implementation: the rule adds exactly
  // one problem to those of the same page with a public, static React one.
  const styles = ['interactive', 'internal']
  const others = messages(
    record(front(impl(styles, ['static', 'public'])) + body('')),
  )
  assert.deepEqual(messages(record(front(impl(styles)) + body(''))), [
    problem,
    ...others,
  ])
})
