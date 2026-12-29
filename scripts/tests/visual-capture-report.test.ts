import { assert, describe, it } from '@effect/vitest'

import {
  renderReport,
  type ReportManifest,
  type ReportPair,
} from '../visual-capture/report.ts'

const manifest = (overrides: ReportManifest = {}): ReportManifest => ({
  schemaVersion: 3,
  baseSha: 'a'.repeat(40),
  headSha: 'b'.repeat(40),
  revisions: { source: 'given', base: 'x', head: 'y' },
  createdAt: '2026-01-01T00:00:00.000Z',
  threshold: 0,
  gate: { required: true },
  precheck: { status: 'skipped' },
  outputs: { everyFixture: null, modules: [] },
  diffConditions: [],
  selection: {
    automatic: [],
    captured: [],
    viewports: ['mobile', 'tablet', 'desktop'],
    requested: { fixtures: null, viewports: null },
  },
  removedFixtures: [],
  pairs: [],
  errors: [],
  verdict: 'review',
  ...overrides,
})

const pair = (
  fixture: string,
  status: string,
  extra: Partial<ReportPair> = {},
): ReportPair => ({
  fixture,
  viewport: 'mobile',
  condition: 'default',
  status,
  ...extra,
})

const different = (fixture: string) =>
  pair(fixture, 'different', {
    base: `captures/${fixture}/mobile-default-base.png`,
    head: `captures/${fixture}/mobile-default-head.png`,
    diff: `captures/${fixture}/mobile-default-diff.png`,
    differingPixels: 12,
    sizeMismatch: false,
  })

const count = (html: string, text: string) => html.split(text).length - 1

describe('renderReport', () => {
  it('renders a not-required manifest with no pairs', () => {
    const html = renderReport(
      manifest({
        verdict: 'not-required',
        precheck: { status: 'skipped', reason: 'not required' },
      }),
    )
    assert.match(html, /not-required/)
    assert.match(html, /No changed path can lead to a capture/)
    assert.match(html, /not required/)
  })

  it('states the no-render-change verdict', () => {
    const html = renderReport(manifest({ verdict: 'no-render-change' }))
    assert.match(html, /no-render-change/)
    assert.match(html, /compiled styles outputs are identical/)
  })

  it('orders groups: different, then error, then same', () => {
    const html = renderReport(
      manifest({
        pairs: [
          pair('c/same.html', 'same'),
          pair('b/err.html', 'error', { error: 'boom' }),
          different('a/diff.html'),
        ],
      }),
    )
    const at = (id: string) => html.indexOf(`<code>${id}</code></h3>`)
    assert.isBelow(at('a/diff.html'), at('b/err.html'))
    assert.isBelow(at('b/err.html'), at('c/same.html'))
  })

  it('renders three images for different pairs and none for same', () => {
    const html = renderReport(
      manifest({ pairs: [different('a/x.html'), pair('b/y.html', 'same')] }),
    )
    assert.strictEqual(count(html, '<img '), 3)
    for (const side of ['base', 'head', 'diff']) {
      assert.isTrue(
        html.includes(`src="captures/a/x.html/mobile-default-${side}.png"`),
      )
    }
    assert.isFalse(html.includes('captures/b/y.html'))
    assert.match(html, /1 same: mobile \/ default/)
  })

  it('renders only the head image for a new pair', () => {
    const html = renderReport(
      manifest({
        pairs: [pair('n/new.html', 'new', { head: 'captures/n/head.png' })],
      }),
    )
    assert.strictEqual(count(html, '<img '), 1)
    assert.isTrue(html.includes('src="captures/n/head.png"'))
  })

  it('lists both selections, reasons, removed fixtures and errors', () => {
    const html = renderReport(
      manifest({
        selection: {
          automatic: [{ fixture: 'a/auto.html', new: true, reasons: ['why'] }],
          captured: ['z/requested.html'],
          viewports: ['mobile'],
          requested: { fixtures: ['z'], viewports: null },
        },
        removedFixtures: ['gone/old.html'],
        errors: [
          { step: 'head build', detail: 'it broke' },
          { step: 'base build', log: 'logs/base.log' },
        ],
      }),
    )
    for (const text of [
      'a/auto.html',
      'why',
      'z/requested.html',
      'differs from the automatic',
      'gone/old.html',
      'head build',
      'it broke',
      'logs/base.log',
    ]) {
      assert.isTrue(html.includes(text), text)
    }
  })

  it('escapes interpolated strings', () => {
    const bad = '<b>&"x"'
    const html = renderReport(
      manifest({
        selection: {
          automatic: [{ fixture: bad, new: false, reasons: [bad] }],
          captured: [bad],
          viewports: [],
          requested: {},
        },
        errors: [{ step: bad, detail: bad }],
        pairs: [pair(bad, 'error', { error: bad })],
      }),
    )
    assert.isFalse(html.includes(bad))
    assert.isTrue(html.includes('&lt;b&gt;&amp;&quot;x&quot;'))
  })

  it('is self-contained with only relative links', () => {
    const html = renderReport(
      manifest({
        pairs: [
          different('a/x.html'),
          pair('n/new.html', 'new', { head: '/abs/head.png' }),
          pair('m/new.html', 'new', { head: 'https://example.com/h.png' }),
        ],
      }),
    )
    for (const [, value] of html.matchAll(/\b(?:src|href)="([^"]*)"/g)) {
      assert.isFalse(value!.startsWith('/'), value)
      assert.isFalse(/^[a-z][a-z0-9+.-]*:/i.test(value!), value)
    }
    assert.isFalse(/<script/i.test(html))
    assert.isFalse(/<link/i.test(html))
  })
})
