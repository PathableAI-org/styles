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

const front = (extra = 'implementations:\n  styles: internal\n', kind) =>
  `---
name: Widget
slug: widget
kind: ${kind ?? 'interactive'}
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

test('a well-formed interactive page has no page-only problem', () => {
  assert.deepEqual(messages(page()), [])
  assert.deepEqual(
    messages(
      page(
        front('implementations:\n  styles: public\n  react: internal\n') +
          bodyWith(),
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

test('implementations is required and well formed on an interactive page', () => {
  assert.ok(
    includes(
      messages(page(front('') + bodyWith())),
      'missing front matter field "implementations"',
    ),
  )
  assert.ok(
    includes(
      messages(page(front('implementations: {}\n') + bodyWith())),
      'at least one package',
    ),
  )
  assert.ok(
    includes(
      messages(page(front('implementations: internal\n') + bodyWith())),
      'must be a mapping',
    ),
  )
  assert.ok(
    includes(
      messages(page(front('implementations:\n  - styles\n') + bodyWith())),
      'must be a mapping',
    ),
  )
  assert.ok(
    includes(
      messages(page(front('implementations:\n  vue: internal\n') + bodyWith())),
      'unknown package "vue"',
    ),
  )
  assert.ok(
    includes(
      messages(
        page(front('implementations:\n  styles: private\n') + bodyWith()),
      ),
      'must be public or internal',
    ),
  )
  assert.ok(
    includes(
      messages(page(front('implementations:\n  styles: true\n') + bodyWith())),
      'must be public or internal',
    ),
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
    front('implementations:\n  styles: internal\n', 'settings').replace(
      'slug: widget',
      'slug: settings-widget',
    ) + settings,
  )
  assert.ok(
    includes(
      messages({ ...record, slug: 'settings-widget' }),
      'only an interactive page declares them',
    ),
  )
  const stat = page(
    front(
      'implementations:\n  styles: internal\nstyles-class: pathable-widget\nvariants: []\nguarantees: []\n',
      'static',
    ) + bodyWith(''),
  )
  assert.ok(includes(messages(stat), 'only an interactive page declares them'))
})

test('an interactive page has no static-page field', () => {
  assert.ok(
    includes(
      messages(
        page(
          front('implementations:\n  styles: internal\nvariants: []\n') +
            bodyWith(),
        ),
      ),
      'has no "variants"',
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
  assert.ok(includes(messages(settings), 'only for kind: interactive'))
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

test('a page of another kind needs no behaviour specification file', () => {
  const stat = page(
    front(
      'styles-class: pathable-widget\nvariants: []\nguarantees: []\n',
      'static',
    ) + bodyWith(''),
  )
  assert.deepEqual(behaviourFileProblems([stat], folder()), [])
})

test('behaviourSpecificationPaths names <slug>.feature for interactive pages only', () => {
  const dir = folder()
  const stat = page(
    front(
      'styles-class: pathable-widget\nvariants: []\nguarantees: []\n',
      'static',
    ) + bodyWith(''),
  )
  const found = behaviourSpecificationPaths([page(), stat], dir)
  assert.deepEqual(
    found.map((each) => each.path),
    [join(dir, 'widget.feature')],
  )
})
