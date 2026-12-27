import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'

import {
  INTERACTIVE_SECTIONS,
  behaviourFileProblems,
  behaviourSpecificationPaths,
  pageProblems,
  parseFrontMatter,
} from '../index.mjs'

const INTERNAL_STYLES =
  'implementations:\n  styles:\n    behaviour: interactive\n    visibility: internal\n'
const implementations = (...entries) =>
  `implementations:\n${entries
    .map(
      ([name, behaviour, visibility]) =>
        `  ${name}:\n    behaviour: ${behaviour}\n    visibility: ${visibility}\n`,
    )
    .join('')}`
const WELL_FORMED = implementations(
  ['styles', 'interactive', 'internal'],
  ['react', 'interactive', 'public'],
)

const front = (extra = WELL_FORMED, kind) =>
  `---
name: Widget
slug: widget
kind: ${kind ?? 'component'}
summary: A test widget.
${extra}---
`

const sectionsWith = (marker) =>
  INTERACTIVE_SECTIONS.map(
    (name) =>
      `## ${name}\n\nText.\n${name === 'Guarantees' ? `\n${marker}` : ''}`,
  ).join('\n')

const bodyWith = (marker = '<!-- behaviour -->\n') => `
# Widget

A test widget. It does little.

${sectionsWith(marker)}`

const page = (markdown = front() + bodyWith()) => ({
  file: 'widget.md',
  slug: 'widget',
  markdown,
  ...parseFrontMatter(markdown),
})

const messages = (record) => pageProblems([record]).map((p) => p.message)
const includes = (list, text) => list.some((message) => message.includes(text))

test('a page interactive in styles has no page-only problem only with a public React implementation', () => {
  const noPublicReact = [
    'an interactive component page must declare its React implementation "visibility: public"',
  ]
  assert.deepEqual(messages(page()), [])
  assert.deepEqual(
    messages(page(front(INTERNAL_STYLES) + bodyWith())),
    noPublicReact,
  )
  assert.deepEqual(
    messages(
      page(
        front(
          implementations(
            ['styles', 'interactive', 'public'],
            ['react', 'interactive', 'internal'],
          ),
        ) + bodyWith(),
      ),
    ),
    noPublicReact,
  )
  assert.deepEqual(
    messages(
      page(
        front(
          implementations(
            ['styles', 'interactive', 'public'],
            ['react', 'interactive', 'public'],
          ),
        ) + bodyWith(),
      ),
    ),
    [],
  )
})

test('an unknown kind is rejected', () => {
  assert.ok(
    includes(
      messages(page(front('', 'dynamic') + bodyWith())),
      'kind must be one of',
    ),
  )
})

test('kind: static and kind: interactive are rejected, naming kind: component', () => {
  for (const retired of ['static', 'interactive']) {
    assert.ok(
      includes(
        messages(page(front(INTERNAL_STYLES, retired) + bodyWith())),
        'use kind: component',
      ),
      retired,
    )
  }
})

test('implementations is required and well formed on a component page', () => {
  const failsWith = (extra, text) =>
    assert.ok(
      includes(messages(page(front(extra) + bodyWith())), text),
      `${extra} -> ${text}`,
    )
  failsWith('', 'missing front matter field "implementations"')
  failsWith('implementations: {}\n', 'at least one package')
  failsWith('implementations: internal\n', 'must be a mapping')
  failsWith('implementations:\n  - styles\n', 'must be a mapping')
  failsWith(
    'implementations:\n  vue:\n    behaviour: static\n    visibility: public\n',
    'unknown package "vue"',
  )
  failsWith(
    'implementations:\n  styles: internal\n',
    '"implementations.styles" must be a mapping with "behaviour" and "visibility"',
  )
  failsWith(
    'implementations:\n  styles:\n    visibility: public\n',
    '"implementations.styles" is missing "behaviour"',
  )
  failsWith(
    'implementations:\n  styles:\n    behaviour: dynamic\n    visibility: public\n',
    '"implementations.styles".behaviour must be static or interactive',
  )
  failsWith(
    'implementations:\n  styles:\n    behaviour: static\n',
    '"implementations.styles" is missing "visibility"',
  )
  failsWith(
    'implementations:\n  styles:\n    behaviour: static\n    visibility: private\n',
    '"implementations.styles".visibility must be public or internal',
  )
  failsWith(
    'implementations:\n  styles:\n    behaviour: static\n    visibility: public\n    note: x\n',
    'unknown key "note"',
  )
})

