// The plan of the CSS modules: segments, ownership, requires and coverage.

import { assert, it } from '@effect/vitest'
import { Result } from 'effect'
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
  type Segment,
} from './css-modules.ts'

/** Asserts a failure of the tag `tag`, whose message matches `message`. */
const assertFails = (
  result: Result.Result<unknown, { _tag: string; message: string }>,
  tag: string,
  message?: RegExp,
) => {
  if (Result.isSuccess(result)) assert.fail(`expected ${tag}`)
  assert.strictEqual(result.failure._tag, tag)
  if (message) assert.match(result.failure.message, message)
}

const success = Result.getOrThrow

const mod = (name: string, ...classes: Array<string>) => ({
  name,
  classes: new Set(classes),
})

const ALL = `@forward 'pathable-button';
// x
@use 'usa-icon/src/styles' as usa-icon;
@forward 'pathable-icon';`

it('wrapperNames reads forwards in order', () => {
  assert.deepStrictEqual(
    wrapperNames(
      "@forward 'pathable-button';\n// x\n@forward 'pathable-form-group';",
    ),
    ['button', 'form-group'],
  )
})

it('segmentIds and withMarkers cover forwards and USWDS uses', () => {
  assert.deepStrictEqual(segmentIds(ALL), ['button', 'shared-icon', 'icon'])
  const marked = withMarkers(ALL)
  assert.match(
    marked,
    /@use 'pathable-segment:shared-icon';\n@use 'usa-icon\/src\/styles'/u,
  )
  assert.strictEqual(marked.match(/pathable-segment:/gu)?.length, 3)
})

it('assertAllForwarded names a missing wrapper', () => {
  assertFails(
    assertAllForwarded(
      ['pathable-a.scss', 'pathable-all.scss', '_pathable-x.scss'],
      [],
    ),
    'NotForwarded',
    /does not forward: a$/u,
  )
  assert.isTrue(
    Result.isSuccess(
      assertAllForwarded(['pathable-a.scss', 'pathable-all.scss'], ['a']),
    ),
  )
})

it('splitSegments splits at markers and drops them', () => {
  const root = postcss.parse(
    '/*! pathable-segment a */.x{a:b}/*! pathable-segment b */.y{c:d}.z{e:f}',
  )
  const segments = success(splitSegments(root.nodes))
  assert.deepStrictEqual(
    segments.map(({ id, nodes }) => [id, nodes.length]),
    [
      ['a', 1],
      ['b', 2],
    ],
  )
  assertFails(
    splitSegments(postcss.parse('.x{a:b}').nodes),
    'RulesBeforeMarker',
  )
})

it('resolveEmptySegments renames a shared segment, else throws', () => {
  const seg = (id: string, css: string) => ({
    id,
    nodes: postcss.parse(css).nodes,
  })
  const out = success(
    resolveEmptySegments([
      seg('a', '.a{x:y}'),
      seg('shared-icon', '.i{x:y}'),
      seg('icon', ''),
    ]),
  )
  assert.deepStrictEqual(
    out.map(({ id }) => id),
    ['a', 'icon'],
  )
  assertFails(
    resolveEmptySegments([seg('a', '.a{x:y}'), seg('b', '')]),
    'EmptySegment',
    /b is empty/u,
  )
})

const withCss = (name: string, css: string) => ({
  name,
  css,
  classes: pathableClasses(css),
})

it('ownership: utility, then an exact wrapper name', () => {
  const owners = assignOwners(
    [
      withCss('button', '.pathable-select{a:b}'),
      mod('select'),
      withCss('x', '.pathable-sr-only{a:b}'),
    ],
    new Set(['pathable-sr-only']),
  )
  assert.strictEqual(owners.get('pathable-sr-only'), 'utilities')
  assert.strictEqual(owners.get('pathable-select'), 'select')
})

it('ownership: longest wrapper prefix among wrappers that name the class', () => {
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
  assert.strictEqual(owners.get('pathable-input-group'), 'input-prefix-suffix')
  assert.strictEqual(owners.get('pathable-form-group'), 'form-group')
  assert.strictEqual(owners.get('pathable-alert__body'), 'alert')
})

it('ownership: otherwise most selectors, a tie to the earlier module', () => {
  const owners = assignOwners(
    [
      withCss('pagination', '.pathable-current{a:b}'),
      withCss('sidenav', '.pathable-current,.x .pathable-current{a:b}'),
      withCss('tabs', '.pathable-tied{a:b}'),
      withCss('menu', '.pathable-tied{a:b}'),
    ],
    new Set(),
  )
  assert.strictEqual(owners.get('pathable-current'), 'sidenav')
  assert.strictEqual(owners.get('pathable-tied'), 'tabs')
})

it('requires: a rule for one module alone, plus base, in manifest order', () => {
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
  assert.deepStrictEqual(deriveRequires(modules, owners, new Set()), [
    [],
    ['base'],
    ['base', 'button'],
    ['base'],
    ['base'],
  ])
})

