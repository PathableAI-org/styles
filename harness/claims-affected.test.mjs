import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

import {
  affectedComponents,
  fullRunReason,
  parseAffectedArgs,
  renderAffectedSummary,
} from './claims-affected.mjs'

const scratch = mkdtempSync(join(tmpdir(), 'claims-affected-'))
after(() => rmSync(scratch, { recursive: true, force: true }))

let counter = 0
const write = (path, text) => {
  mkdirSync(join(path, '..'), { recursive: true })
  writeFileSync(path, text)
}

/** The default modules: each owns the `pathable-<name>` class. */
const MODULES = [
  { name: 'base', file: 'base.css', classes: [], requires: [] },
  { name: 'utilities', file: 'utilities.css', classes: [], requires: [] },
  { name: 'shared-icon', file: 'shared-icon.css', classes: [], requires: [] },
  {
    name: 'alert',
    file: 'alert.css',
    classes: ['pathable-alert'],
    requires: ['shared-icon'],
  },
  {
    name: 'button',
    file: 'button.css',
    classes: ['pathable-button'],
    requires: [],
  },
  { name: 'card', file: 'card.css', classes: ['pathable-card'], requires: [] },
]

/**
 * A styles package root: dist/css with a manifest and one CSS file per
 * module, plus the served `assets` (relative path to text).
 */
function build(modules = MODULES, css = {}, assets = {}) {
  counter += 1
  const root = join(scratch, `styles-${counter}`)
  const dir = join(root, 'dist/css')
  mkdirSync(dir, { recursive: true })
  write(join(dir, 'manifest.json'), JSON.stringify({ modules }))
  for (const { name, file } of modules)
    write(join(dir, file), css[name] ?? `/* ${name} */`)
  for (const [path, text] of Object.entries(assets))
    write(join(root, path), text)
  return root
}

/** A fixtures folder: `{ slug: { file: html } }`. */
function fixtures(layout) {
  counter += 1
  const root = join(scratch, `fixtures-${counter}`)
  for (const [slug, files] of Object.entries(layout)) {
    for (const [file, html] of Object.entries(files))
      write(join(root, slug, file), html)
  }
  return root
}

/** A component page whose public styles implementation has `behaviour`. */
const page = (
  slug,
  enrol = true,
  behaviour = 'static',
  visibility = 'public',
) => ({
  slug,
  file: `${slug}.md`,
  data: {
    kind: 'component',
    implementations: { styles: { behaviour, visibility } },
    ...(enrol ? { accessibility: {} } : {}),
  },
})
const PAGES = [
  page('alert'),
  page('button'),
  page('card'),
  page('plain', false),
]
const ROOT = fixtures({
  alert: { 'default.html': '<div class="pathable-alert">a</div>' },
  button: {
    'default.html': '<button class="pathable-button">b</button>',
    'second.html': '<button class="pathable-button">c</button>',
  },
  card: { 'default.html': '<div class="pathable-card">c</div>' },
  plain: { 'default.html': '<div class="pathable-card">p</div>' },
})

const run = (changedPaths, baseStyles, headStyles) =>
  affectedComponents({
    pages: PAGES,
    changedPaths,
    baseStyles,
    headStyles,
    root: ROOT,
  })
const slugs = (result) => result.components.map(({ slug }) => slug)

test('a changed module selects every component whose fixtures load it', () => {
  const result = run(
    ['packages/styles/src/alert.scss'],
    build(),
    build(MODULES, { alert: '.x{}' }),
  )
  assert.equal(result.mode, 'some')
  assert.deepEqual(slugs(result), ['alert'])
  assert.deepEqual(result.components[0].reasons, [
    'module alert changed (loaded by alert/default.html)',
  ])
})

test('a changed shared module selects the components that require it', () => {
  const result = run([], build(), build(MODULES, { 'shared-icon': '.y{}' }))
  assert.deepEqual(slugs(result), ['alert'])
  assert.match(result.components[0].reasons[0], /^module shared-icon changed/u)
})

test('a changed base module selects every enrolled component, not the unenrolled', () => {
  const result = run([], build(), build(MODULES, { base: '.z{}' }))
  assert.equal(result.mode, 'some')
  assert.deepEqual(slugs(result), ['alert', 'button', 'card'])
  assert.deepEqual(result.components[1].reasons, [
    'module base changed (loaded by button/default.html, button/second.html)',
  ])
})

