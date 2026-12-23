import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  allowedFor,
  checkMarkup,
  stylesClassesFrom,
} from './markup-contract.mjs'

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

// A component whose fixture uses public utility classes, with the styles class
// list assembled from a synthetic manifest and utilities stylesheet.
const withUtilities = allowedFor({
  fixtures: [
    '<div class="pathable-box grid-row mobile-lg:grid-col-6 made-up"></div>',
  ],
  stylesClasses: stylesClassesFrom(
    { modules: [{ name: 'box', classes: ['pathable-box'] }] },
    undefined,
    '.grid-row { display: flex } .grid-gap { margin: 0 } @media (min-width: 30em) { .mobile-lg\\:grid-col-6 { width: 50% } }',
  ),
  root: 'pathable-box',
})

test('a public utility class a fixture uses is allowed, responsive prefix included', () => {
  const state = [
    element({
      classes: ['pathable-box', 'grid-row', 'mobile-lg:grid-col-6'],
    }),
  ]
  assert.deepEqual(checkMarkup(state, withUtilities), [])
})

test('a public utility class the fixtures do not use is not allowed', () => {
  const problems = checkMarkup(
    [element({ classes: ['pathable-box', 'grid-gap'] })],
    withUtilities,
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0], /"grid-gap"/u)
})

test('a class in neither the fixtures nor the styles output is not allowed', () => {
  const problems = checkMarkup(
    [element({ classes: ['pathable-box', 'unknown'] })],
    withUtilities,
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0], /"unknown"/u)
})

test('a fixture class in no styles output is not allowed beside utilities', () => {
  const problems = checkMarkup(
    [element({ classes: ['pathable-box', 'made-up'] })],
    withUtilities,
  )
  assert.equal(problems.length, 1)
  assert.match(problems[0], /"made-up"/u)
})

test('the styles class list holds the internal stylesheet classes', () => {
  const classes = stylesClassesFrom(
    { modules: [] },
    '.pathable-box__internal { color: red }',
    '',
  )
  assert.deepEqual([...classes], ['pathable-box__internal'])
})

test('a state with no component element fails', () => {
  const problems = checkMarkup([], allowed)
  assert.equal(problems.length, 1)
  assert.match(problems[0], /\.pathable-box/u)
})
