import assert from 'node:assert/strict'
import { test } from 'node:test'

import postcss from 'postcss'

import {
  assertAllForwarded,
  assertCoverage,
  assignOwners,
  deriveRequires,
  extractSharedRules,
  moduleFile,
  pathableClasses,
  planModules,
  resolveEmptySegments,
  rewriteAssetUrls,
  segmentIds,
  splitSegments,
  withMarkers,
  wrapperNames,
} from './build-css-modules.mjs'

const mod = (name, ...classes) => ({ name, classes: new Set(classes) })

const ALL = `@forward 'pathable-button';
// x
@use 'usa-icon/src/styles' as usa-icon;
@forward 'pathable-icon';`

test('wrapperNames reads forwards in order', () => {
  assert.deepEqual(
    wrapperNames(
      "@forward 'pathable-button';\n// x\n@forward 'pathable-form-group';",
    ),
    ['button', 'form-group'],
  )
})

test('segmentIds and withMarkers cover forwards and USWDS uses', () => {
  assert.deepEqual(segmentIds(ALL), ['button', 'shared-icon', 'icon'])
  const marked = withMarkers(ALL)
  assert.match(
    marked,
    /@use 'pathable-segment:shared-icon';\n@use 'usa-icon\/src\/styles'/u,
  )
  assert.equal(marked.match(/pathable-segment:/gu).length, 3)
})

test('assertAllForwarded names a missing wrapper', () => {
  assert.throws(
    () =>
      assertAllForwarded(
        ['pathable-a.scss', 'pathable-all.scss', '_pathable-x.scss'],
        [],
      ),
    /a/u,
  )
  assert.doesNotThrow(() =>
    assertAllForwarded(['pathable-a.scss', 'pathable-all.scss'], ['a']),
  )
})

test('splitSegments splits at markers and drops them', () => {
  const root = postcss.parse(
    '/*! pathable-segment a */.x{a:b}/*! pathable-segment b */.y{c:d}.z{e:f}',
  )
  const segments = splitSegments(root.nodes)
  assert.deepEqual(
    segments.map(({ id, nodes }) => [id, nodes.length]),
    [
      ['a', 1],
      ['b', 2],
    ],
  )
  assert.throws(() => splitSegments(postcss.parse('.x{a:b}').nodes))
})

test('resolveEmptySegments renames a shared segment, else throws', () => {
  const seg = (id, css) => ({ id, nodes: postcss.parse(css).nodes })
  const out = resolveEmptySegments([
    seg('a', '.a{x:y}'),
    seg('shared-icon', '.i{x:y}'),
    seg('icon', ''),
  ])
  assert.deepEqual(
    out.map(({ id }) => id),
    ['a', 'icon'],
  )
  assert.throws(
    () => resolveEmptySegments([seg('a', '.a{x:y}'), seg('b', '')]),
    /b is empty/u,
  )
})

const withCss = (name, css) => ({
  name,
  css,
  classes: pathableClasses(css),
})

test('ownership: utility, then an exact wrapper name', () => {
  const owners = assignOwners(
    [
      withCss('button', '.pathable-select{a:b}'),
      mod('select'),
      withCss('x', '.pathable-sr-only{a:b}'),
    ],
    new Set(['pathable-sr-only']),
  )
  assert.equal(owners.get('pathable-sr-only'), 'utilities')
  assert.equal(owners.get('pathable-select'), 'select')
})

test('ownership: longest wrapper prefix among wrappers that name the class', () => {
  const owners = assignOwners(
    [
      withCss('input', '.pathable-input{a:b}'),
      withCss('input-prefix-suffix', '.pathable-input-group{a:b}'),
      withCss('form', '.pathable-form-group{a:b}'),
      withCss('form-group', '.pathable-form-group{a:b}'),
      withCss('alert', '.pathable-alert__body{a:b}'),
    ],
    new Set(),
  )
  assert.equal(owners.get('pathable-input-group'), 'input-prefix-suffix')
  assert.equal(owners.get('pathable-form-group'), 'form-group')
  assert.equal(owners.get('pathable-alert__body'), 'alert')
})

test('ownership: otherwise most selectors, a tie to the earlier module', () => {
  const owners = assignOwners(
    [
      withCss('pagination', '.pathable-current{a:b}'),
      withCss('sidenav', '.pathable-current,.x .pathable-current{a:b}'),
      withCss('tabs', '.pathable-tied{a:b}'),
      withCss('menu', '.pathable-tied{a:b}'),
    ],
    new Set(),
  )
  assert.equal(owners.get('pathable-current'), 'sidenav')
  assert.equal(owners.get('pathable-tied'), 'tabs')
})

test('requires: a rule for one module alone, plus base, in manifest order', () => {
  const modules = [
    { name: 'base', css: '' },
    {
      name: 'button',
      css: '.pathable-button,.pathable-input{a:b}.pathable-card .pathable-button{c:d}',
    },
    { name: 'input', css: '.usa-input{a:b}' },
    { name: 'card', css: '.pathable-card{a:b}' },
    { name: 'utilities', css: '' },
  ]
  const owners = new Map([
    ['pathable-button', 'button'],
    ['pathable-input', 'input'],
    ['pathable-card', 'card'],
  ])
  assert.deepEqual(deriveRequires(modules, owners, new Set()), [
    [],
    ['base'],
    ['base', 'button'],
    ['base'],
    ['base'],
  ])
})