test('a component page change selects only that component', () => {
  const result = run(['components/pages/button.md'], build(), build())
  assert.deepEqual(result, {
    mode: 'some',
    reason: null,
    components: [{ slug: 'button', reasons: ['component page changed'] }],
  })
})

test('a fixture folder change selects only that component', () => {
  const result = run(['fixtures/card/default.html'], build(), build())
  assert.deepEqual(result.components, [
    { slug: 'card', reasons: ['fixture folder changed'] },
  ])
})

test('a component carries every reason that applied', () => {
  const result = run(
    ['components/pages/card.md', 'fixtures/card/default.html'],
    build(),
    build(MODULES, { card: '.c{}' }),
  )
  assert.deepEqual(result.components[0].reasons, [
    'module card changed (loaded by card/default.html)',
    'component page changed',
    'fixture folder changed',
  ])
})

test('a change to the unenrolled component selects nothing', () => {
  const result = run(
    ['components/pages/plain.md', 'fixtures/plain/default.html'],
    build(),
    build(),
  )
  assert.equal(result.mode, 'none')
})

test('a change to no claims input selects nothing', () => {
  const result = run(['README.md', 'docs/testing/README.md'], build(), build())
  assert.deepEqual(result, { mode: 'none', reason: null, components: [] })
})

for (const path of [
  'harness/claims.mjs',
  'harness/page.html',
  'fixtures/package.json',
  'fixtures/checks/reader.mjs',
  'fixtures/checks/check.mjs',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'patches/some.patch',
  '.github/actions/setup/action.yml',
  '.node-version',
  '.github/workflows/ci-full.yml',
]) {
  test(`a change to ${path} selects every enrolled component`, () => {
    const result = run([path], build(), build())
    assert.equal(result.mode, 'all')
    assert.match(result.reason, new RegExp(path.replace(/[.]/gu, '\\.'), 'u'))
    assert.deepEqual(result.components, [])
    assert.notEqual(fullRunReason([path]), null)
  })
}

test('other paths do not force a full run', () => {
  assert.equal(fullRunReason(['fixtures/alert/default.html']), null)
  assert.equal(fullRunReason(['.github/workflows/ci-fast.yml']), null)
  assert.equal(fullRunReason([]), null)
})

test('an added or removed module selects every enrolled component', () => {
  const fewer = MODULES.filter(({ name }) => name !== 'card')
  const added = run([], build(fewer), build())
  assert.equal(added.mode, 'all')
  assert.match(added.reason, /module card added/u)
  const removed = run([], build(), build(fewer))
  assert.equal(removed.mode, 'all')
  assert.match(removed.reason, /module card removed/u)
})

