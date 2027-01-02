// The rules the packed CSS files keep.

import { assert, it } from '@effect/vitest'

import { internalCssProblems, usaSelectors } from './packed-css.ts'

const internal =
  '.pathable-accordion { margin: 0; }\n.pathable-accordion__button[aria-expanded="false"] { color: red; }\n'
const publicCss = '.pathable-button { margin: 0; }\n'
const manifest = JSON.stringify({ modules: [{ classes: ['pathable-button'] }] })

const packed = (extra: Record<string, string> = {}) =>
  new Map(
    Object.entries({
      'dist/internal/accordion.css': internal,
      'dist/styles.css': publicCss,
      'dist/components.css': publicCss,
      'dist/css/button.css': publicCss,
      'dist/css/manifest.json': manifest,
      ...extra,
    }),
  )

it('an internal stylesheet that no public file names has no problem', () => {
  assert.deepStrictEqual(internalCssProblems(packed(), ['accordion']), [])
})

it('a source entry with no packed internal stylesheet is a problem', () => {
  const files = packed()
  files.delete('dist/internal/accordion.css')
  assert.deepStrictEqual(internalCssProblems(files, ['accordion']), [
    'the packed package lacks dist/internal/accordion.css',
  ])
})

it('an internal class in a public bundle is a problem', () => {
  for (const file of ['dist/styles.css', 'dist/components.css']) {
    const problems = internalCssProblems(
      packed({
        [file]: `${publicCss}.pathable-accordion__content { margin: 0; }\n`,
      }),
      ['accordion'],
    )
    assert.strictEqual(problems.length, 1, file)
    assert.match(
      problems[0] ?? '',
      new RegExp(`${file} holds \\.pathable-accordion__content`, 'u'),
    )
  }
})

it('an internal class in a CSS module or the manifest is a problem', () => {
  const inModule = internalCssProblems(
    packed({ 'dist/css/accordion.css': internal }),
    ['accordion'],
  )
  assert.strictEqual(inModule.length, 2)
  const inManifest = internalCssProblems(
    packed({
      'dist/css/manifest.json': JSON.stringify({
        modules: [{ classes: ['pathable-accordion'] }],
      }),
    }),
    ['accordion'],
  )
  assert.strictEqual(inManifest.length, 1)
  assert.match(
    inManifest[0] ?? '',
    /manifest\.json holds \.pathable-accordion/u,
  )
})

it('a class that only starts like the page slug is public', () => {
  assert.deepStrictEqual(
    internalCssProblems(
      packed({
        'dist/styles.css': `${publicCss}.pathable-accordion-like { margin: 0; }\n`,
      }),
      ['accordion'],
    ),
    [],
  )
})

it('every internal stylesheet may name a packed file, not only the first', () => {
  const withUrl = (slug: string) =>
    `.pathable-${slug} { mask-image: url("x.svg"); }\n`
  const files = new Map([
    ['dist/internal/a.css', withUrl('a')],
    ['dist/internal/b.css', withUrl('b')],
    ['dist/internal/x.svg', '<svg></svg>'],
  ])
  assert.deepStrictEqual(internalCssProblems(files, ['a', 'b']), [])
})

it('an internal stylesheet url that does not resolve in the package is a problem', () => {
  const css = `${internal}.pathable-accordion__button::after { mask-image: url("../../img/usa-icons/add.svg"); }\n`
  const files = packed({ 'dist/internal/accordion.css': css })
  const missing = internalCssProblems(files, ['accordion'], [...files.keys()])
  assert.strictEqual(missing.length, 1)
  assert.match(missing[0] ?? '', /names \.\.\/\.\.\/img\/usa-icons\/add\.svg/u)
  assert.deepStrictEqual(
    internalCssProblems(
      files,
      ['accordion'],
      [...files.keys(), 'img/usa-icons/add.svg'],
    ),
    [],
  )
})

it('an inlined data URI is not a file the package must hold', () => {
  const css = `${internal}.pathable-accordion__button::after { mask-image: url("data:image/svg+xml,%3Csvg%3E%3C%2Fsvg%3E"); }\n`
  const files = packed({ 'dist/internal/accordion.css': css })
  assert.deepStrictEqual(internalCssProblems(files, ['accordion']), [])
})
it('usaSelectors finds usa- classes and class attributes anywhere in a selector', () => {
  assert.deepStrictEqual(
    usaSelectors(
      '.pathable-a, .usa-a { color: red } .pathable-b:not(.usa-b) { color: red } [class*=usa-c] { color: red } .pathable-d:not([class~=""]) { color: red } @keyframes k { from { color: red } }',
    ),
    ['.usa-a', '.pathable-b:not(.usa-b)', '[class*=usa-c]'],
  )
})