test('requires: a selector that needs a usa-* class outside :not() does not count', () => {
  const modules = [
    { name: 'base', css: '' },
    { name: 'icon', css: '.pathable-icon{a:b}' },
    {
      name: 'pagination',
      css: '.usa-pagination .pathable-icon{a:b}.pathable-input:not(.usa-input--small){c:d}',
    },
    { name: 'input', css: '.pathable-input{a:b}' },
    { name: 'utilities', css: '' },
  ]
  const owners = new Map([
    ['pathable-icon', 'icon'],
    ['pathable-input', 'input'],
  ])
  assert.deepEqual(deriveRequires(modules, owners, new Set()), [
    [],
    ['base'],
    ['base'],
    ['base', 'pagination'],
    ['base'],
  ])
})

test('coverage: each class owned once, every owned class in the bundle', () => {
  const modules = [
    { name: 'a', classes: ['pathable-a'] },
    { name: 'b', classes: ['pathable-b'] },
  ]
  assert.doesNotThrow(() =>
    assertCoverage(modules, new Set(['pathable-a', 'pathable-b'])),
  )
  assert.throws(() => assertCoverage(modules, new Set(['pathable-c'])))
  assert.throws(() =>
    assertCoverage(
      [...modules, { name: 'c', classes: ['pathable-a'] }],
      new Set(),
    ),
  )
})

test('moduleFile declares layer order and adds a charset only for non-ASCII', () => {
  assert.equal(
    moduleFile('components', '.a{b:c}'),
    '@layer pathable.base, pathable.components, pathable.utilities;\n@layer pathable.components {\n.a{b:c}\n}\n',
  )
  assert.match(moduleFile('base', '.a{content:"é"}'), /^@charset "UTF-8";\n/u)
})

test('rewriteAssetUrls goes one level up', () => {
  assert.equal(
    rewriteAssetUrls(
      'a{b:url("../img/x.svg")}c{d:url(../fonts/y)}e{f:url("")}',
    ),
    'a{b:url("../../img/x.svg")}c{d:url(../../fonts/y)}e{f:url("")}',
  )
})

const BOX = ['input', 'input-prefix-suffix', 'range', 'select', 'textarea']
const CONTROL = ['checkbox', 'fieldset', 'hint', 'radio', ...BOX].sort()
const classOf = (name) => `pathable-${name}`
const listOf = (names) => names.map((n) => `.${classOf(n)}`).join(',')
const ownersOf = (names) => new Map(names.map((n) => [classOf(n), n]))
const ALL_OWNERS = ownersOf([...CONTROL, 'button', 'sr-only', 'search'])
const seg = (id, css) => ({ id, css })
const ids = (segments) => segments.map(({ id }) => id)

test('extractSharedRules moves a holder list to named shared modules in run order', () => {
  const out = extractSharedRules(
    [
      seg(
        'button',
        `${listOf(CONTROL)}{a:b}${listOf(BOX)}{c:d}.pathable-button{e:f}`,
      ),
      seg('hint', '.pathable-hint{a:b}'),
    ],
    ALL_OWNERS,
    new Set(),
  )
  assert.deepEqual(ids(out), [
    'shared-form-control',
    'shared-form-control-box',
    'button',
    'hint',
  ])
  assert.equal(out[0].css, `${listOf(CONTROL)}{a:b}`)
  assert.equal(out[2].css, '.pathable-button{e:f}')
})

test('extractSharedRules keeps a list whose every rule spans the dependent', () => {
  const css =
    '.pathable-sr-only,.pathable-search{a:b}.pathable-sr-only,.pathable-search{c:d}'
  const segments = [seg('sr-only', css), seg('search', '.pathable-search{a:b}')]
  assert.deepEqual(
    extractSharedRules(segments, ALL_OWNERS, new Set()),
    segments,
  )
})

test('extractSharedRules leaves shared-* segments untouched', () => {
  const segments = [
    seg('shared-input', `${listOf(BOX)}{a:b}.pathable-hint{c:d}`),
  ]
  assert.deepEqual(
    extractSharedRules(segments, ALL_OWNERS, new Set()),
    segments,
  )
})

test('extractSharedRules throws for an unnamed span', () => {
  assert.throws(
    () =>
      extractSharedRules(
        [
          seg(
            'button',
            '.pathable-hint,.pathable-radio{a:b}.pathable-button{c:d}',
          ),
        ],
        ALL_OWNERS,
        new Set(),
      ),
    /button.*hint,radio/u,
  )
})

test('extractSharedRules throws for non-adjacent runs', () => {
  assert.throws(
    () =>
      extractSharedRules(
        [
          seg(
            'button',
            `${listOf(BOX)}{a:b}.pathable-button{c:d}${listOf(BOX)}{e:f}`,
          ),
        ],
        ALL_OWNERS,
        new Set(),
      ),
    /non-adjacent/u,
  )
})

test('planModules throws when one span is extracted from two wrappers', () => {
  assert.throws(
    () =>
      planModules({
        segments: [
          ...BOX.map((name) => seg(name, `.${classOf(name)}{a:b}`)),
          seg('button', `${listOf(BOX)}{a:b}.pathable-button{c:d}`),
          seg('search', `${listOf(BOX)}{a:b}.pathable-search{c:d}`),
        ],
        baseCss: '',
        utilitiesCss: '',
      }),
    /shared-form-control-box/u,
  )
})