it('requires: a selector that needs a usa-* class outside :not() does not count', () => {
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
  assert.deepStrictEqual(deriveRequires(modules, owners, new Set()), [
    [],
    ['base'],
    ['base'],
    ['base', 'pagination'],
    ['base'],
  ])
})

it('coverage: each class owned once, every owned class in the bundle', () => {
  const modules = [
    { name: 'a', classes: ['pathable-a'] },
    { name: 'b', classes: ['pathable-b'] },
  ]
  assert.isTrue(
    Result.isSuccess(
      assertCoverage(modules, new Set(['pathable-a', 'pathable-b'])),
    ),
  )
  assertFails(
    assertCoverage(modules, new Set(['pathable-c'])),
    'CoverageMismatch',
    /owned by no module: pathable-c$/u,
  )
  assertFails(
    assertCoverage(
      [...modules, { name: 'c', classes: ['pathable-a'] }],
      new Set(),
    ),
    'CoverageMismatch',
    /\.pathable-a is owned by both a and c/u,
  )
})

it('moduleFile declares layer order and adds a charset only for non-ASCII', () => {
  assert.strictEqual(
    moduleFile('components', '.a{b:c}'),
    '@layer pathable.base, pathable.components, pathable.utilities;\n@layer pathable.components {\n.a{b:c}\n}\n',
  )
  assert.match(moduleFile('base', '.a{content:"é"}'), /^@charset "UTF-8";\n/u)
})

it('rewriteAssetUrls goes one level up', () => {
  assert.strictEqual(
    rewriteAssetUrls(
      'a{b:url("../img/x.svg")}c{d:url(../fonts/y)}e{f:url("")}',
    ),
    'a{b:url("../../img/x.svg")}c{d:url(../../fonts/y)}e{f:url("")}',
  )
})

const BOX = ['input', 'input-prefix-suffix', 'range', 'select', 'textarea']
const CONTROL = ['checkbox', 'fieldset', 'hint', 'radio', ...BOX].sort()
const classOf = (name: string) => `pathable-${name}`
const listOf = (names: Array<string>) =>
  names.map((n) => `.${classOf(n)}`).join(',')
const ownersOf = (names: Array<string>) =>
  new Map(names.map((n) => [classOf(n), n]))
const ALL_OWNERS = ownersOf([...CONTROL, 'button', 'sr-only', 'search'])
const seg = (id: string, css: string): Segment => ({ id, css })
const ids = (segments: ReadonlyArray<Segment>) => segments.map(({ id }) => id)

it('extractSharedRules moves a holder list to named shared modules in run order', () => {
  const out = success(
    extractSharedRules(
      [
        seg(
          'button',
          `${listOf(CONTROL)}{a:b}${listOf(BOX)}{c:d}.pathable-button{e:f}`,
        ),
        seg('hint', '.pathable-hint{a:b}'),
      ],
      ALL_OWNERS,
      new Set(),
    ),
  )
  assert.deepStrictEqual(ids(out), [
    'shared-form-control',
    'shared-form-control-box',
    'button',
    'hint',
  ])
  assert.strictEqual(out[0]?.css, `${listOf(CONTROL)}{a:b}`)
  assert.strictEqual(out[2]?.css, '.pathable-button{e:f}')
})

it('extractSharedRules keeps a list whose every rule spans the dependent', () => {
  const css =
    '.pathable-sr-only,.pathable-search{a:b}.pathable-sr-only,.pathable-search{c:d}'
  const segments = [seg('sr-only', css), seg('search', '.pathable-search{a:b}')]
  assert.deepStrictEqual(
    success(extractSharedRules(segments, ALL_OWNERS, new Set())),
    segments,
  )
})

it('extractSharedRules leaves shared-* segments untouched', () => {
  const segments = [
    seg('shared-input', `${listOf(BOX)}{a:b}.pathable-hint{c:d}`),
  ]
  assert.deepStrictEqual(
    success(extractSharedRules(segments, ALL_OWNERS, new Set())),
    segments,
  )
})

it('extractSharedRules throws for an unnamed span', () => {
  assertFails(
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
    'SharedRulesInvalid',
    /button.*hint,radio/u,
  )
})

it('extractSharedRules throws for non-adjacent runs', () => {
  assertFails(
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
    'SharedRulesInvalid',
    /non-adjacent/u,
  )
})

it('planModules throws when one span is extracted from two wrappers', () => {
  assertFails(
    planModules({
      segments: [
        ...BOX.map((name) => seg(name, `.${classOf(name)}{a:b}`)),
        seg('button', `${listOf(BOX)}{a:b}.pathable-button{c:d}`),
        seg('search', `${listOf(BOX)}{a:b}.pathable-search{c:d}`),
      ],
      baseCss: '',
      utilitiesCss: '',
    }),
    'DuplicateModule',
    /shared-form-control-box/u,
  )
})
