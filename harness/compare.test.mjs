import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createElement as h, useId } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { compareToFixture, uniquifyIds } from './compare.mjs'

const fixture = `
<section aria-labelledby="title">
  <h2 id="title" class="pathable-sr-only extra">Upcoming sessions</h2>
  <p>Three sessions are booked.</p>
</section>
`

function Labelled({ suffix = '' }) {
  const id = `${useId()}${suffix}`
  return h(
    'section',
    { 'aria-labelledby': id },
    h('h2', { className: 'extra pathable-sr-only', id }, 'Upcoming sessions'),
    h('p', null, 'Three sessions are booked.'),
  )
}

/** Renders a React element and compares it with a fixture. */
function expectToRenderFixture(element, fixtureHtml) {
  compareToFixture(renderToStaticMarkup(element), fixtureHtml)
}

test('passes when attribute and class order differ', () => {
  expectToRenderFixture(
    h('p', { 'data-b': '2', className: 'b a', 'data-a': '1' }, 'Text'),
    '<p data-a="1" data-b="2" class="a b">Text</p>',
  )
})

test('passes when generated IDs differ but references resolve to the same element', () => {
  expectToRenderFixture(h(Labelled, { suffix: '-generated' }), fixture)
})

test('fails when the component adds a wrapper element', () => {
  assert.throws(
    () =>
      expectToRenderFixture(
        h('div', null, h('p', null, 'Text')),
        '<p>Text</p>',
      ),
    /rendered markup/u,
  )
})

test('fails when a class moves to another element', () => {
  assert.throws(
    () =>
      expectToRenderFixture(
        h('p', { className: 'pathable-sr-only' }, h('span', null, 'Text')),
        '<p><span class="pathable-sr-only">Text</span></p>',
      ),
    /rendered markup/u,
  )
})

test('fails when an ID reference does not resolve', () => {
  assert.throws(
    () =>
      expectToRenderFixture(
        h(
          'section',
          { 'aria-labelledby': 'missing' },
          h('h2', { id: 'title' }, 'Upcoming sessions'),
        ),
        '<section aria-labelledby="title"><h2 id="title">Upcoming sessions</h2></section>',
      ),
    /aria-labelledby="missing"> refers to an id that is not in the markup/u,
  )
})

test('fails when a reference points at a different element', () => {
  assert.throws(
    () =>
      expectToRenderFixture(
        h(
          'section',
          { 'aria-labelledby': 'b' },
          h('h2', { id: 'a' }, 'Upcoming sessions'),
          h('p', { id: 'b' }, 'Three sessions are booked.'),
        ),
        '<section aria-labelledby="a"><h2 id="a">Upcoming sessions</h2><p id="b">Three sessions are booked.</p></section>',
      ),
    /rendered markup/u,
  )
})

test('fails when the text differs', () => {
  assert.throws(
    () => expectToRenderFixture(h('p', null, 'Other words'), '<p>Text</p>'),
    /rendered markup/u,
  )
})

test('fails when a space between inline words is missing', () => {
  assert.throws(
    () =>
      expectToRenderFixture(
        h(
          'a',
          { href: '/edit' },
          'Edit',
          h('span', { className: 'pathable-sr-only' }, "Jordan Lee's profile"),
        ),
        `<a href="/edit">Edit<span class="pathable-sr-only"> Jordan Lee's profile</span></a>`,
      ),
    /rendered text/u,
  )
})

test('compares style attributes rather than ignoring them', () => {
  assert.throws(
    () =>
      expectToRenderFixture(
        h('p', { style: { color: 'red' } }, 'Text'),
        '<p>Text</p>',
      ),
    /rendered markup/u,
  )
})

test('fails when an svg differs', () => {
  assert.throws(
    () =>
      expectToRenderFixture(
        h(
          'svg',
          { className: 'pathable-icon', 'aria-hidden': 'true' },
          h('use', { href: '#check' }),
        ),
        '<svg class="pathable-icon" aria-hidden="true"><use href="#close"></use></svg>',
      ),
    /rendered markup/u,
  )
})

test('passes when an svg matches', () => {
  expectToRenderFixture(
    h(
      'svg',
      { className: 'pathable-icon', 'aria-hidden': 'true' },
      h('use', { href: '#check' }),
    ),
    '<svg aria-hidden="true" class="pathable-icon"><use href="#check"></use></svg>',
  )
})

test('passes when the fixture wraps text across lines', () => {
  expectToRenderFixture(
    h('p', null, 'Three sessions are booked for this week.'),
    '<p>\n  Three sessions are booked\n  for this week.\n</p>',
  )
})

