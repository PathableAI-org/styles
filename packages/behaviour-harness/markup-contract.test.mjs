import assert from 'node:assert/strict'
import { test } from 'node:test'

import { allowedFor, checkMarkup } from './markup-contract.mjs'

const FIXTURES = [
  '<div class="pathable-box pathable-box--wide"><button class="pathable-box__button" aria-expanded="true" data-open></button><div class="pathable-box__body" role="region" hidden></div></div>',
  '<div class="pathable-box"><p class="pathable-undefined"></p></div>',
]

// `pathable-undefined` is in a fixture but in no styles class list.
const STYLES = new Set([
  'pathable-box',
  'pathable-box--wide',
  'pathable-box__button',
  'pathable-box__body',
])

const allowed = allowedFor({
  fixtures: FIXTURES,
  stylesClasses: STYLES,
  root: 'pathable-box',
})

const element = (overrides) => ({
  tag: 'div',
  id: '',
  classes: ['pathable-box'],
  attributes: ['class'],
  style: false,
  ...overrides,
})

test('a state whose classes and attributes all appear in the fixtures passes', () => {
  const state = [
    element({ classes: ['pathable-box', 'pathable-box--wide'] }),
    element({
      tag: 'button',
      classes: ['pathable-box__button'],
      attributes: ['class', 'type', 'id', 'aria-expanded', 'data-open'],
    }),
    element({
      classes: ['pathable-box__body'],
      attributes: ['class', 'role', 'hidden'],
    }),
  ]
  assert.deepEqual(checkMarkup(state, allowed), [])
})

test('an attribute value is not part of the contract: only names are', () => {
  const state = [element({ attributes: ['class', 'aria-expanded'] })]
  assert.deepEqual(checkMarkup(state, allowed), [])
})

test('an extra class fails and names the class and the element', () => {
  const problems = checkMarkup(
    [element({ id: 'x', classes: ['pathable-box', 'extra'] })],
    allowed,
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0], /"extra"/u)
  assert.match(problems[0], /<div id="x" class="pathable-box extra">/u)
})

test('an undeclared data-* attribute fails and names the attribute', () => {
  const problems = checkMarkup(
    [element({ attributes: ['class', 'data-surprise'] })],
    allowed,
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0], /"data-surprise"/u)
})

test('an undeclared role, aria-* or hidden attribute fails', () => {
  const problems = checkMarkup(
    [element({ attributes: ['role', 'aria-live', 'aria-expanded', 'hidden'] })],
    allowedFor({
      fixtures: ['<div class="pathable-box" aria-expanded="true"></div>'],
      stylesClasses: STYLES,
      root: 'pathable-box',
    }),
  )
  assert.equal(problems.length, 3)
})

test('a style attribute fails', () => {
  const problems = checkMarkup(
    [element({ attributes: ['class', 'style'], style: true })],
    allowed,
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0], /style attribute/u)
})

test('a fixture class missing from the styles class list is not allowed', () => {
  assert.equal(allowed.classes.has('pathable-undefined'), false)
  const problems = checkMarkup(
    [element({ classes: ['pathable-box', 'pathable-undefined'] })],
    allowed,
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0], /"pathable-undefined"/u)
})

test('a styles-list class absent from the component fixtures is not allowed', () => {
  const stylesClasses = new Set([...STYLES, 'pathable-other'])
  assert.equal(stylesClasses.has('pathable-other'), true)
  assert.equal(
    FIXTURES.some((html) => html.includes('pathable-other')),
    false,
  )
  const withOther = allowedFor({
    fixtures: FIXTURES,
    stylesClasses,
    root: 'pathable-box',
  })
  const problems = checkMarkup(
    [element({ classes: ['pathable-box', 'pathable-other'] })],
    withOther,
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0], /"pathable-other"/u)
})

test('a state with no component element fails', () => {
  const problems = checkMarkup([], allowed)
  assert.equal(problems.length, 1)
  assert.match(problems[0], /\.pathable-box/u)
})
