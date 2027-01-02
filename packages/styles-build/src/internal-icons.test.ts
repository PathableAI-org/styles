// Which URLs of an internal stylesheet become data URIs.

import { assert, describe, it } from '@effect/vitest'

import { iconNames, inlineIcons, remainingUrls } from './internal-icons.ts'

it('a USWDS icon url becomes a data URI of the icon file', () => {
  const css = inlineIcons(
    'a { mask-image: url("../img/usa-icons/add.svg"); }',
    (name) => `<svg id="${name}"></svg>\n`,
  )
  assert.strictEqual(
    css,
    `a { mask-image: url("data:image/svg+xml,${encodeURIComponent('<svg id="add"></svg>')}"); }`,
  )
  assert.deepStrictEqual(remainingUrls(css), [])
})

it('any other relative url is left, for the build to report', () => {
  const css = inlineIcons('a { background: url(../img/other.svg); }', () => '')
  assert.deepStrictEqual(remainingUrls(css), ['../img/other.svg'])
})

it('an icon with no text keeps its url, for the build to report', () => {
  const css = inlineIcons(
    'a { mask-image: url("../img/usa-icons/add.svg"); }',
    () => undefined,
  )
  assert.deepStrictEqual(remainingUrls(css), ['../img/usa-icons/add.svg'])
})

describe('iconNames', () => {
  it('names each icon once', () => {
    assert.deepStrictEqual(
      iconNames(
        'a{m:url(../img/usa-icons/add.svg)}b{m:url("../img/usa-icons/add.svg")}c{m:url(../img/x.svg)}',
      ),
      ['add'],
    )
  })
})