test('implementations is forbidden on every other kind', () => {
  const settings = `# Widget

A test widget. It does little.

## Not public API

Text.

## Values

Text.
`
  const record = page(
    front(INTERNAL_STYLES, 'settings').replace(
      'slug: widget',
      'slug: settings-widget',
    ) + settings,
  )
  assert.ok(
    includes(
      messages({ ...record, slug: 'settings-widget' }),
      'only a component page declares them',
    ),
  )
  const utility = page(
    front(INTERNAL_STYLES, 'utility').replace(
      'slug: widget',
      'slug: utilities-widget',
    ) + bodyWith(''),
  )
  assert.ok(
    includes(
      messages({ ...utility, slug: 'utilities-widget' }),
      'only a component page declares them',
    ),
  )
})

test('a component page that is not static and public in styles has no static-page field', () => {
  assert.ok(
    includes(
      messages(page(front(`${INTERNAL_STYLES}variants: []\n`) + bodyWith())),
      '"variants" belongs only to a page whose styles implementation is static and public',
    ),
  )
})

test('the behaviour marker is required exactly once', () => {
  assert.ok(
    includes(
      messages(page(front() + bodyWith(''))),
      'exactly one "<!-- behaviour -->"; found 0',
    ),
  )
  assert.ok(
    includes(
      messages(
        page(front() + bodyWith('<!-- behaviour -->\n\n<!-- behaviour -->\n')),
      ),
      'found 2',
    ),
  )
})

test('the behaviour marker must sit inside the Guarantees section', () => {
  const elsewhere = `${front()}
# Widget

A test widget. It does little.

${INTERACTIVE_SECTIONS.map((name) => `## ${name}\n\nText.\n`).join('\n')}
<!-- behaviour -->
`
  assert.ok(
    includes(
      messages(page(elsewhere)),
      'must be inside the "## Guarantees" section',
    ),
  )
  assert.deepEqual(messages(page()), [])
})

test('the behaviour marker is rejected on a page of another kind', () => {
  const markdown = `---
name: Settings
slug: settings
kind: settings
summary: A settings page.
---

# Settings

A settings page. It is information only.

## Not public API

Text.

<!-- behaviour -->
`
  const settings = {
    file: 'settings.md',
    slug: 'settings',
    markdown,
    ...parseFrontMatter(markdown),
  }
  assert.ok(
    includes(
      messages(settings),
      'only for a page with an interactive implementation',
    ),
  )
  assert.deepEqual(
    messages({
      ...settings,
      body: settings.body.replace('<!-- behaviour -->', ''),
    }),
    [],
  )
})

test('an interactive page needs its sections, and not the static ones', () => {
  const without = front() + bodyWith().replace('## Guarantees', '## Promises')
  assert.ok(
    includes(messages(page(without)), 'missing section "## Guarantees"'),
  )
  // No Example, Variants or Composition section and no html example needed.
  assert.deepEqual(messages(page()), [])
})

const dirs = []
after(() =>
  dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })),
)
const folder = () => {
  const dir = mkdtempSync(join(tmpdir(), 'behaviour-'))
  dirs.push(dir)
  return dir
}

test('the behaviour specification file must exist beside an interactive page', () => {
  const dir = folder()
  const problems = behaviourFileProblems([page()], dir)
  assert.equal(problems.length, 1)
  assert.match(problems[0].message, /widget\.feature/u)
  writeFileSync(join(dir, 'widget.feature'), 'Feature: Widget\n')
  assert.deepEqual(behaviourFileProblems([page()], dir), [])
})

const STATIC_ALL = implementations(
  ['styles', 'static', 'public'],
  ['react', 'static', 'public'],
)
const STATIC_FIELDS =
  'styles-class: pathable-widget\nvariants: []\nguarantees: []\n'

test('a page with no interactive implementation needs no behaviour specification file', () => {
  const stat = page(front(STATIC_ALL + STATIC_FIELDS) + bodyWith(''))
  assert.deepEqual(behaviourFileProblems([stat], folder()), [])
})

test('behaviourSpecificationPaths names <slug>.feature for pages interactive anywhere only', () => {
  const dir = folder()
  const stat = page(front(STATIC_ALL + STATIC_FIELDS) + bodyWith(''))
  const found = behaviourSpecificationPaths([page(), stat], dir)
  assert.deepEqual(
    found.map((each) => each.path),
    [join(dir, 'widget.feature')],
  )
})
