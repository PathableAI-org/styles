import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  classify,
  contrastFindings,
  wrapInDarkBackground,
} from './dark-background.mjs'

const rule = (id, html) => ({
  id,
  nodes: [{ target: ['.x'], html, failureSummary: 'ratio  1.1\n' }],
})

test('the markup is wrapped in the dark container', () => {
  assert.equal(
    wrapInDarkBackground('<p>a</p>'),
    '<div class="pathable-dark-background">\n<p>a</p>\n</div>',
  )
})

test('only color-contrast nodes are findings, with their kind', () => {
  assert.deepEqual(
    contrastFindings({
      violations: [rule('color-contrast', '<a>1</a>'), rule('label', '<i>')],
      incomplete: [rule('color-contrast', '<a>2</a>')],
    }),
    [
      {
        kind: 'violation',
        target: '.x',
        html: '<a>1</a>',
        summary: 'ratio 1.1',
      },
      {
        kind: 'incomplete',
        target: '.x',
        html: '<a>2</a>',
        summary: 'ratio 1.1',
      },
    ],
  )
})

const finding = {
  kind: 'violation',
  target: '.x',
  html: '<a>Next</a>',
  summary: '',
}
const run = { fixture: 'p/a.html', viewport: 'desktop', findings: [finding] }

test('a finding with no record is unrecorded', () => {
  const { unrecorded, stale } = classify([run], [])
  assert.equal(unrecorded.length, 1)
  assert.deepEqual(stale, [])
})

test('a recorded finding passes, and one for another folder does not cover it', () => {
  const entry = { folder: 'p', html: 'Next', deviation: 'DEV-1' }
  assert.deepEqual(classify([run], [entry]), { unrecorded: [], stale: [] })
  const other = { ...entry, folder: 'q' }
  const result = classify([run], [other])
  assert.equal(result.unrecorded.length, 1)
  assert.deepEqual(result.stale, [other])
})

test('a record that matches nothing is stale', () => {
  const entry = { folder: 'p', html: 'Next', deviation: 'DEV-1' }
  const clean = { ...run, findings: [] }
  assert.deepEqual(classify([clean], [entry]), {
    unrecorded: [],
    stale: [entry],
  })
})

test('a record matches the node whatever whitespace its HTML has', () => {
  const entry = { folder: 'p', html: '<a class="x" href="/y">', deviation: 'D' }
  const spaced = {
    ...run,
    findings: [{ ...finding, html: '<a class="x"\n    href="/y">Next</a>' }],
  }
  assert.deepEqual(classify([spaced], [entry]), { unrecorded: [], stale: [] })
})

test('every record that covers a finding counts as used, not only the first', () => {
  const first = { folder: 'p', html: '<a', deviation: 'D' }
  const second = { folder: 'p', html: 'Next', deviation: 'D' }
  assert.deepEqual(classify([run], [first, second]), {
    unrecorded: [],
    stale: [],
  })
})
