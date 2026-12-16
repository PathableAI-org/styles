import assert from 'node:assert/strict'
import { test } from 'node:test'

import { inlineIcons, remainingUrls } from './inline-internal-icons.mjs'

test('a USWDS icon url becomes a data URI of the icon file', () => {
  const css = inlineIcons(
    'a { mask-image: url("../img/usa-icons/add.svg"); }',
    (name) => `<svg id="${name}"></svg>\n`,
  )
  assert.equal(
    css,
    `a { mask-image: url("data:image/svg+xml,${encodeURIComponent('<svg id="add"></svg>')}"); }`,
  )
  assert.deepEqual(remainingUrls(css), [])
})

test('any other relative url is left, for the build to report', () => {
  const css = inlineIcons('a { background: url(../img/other.svg); }', () => '')
  assert.deepEqual(remainingUrls(css), ['../img/other.svg'])
})