test('an unreadable or missing manifest selects every enrolled component', () => {
  counter += 1
  const empty = join(scratch, `empty-${counter}`)
  mkdirSync(empty)
  const missingBase = run([], empty, build())
  assert.equal(missingBase.mode, 'all')
  assert.match(missingBase.reason, /base build's manifest/u)
  const missingHead = run([], build(), join(scratch, 'nowhere'))
  assert.equal(missingHead.mode, 'all')
  assert.match(missingHead.reason, /head build's manifest/u)
  const broken = build()
  write(join(broken, 'dist/css/manifest.json'), '{not json')
  assert.equal(run([], broken, build()).mode, 'all')
  write(join(broken, 'dist/css/manifest.json'), '{"modules": 3}')
  assert.equal(run([], build(), broken).mode, 'all')
})

test('a module file missing from a build selects every enrolled component', () => {
  const head = build()
  rmSync(join(head, 'dist/css/card.css'))
  const result = run([], build(), head)
  assert.equal(result.mode, 'all')
  assert.match(result.reason, /module card is missing/u)
})

const ASSETS = { 'img/sprite.svg': '<svg/>', 'fonts/a/b.woff2': 'font' }

test('identical assets and CSS select nothing', () => {
  const result = run([], build(MODULES, {}, ASSETS), build(MODULES, {}, ASSETS))
  assert.equal(result.mode, 'none')
})

for (const [label, head, path] of [
  [
    'changed',
    { ...ASSETS, 'img/sprite.svg': '<svg>x</svg>' },
    'img/sprite.svg',
  ],
  ['added', { ...ASSETS, 'fonts/new.woff2': 'n' }, 'fonts/new.woff2'],
  ['removed', { 'fonts/a/b.woff2': 'font' }, 'img/sprite.svg'],
  [
    'nested changed',
    { ...ASSETS, 'fonts/a/b.woff2': 'other' },
    'fonts/a/b.woff2',
  ],
  ['nested added', { ...ASSETS, 'img/c/d.svg': '<svg/>' }, 'img/c/d.svg'],
  ['nested removed', { 'img/sprite.svg': '<svg/>' }, 'fonts/a/b.woff2'],
]) {
  test(`a ${label} served asset selects every enrolled component`, () => {
    const result = run([], build(MODULES, {}, ASSETS), build(MODULES, {}, head))
    assert.equal(result.mode, 'all')
    assert.equal(
      result.reason,
      `served asset ${path} changed, which any fixture may load`,
    )
    assert.deepEqual(result.components, [])
  })
}

test('only enrolled static and interactive pages are candidates', () => {
  const affected = (pages) =>
    affectedComponents({
      pages,
      changedPaths: ['components/pages/alert.md'],
      baseStyles: build(),
      headStyles: build(),
      root: ROOT,
    })
  const enrolledInteractive = affected([page('alert', true, 'interactive')])
  assert.equal(enrolledInteractive.mode, 'some')
  assert.deepEqual(
    enrolledInteractive.components.map(({ slug }) => slug),
    ['alert'],
  )
  assert.equal(affected([page('alert', false, 'interactive')]).mode, 'none')
  const utility = {
    slug: 'alert',
    file: 'alert.md',
    data: { kind: 'utility', accessibility: {} },
  }
  assert.equal(affected([utility]).mode, 'none')
})

test('a changed internal stylesheet selects the enrolled interactive page that owns it', () => {
  const affected = (
    baseCss,
    headCss,
    pages = [page('accordion', true, 'interactive', 'internal')],
  ) =>
    affectedComponents({
      pages,
      changedPaths: [],
      baseStyles: build(
        MODULES,
        {},
        { 'dist/internal/accordion.css': baseCss },
      ),
      headStyles: build(
        MODULES,
        {},
        { 'dist/internal/accordion.css': headCss },
      ),
      root: ROOT,
    })
  const changed = affected('.a { color: red }', '.a { color: blue }')
  assert.equal(changed.mode, 'some')
  assert.deepEqual(changed.components, [
    {
      slug: 'accordion',
      reasons: ['internal CSS dist/internal/accordion.css changed'],
    },
  ])
  assert.equal(affected('.a { color: red }', '.a { color: red }').mode, 'none')
  const orphan = affected('.a {}', '.a { color: blue }', [
    page('accordion', false, 'interactive', 'internal'),
  ])
  assert.equal(orphan.mode, 'all')
  assert.match(orphan.reason, /dist\/internal\/accordion\.css changed/u)
})

test('the command line names --all or --base with its build folders', () => {
  assert.deepEqual(parseAffectedArgs(['--all', 'a push']), { all: 'a push' })
  assert.deepEqual(
    parseAffectedArgs(['--base', 'origin/main', '--paths-only']),
    {
      base: 'origin/main',
      pathsOnly: true,
    },
  )
  assert.deepEqual(
    parseAffectedArgs([
      '--base',
      'b',
      '--base-styles',
      'x',
      '--head-styles',
      'y',
    ]),
    { base: 'b', baseStyles: 'x', headStyles: 'y' },
  )
  assert.throws(() => parseAffectedArgs([]), /name --all/u)
  assert.throws(() => parseAffectedArgs(['--all']), /needs a reason/u)
  assert.throws(() => parseAffectedArgs(['--base']), /needs a git ref/u)
  assert.throws(() => parseAffectedArgs(['--fast']), /unknown option/u)
  assert.throws(
    () => parseAffectedArgs(['--all', 'r', '--base', 'b']),
    /cannot be combined/u,
  )
  assert.throws(() => parseAffectedArgs(['--base', 'b']), /--base-styles/u)
  assert.throws(
    () =>
      parseAffectedArgs(['--base', 'b', '--paths-only', '--base-styles', 'x']),
    /cannot be combined/u,
  )
})

test('the summary lists each component with its reasons', () => {
  const some = renderAffectedSummary({
    mode: 'some',
    components: [{ slug: 'alert', reasons: ['a', 'b'] }],
  })
  assert.match(some, /- alert: a; b/u)
  assert.match(
    renderAffectedSummary({ mode: 'all', reason: 'a push' }),
    /Every enrolled component runs: a push/u,
  )
  assert.match(renderAffectedSummary({ mode: 'none' }), /only declarations/u)
})