test('fails when a fragment link points at a different element', () => {
  assert.throws(
    () =>
      expectToRenderFixture(
        h(
          'div',
          null,
          h('a', { href: '#main-content' }, 'Skip'),
          h('main', { id: 'main' }, 'Content'),
        ),
        '<div><a href="#main-content">Skip</a><main id="main-content">Content</main></div>',
      ),
    /rendered markup/u,
  )
})

test('compares a fragment link to an ID outside the markup literally', () => {
  expectToRenderFixture(
    h('a', { href: '#main-content' }, 'Skip to main content'),
    '<a href="#main-content">Skip to main content</a>',
  )
})

test('fails when an aria-flowto reference does not resolve', () => {
  assert.throws(
    () =>
      expectToRenderFixture(
        h('p', { 'aria-flowto': 'next' }, 'Text'),
        '<p aria-flowto="next">Text</p><p id="next">More</p>',
      ),
    /refers to an id that is not in the markup/u,
  )
})

test('ignores an empty id', () => {
  expectToRenderFixture(h('p', { id: '' }, 'Text'), '<p>Text</p>')
})

test('keeps a non-breaking space distinct from a space', () => {
  assert.throws(
    () => expectToRenderFixture(h('p', null, 'a b'), '<p>a&nbsp;b</p>'),
    /rendered markup/u,
  )
})

test('keeps whitespace inside pre', () => {
  assert.throws(
    () => expectToRenderFixture(h('pre', null, 'a b'), '<pre>a\nb</pre>'),
    /rendered markup/u,
  )
})

test('fails when a space before an inline button is missing', () => {
  assert.throws(
    () =>
      expectToRenderFixture(
        h('p', null, 'Read', h('button', { type: 'button' }, 'more')),
        '<p>Read <button type="button">more</button></p>',
      ),
    /rendered text/u,
  )
})

test('fails when a space beside an inline icon is missing', () => {
  assert.throws(
    () =>
      expectToRenderFixture(
        h('p', null, 'Read', h('svg', { 'aria-hidden': 'true' }), 'more'),
        '<p>Read <svg aria-hidden="true"></svg> more</p>',
      ),
    /rendered text/u,
  )
})

test('fails when a dangling fragment link matches a renumbered id', () => {
  // Both sides renumber their one id to id-1. The fixture's link resolves
  // to it; the component's literal "#id-1" resolves to nothing.
  assert.throws(
    () =>
      expectToRenderFixture(
        h(
          'div',
          null,
          h('a', { href: '#id-1' }, 'Details'),
          h('p', { id: 'details' }, 'More'),
        ),
        '<div><a href="#details">Details</a><p id="details">More</p></div>',
      ),
    /rendered markup/u,
  )
})

test('compares whitespace inside script and style exactly', () => {
  assert.throws(
    () =>
      compareToFixture(
        '<script>const label = "a  b"</script>',
        '<script>const label = "a b"</script>',
      ),
    /rendered markup/u,
  )
  assert.throws(
    () =>
      compareToFixture(
        '<style>.a::before { content: "x  y"; }</style>',
        '<style>.a::before { content: "x y"; }</style>',
      ),
    /rendered markup/u,
  )
})

test('compares the text at either end of pre and textarea exactly', () => {
  assert.throws(
    () => expectToRenderFixture(h('pre', null, 'a '), '<pre>a</pre>'),
    /rendered markup/u,
  )
  assert.throws(
    () =>
      expectToRenderFixture(
        h('textarea', { defaultValue: 'a ' }),
        '<textarea>a</textarea>',
      ),
    /rendered markup/u,
  )
})

test('keeps a non-breaking space at the end of ordinary text', () => {
  assert.throws(
    () => expectToRenderFixture(h('p', null, 'a'), '<p>a&nbsp;</p>'),
    /rendered markup/u,
  )
})

test('still ignores HTML whitespace at either end of ordinary text', () => {
  expectToRenderFixture(h('p', null, 'a'), '<p>\n  a\n</p>')
})

test('uniquifyIds suffixes IDs and the references to them', () => {
  const html = uniquifyIds(
    '<a href="#t">x</a><h2 id="t" aria-describedby="t">T</h2><label for="other">y</label>',
    'a',
  )
  assert.match(html, /href="#t-a"/u)
  assert.match(html, /id="t-a"/u)
  assert.match(html, /aria-describedby="t-a"/u)
  assert.match(html, /for="other"/u)
})

test('a mismatch shows a line diff', () => {
  assert.throws(
    () => compareToFixture('<p>One</p><p>Two</p>', '<p>One</p><p>Three</p>'),
    /--- diff[\s\S]*\n- +Three[\s\S]*\n\+ +Two/u,
  )
})
