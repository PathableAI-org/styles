import assert from 'node:assert/strict'
import { test } from 'node:test'

import { internalCssProblems } from './check-packed-css.mjs'

const internal =
  '.pathable-accordion { margin: 0; }\n.pathable-accordion__button[aria-expanded="false"] { color: red; }\n'
const publicCss = '.pathable-button { margin: 0; }\n'
const manifest = JSON.stringify({ modules: [{ classes: ['pathable-button'] }] })

const packed = (extra = {}) =>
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

test('an internal stylesheet that no public file names has no problem', () => {
  assert.deepEqual(internalCssProblems(packed(), ['accordion']), [])
})

test('a source entry with no packed internal stylesheet is a problem', () => {
  const files = packed()
  files.delete('dist/internal/accordion.css')
  assert.deepEqual(internalCssProblems(files, ['accordion']), [
    'the packed package lacks dist/internal/accordion.css',
  ])
})

test('an internal class in a public bundle is a problem', () => {
  for (const file of ['dist/styles.css', 'dist/components.css']) {
    const problems = internalCssProblems(
      packed({
        [file]: `${publicCss}.pathable-accordion__content { margin: 0; }\n`,
      }),
      ['accordion'],
    )
    assert.equal(problems.length, 1, file)
    assert.match(
      problems[0],
      new RegExp(`${file} holds \\.pathable-accordion__content`, 'u'),
    )
  }
})

test('an internal class in a CSS module or the manifest is a problem', () => {
  const inModule = internalCssProblems(
    packed({ 'dist/css/accordion.css': internal }),
    ['accordion'],
  )
  assert.equal(inModule.length, 2)
  const inManifest = internalCssProblems(
    packed({
      'dist/css/manifest.json': JSON.stringify({
        modules: [{ classes: ['pathable-accordion'] }],
      }),
    }),
    ['accordion'],
  )
  assert.equal(inManifest.length, 1)
  assert.match(inManifest[0], /manifest\.json holds \.pathable-accordion/u)
})

test('a class that only starts like the page slug is public', () => {
  assert.deepEqual(
    internalCssProblems(
      packed({
        'dist/styles.css': `${publicCss}.pathable-accordion-like { margin: 0; }\n`,
      }),
      ['accordion'],
    ),
    [],
  )
})

test('an internal stylesheet url that does not resolve in the package is a problem', () => {
  const css = `${internal}.pathable-accordion__button::after { mask-image: url("../../img/usa-icons/add.svg"); }\n`
  const files = packed({ 'dist/internal/accordion.css': css })
  const missing = internalCssProblems(files, ['accordion'], [...files.keys()])
  assert.equal(missing.length, 1)
  assert.match(missing[0], /names \.\.\/\.\.\/img\/usa-icons\/add\.svg/u)
  assert.deepEqual(
    internalCssProblems(
      files,
      ['accordion'],
      [...files.keys(), 'img/usa-icons/add.svg'],
    ),
    [],
  )
})

test('an inlined data URI is not a file the package must hold', () => {
  const css = `${internal}.pathable-accordion__button::after { mask-image: url("data:image/svg+xml,%3Csvg%3E%3C%2Fsvg%3E"); }\n`
  const files = packed({ 'dist/internal/accordion.css': css })
  assert.deepEqual(internalCssProblems(files, ['accordion']), [])
})
