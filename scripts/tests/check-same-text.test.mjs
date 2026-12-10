import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { compareFiles, normaliseText } from '../check-same-text.mjs'

const files = (entries) => new Map(Object.entries(entries))

// Temporary: protects the same-text rule of the milestone "Component pages as
// their own workspace". Removed when that milestone closes, with
// scripts/check-same-text.mjs.
void describe('same-text comparison (milestone: Component pages as their own workspace)', () => {
  void it('ignores whitespace and blank lines outside fenced code', () => {
    assert.deepEqual(
      compareFiles(
        files({ 'a.md': '# T  \n\n\nSome   text\n' }),
        files({ 'a.md': '# T\nSome text' }),
      ),
      [],
    )
  })

  void it('keeps whitespace inside fenced code exact', () => {
    const base = '```html\n<p>a</p>\n```\n'
    assert.equal(
      compareFiles(
        files({ 'a.mdx': base }),
        files({ 'a.mdx': '```html\n<p>a</p> \n```\n' }),
      ).length,
      1,
    )
    assert.equal(
      compareFiles(
        files({ 'a.mdx': base }),
        files({ 'a.mdx': '```html\n\n<p>a</p>\n```\n' }),
      ).length,
      1,
    )
  })

  void it('treats a longer closing fence and a different word as differences', () => {
    assert.equal(
      normaliseText('````\n  x\n```\n  y\n````\n  z'),
      '````\n  x\n```\n  y\n````\nz',
    )
    assert.equal(
      compareFiles(files({ 'a.md': 'one two' }), files({ 'a.md': 'one too' }))
        .length,
      1,
    )
  })

  void it('compares non-Markdown files exactly', () => {
    assert.equal(
      compareFiles(files({ 'a.css': 'a{}' }), files({ 'a.css': 'a{} ' }))
        .length,
      1,
    )
    assert.deepEqual(
      compareFiles(files({ 'a.css': 'a{}' }), files({ 'a.css': 'a{}' })),
      [],
    )
  })

  void it('reports a file on one side only', () => {
    assert.deepEqual(
      compareFiles(files({ 'a.md': 'x' }), files({ 'b.md': 'x' })),
      [
        { path: 'a.md', problem: 'only in base' },
        { path: 'b.md', problem: 'only in head' },
      ],
    )
  })
})
