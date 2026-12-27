import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

import {
  affectedTargets,
  CLAIMS_SHARDS,
  CONDITIONS,
  countResults,
  parseArgs,
  planRuns,
  problemsOf,
  renderSummary,
  REPORT_SCOPE,
  RUNS,
  selectTargets,
} from './claims.mjs'
import {
  accessibilityProblems,
  isStaticPublic,
  readPages,
  REGION_WIDTHS,
} from '@pathableai/component-pages'
import { VISUAL_FAMILIES } from './claims-visual.mjs'
import { enrolled } from '@pathableai/component-docs/claims-declaration'
import {
  cases,
  pageMarkdown,
  rowsOf,
  runClaims,
  scratchOf,
} from './claims-probes.mjs'

const PROBES = {
  good: {
    fixtures: {
      default: `<style>.scroller { overflow-x: auto } .scroller table { width: 600px } .box { width: 24px; height: 24px; padding: 0 } input { height: 32px; max-width: 100%; box-sizing: border-box }</style>
<p>Read the <a href="#guidance">guidance</a> before you begin.</p>
<button type="button" class="box">Go</button>
<p><label for="given-name">Given name</label></p>
<input id="given-name" type="text" aria-describedby="given-hint" />
<p id="given-hint">As it appears on your card.</p>
<div class="scroller"><table><caption>Plan</caption><tr><th scope="col">Step</th><th scope="col">Due</th></tr><tr><td>Apply</td><td>Friday</td></tr></table></div>`,
    },
    claims: {
      'name-role-state': cases('default'),
      keyboard: cases('default'),
      'target-size': cases('default'),
      'text-resize': cases('default'),
      'text-spacing': cases('default'),
    },
  },
  'order-good': {
    fixtures: {
      default:
        '<button type="button" id="first">One</button> <button type="button" id="second">Two</button>',
    },
    claims: {
      keyboard: {
        cases: ['default'],
        'focus-order': { default: ['#first', '#second'] },
      },
    },
  },
  p716: {
    fixtures: {
      default:
        '<style>.wide { width: calc(100% - 20px); margin-left: 1rem; background: #ddd }</style><div class="wide">Content</div>',
    },
    claims: { 'text-resize': cases('default') },
  },
  p716margin: {
    fixtures: {
      default:
        '<div class="edge" style="display: inline-block; width: 100%; margin-right: 0.5rem">Content</div>',
    },
    claims: { 'text-resize': cases('default') },
  },
  p814: {
    fixtures: {
      default:
        '<h2 style="font-size: 1.5rem; margin: 0">Internationalization</h2>',
    },
    claims: { 'text-resize': cases('default') },
  },
  table: {
    fixtures: {
      bare: '<table style="width: 600px"><tr><td>Wide table cell</td></tr></table>',
      contained:
        '<div style="overflow-x: auto"><table style="width: 600px"><tr><td>Wide table cell</td></tr></table></div>',
    },
    claims: { reflow: cases('bare', 'contained') },
  },
  'skip-link': {
    fixtures: {
      hidden: `<style>@media (max-width: 400px) { .skip { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0) } }</style>
<a class="skip" href="#main">Skip to content</a>`,
      revealed: `<style>@media (max-width: 400px) { .skip { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0) } .skip:focus { position: static; width: auto; height: auto; clip: auto } }</style>
<a class="skip" href="#main">Skip to content</a>`,
    },
    claims: { keyboard: cases('hidden', 'revealed') },
  },
  names: {
    fixtures: {
      unnamed: '<button type="button"></button>',
      'broken-reference':
        '<label for="field">Field</label><input id="field" type="text" aria-describedby="missing-hint" />',
      named:
        '<button type="button">Save</button> <label for="other">Other</label><input id="other" type="text" />',
    },
    claims: {
      'name-role-state': cases('unnamed', 'broken-reference', 'named'),
    },
  },
  keys: {
    fixtures: {
      'no-tabindex': '<div role="button">Press</div>',
      'positive-tabindex':
        '<button type="button">A</button> <button type="button" tabindex="2">B</button> <button type="button">C</button>',
      declared:
        '<button type="button" id="second">Two</button> <button type="button" id="first">One</button>',
    },
    claims: {
      keyboard: {
        cases: ['no-tabindex', 'positive-tabindex', 'declared'],
        'focus-order': { declared: ['#first', '#second'] },
      },
    },
  },
  targets: {
    fixtures: {
      adjacent: `<style>.small { width: 16px; height: 16px; padding: 0 }</style><button type="button" class="small" aria-label="One"></button><button type="button" class="small" aria-label="Two"></button>`,
      isolated: `<style>.small { width: 16px; height: 16px; padding: 0 }</style><button type="button" class="small" aria-label="One"></button>`,
      inline:
        '<p>Read the <a href="#guidance">guidance</a> before you begin.</p>',
      square: `<style>.box { width: 24px; height: 24px; padding: 0 }</style><button type="button" class="box" aria-label="One"></button>`,
    },
    claims: {
      'target-size': cases('adjacent', 'isolated', 'inline', 'square'),
    },
  },
  spacing: {
    fixtures: {
      clipped:
        '<div style="width: 7em; height: 1.6em; overflow: hidden">Eligibility result</div>',
    },
    claims: { 'text-spacing': cases('clipped') },
  },
  overlap: {
    fixtures: {
      default:
        '<div style="position: relative; height: 4em"><span style="position: absolute; left: 0; top: 0">Alpha beta</span><span style="position: absolute; left: 0; top: 0.4em">Gamma delta</span></div>',
    },
    claims: {
      'text-resize': cases('default'),
      'text-spacing': cases('default'),
    },
  },
  pinned: {
    fixtures: {
      default: '<style>html { font-size: 16px !important }</style><p>Text</p>',
    },
    claims: { 'text-resize': cases('default') },
  },
  'inline-spacing': {
    fixtures: {
      default: '<p style="letter-spacing: 0 !important">Text</p>',
    },
    claims: { 'text-spacing': cases('default') },
  },
  states: {
    fixtures: {
      default:
        '<button type="button" id="good">Save</button> <button type="button" id="bad"></button>',
    },
    states: [
      { id: 'good-button', fixture: 'default', selector: '#good' },
      { id: 'bad-button', fixture: 'default', selector: '#bad' },
    ],
    claims: {
      'name-role-state': cases('good-button', 'bad-button', 'default'),
    },
  },
  'scroll-x': {
    fixtures: {
      default:
        '<div style="width: 200px; overflow-x: auto; overflow-y: hidden"><p style="white-space: nowrap; margin: 0">A row of text far wider than its scrolling container</p></div>',
    },
    claims: {
      'text-resize': cases('default'),
      'text-spacing': cases('default'),
    },
  },
  wrapped: {
    fixtures: {
      default:
        '<p style="width: 220px; margin: 0">Some words before <a href="#next">a link that wraps</a> and then more words.</p>',
    },
    claims: { keyboard: cases('default') },
  },
  'off-page': {
    fixtures: {
      default: `<style>.gone { position: absolute; left: -999em } .gone a { display: inline-block; width: 10px; height: 10px; overflow: hidden }</style>
<ol><li class="gone"><a href="#one">One item</a></li><li class="gone"><a href="#two">Two item</a></li></ol>`,
    },
    claims: {
      'target-size': cases('default'),
      'text-resize': cases('default'),
      'text-spacing': cases('default'),
    },
  },
  'line-box': {
    fixtures: {
      default: `<style>.tight { line-height: 1; margin: 0; display: block }</style>
<p class="tight">First paragraph of text</p><p class="tight">Second paragraph of text</p><a class="tight" href="#one">First link</a><a class="tight" href="#two">Second link</a>`,
    },
    claims: { 'text-resize': cases('default') },
  },
  'pinned-line-height': {
    fixtures: {
      default:
        '<p style="font-size: 1rem; line-height: 16px; margin: 0">First paragraph</p><p style="font-size: 1rem; line-height: 16px; margin: 0">Second paragraph</p>',
    },
    claims: { 'text-resize': cases('default') },
  },
  contents: {
    fixtures: {
      default: `<div style="display: contents"><p style="width: 20px; height: 20px; overflow: hidden; margin: 0">Clipped text here</p><button type="button" style="width: 10px; height: 10px; padding: 0">A</button><button type="button" style="width: 10px; height: 10px; padding: 0">B</button></div>`,
    },
    claims: {
      'target-size': cases('default'),
      'text-resize': cases('default'),
    },
  },
  'contents-overlap': {
    fixtures: {
      default:
        '<div style="display: contents"><p style="font-size: 1rem; line-height: 16px; margin: 0">First paragraph</p><p style="font-size: 1rem; line-height: 16px; margin: 0">Second paragraph</p></div>',
    },
    claims: { 'text-resize': cases('default') },
  },
  'contents-text': {
    fixtures: {
      default:
        '<div style="font-size: 1rem; line-height: 16px; margin: 0"><span style="display: contents">First paragraph</span><br><span style="display: contents">Second paragraph</span></div>',
    },
    claims: { 'text-resize': cases('default') },
  },
  'contents-hidden': {
    fixtures: {
      default:
        '<div style="font-size: 1rem; line-height: 16px; margin: 0"><span style="display: contents; visibility: hidden">First paragraph</span><br><span>Second paragraph</span></div>',
    },
    claims: { 'text-resize': cases('default') },
  },
  'contents-visible': {
    fixtures: {
      default:
        '<div style="visibility: hidden; font-size: 1rem; line-height: 16px; margin: 0"><span style="display: contents; visibility: visible">First paragraph</span><br><span style="display: contents; visibility: visible">Second paragraph</span></div>',
    },
    claims: { 'text-resize': cases('default') },
  },
  'contents-effect': {
    fixtures: {
      default:
        '<div><span style="display: contents; font-size: 16px; letter-spacing: 0 !important">Fixed size text</span></div>',
    },
    claims: {
      'text-resize': cases('default'),
      'text-spacing': cases('default'),
    },
  },
  unpainted: {
    fixtures: {
      details:
        '<div><details><summary>Open me now please</summary>Hidden body text here</details><p style="margin: 0">Visible paragraph text</p></div>',
      'details-contents':
        '<div><details><summary>Open me now please</summary><span style="display: contents">Hidden body text here</span></details><p style="margin: 0">Visible paragraph text</p></div>',
      until:
        '<div><div hidden="until-found">Hidden text here and more</div><p style="margin: 0">Visible paragraph text</p></div>',
      'until-contents':
        '<div><div hidden="until-found"><span style="display: contents">Hidden text here and more</span></div><p style="margin: 0">Visible paragraph text</p></div>',
      plain:
        '<div><div style="height: 0">Hidden text here and more</div><p style="margin: 0">Visible paragraph text</p></div>',
      'plain-contents':
        '<div><div style="height: 0"><span style="display: contents">Hidden text here and more</span></div><p style="margin: 0">Visible paragraph text</p></div>',
    },
    claims: {
      'text-resize': cases(
        'details',
        'details-contents',
        'until',
        'until-contents',
        'plain',
        'plain-contents',
      ),
      'text-spacing': cases(
        'details',
        'details-contents',
        'until',
        'until-contents',
        'plain',
        'plain-contents',
      ),
    },
  },
  'paragraph-spacing': {
    fixtures: {
      default: '<p style="margin-bottom: 0 !important">First</p><p>Second</p>',
    },
    claims: { 'text-spacing': cases('default') },
  },
  'pixel-font': {
    fixtures: { default: '<p style="font-size: 16px">Text</p>' },
    claims: { 'text-resize': cases('default') },
  },
}

let probeRun
/** The one run of every probe component, shared by the probe tests. */
function probes() {
  probeRun ??= runClaims(scratchOf(PROBES))
  return probeRun
}

const rows = rowsOf

/** Asserts exactly one row matches, with its result and a detail fragment. */
function expectRow(match, result, fragment) {
  const found = rows(probes(), match)
  assert.equal(found.length, 1, `rows for ${JSON.stringify(match)}`)
  assert.equal(found[0].result, result, found[0].detail)
  if (fragment) assert.match(found[0].detail, fragment)
}

test('the probe run exits 1 and reports every result kind', () => {
  const run = probes()
  assert.equal(run.status, 1, run.stderr)
  assert.equal(run.report.declarationErrors.length, 0)
  const kinds = new Set(run.report.results.map((row) => row.result))
  for (const kind of ['pass', 'violation', 'indeterminate', 'not-applicable']) {
    assert.ok(kinds.has(kind), `no ${kind} result`)
  }
})

test('the JSON report holds tools, conditions and complete result rows', () => {
  const { report } = probes()
  assert.deepEqual(Object.keys(report)[0], 'scope')
  assert.deepEqual(report.scope, REPORT_SCOPE)
  assert.deepEqual(report.scope.engines, ['chromium'])
  assert.match(report.scope.statement, /Chromium only/u)
  assert.match(report.scope.statement, /Firefox, Safari/u)
  for (const tool of ['node', 'playwright', 'chromium', 'axe']) {
    assert.match(report.tools[tool], /\d+\.\d+/u, tool)
  }
  assert.deepEqual(
    report.conditions.map(({ id }) => id),
    CONDITIONS.map(({ id }) => id),
  )
  for (const id of [
    'forced-colours-light-width-1280',
    'forced-colours-light-width-375',
    'forced-colours-dark-width-1280',
    'forced-colours-dark-width-375',
    'reduced-motion-width-1280',
    'reduced-motion-width-375',
  ]) {
    assert.ok(
      report.conditions.some((condition) => condition.id === id),
      id,
    )
  }
  assert.equal(report.base, null)
  assert.deepEqual(report.palettes, {})
  for (const row of report.results) {
    assert.deepEqual(
      Object.keys(row),
      [
        'component',
        'fixture',
        'state',
        'condition',
        'family',
        'checker',
        'result',
        'detail',
      ],
      JSON.stringify(row),
    )
  }
})

test('a known-good page passes every structural checker', () => {
  const good = rows(probes(), { component: 'good' }).filter(
    (row) => row.result !== 'not-applicable',
  )
  for (const row of good) assert.equal(row.result, 'pass', JSON.stringify(row))
  const structural = Object.entries(RUNS).filter(
    ([family]) => !VISUAL_FAMILIES.includes(family),
  )
  assert.deepEqual(
    [...new Set(good.map((row) => row.checker))].sort(),
    [
      ...new Set(
        structural.flatMap(([, runs]) => runs.flatMap((run) => run.checks)),
      ),
    ].sort(),
  )
  assert.deepEqual(
    [...new Set(good.map((row) => row.condition))].sort(),
    [
      ...new Set(
        structural.flatMap(([, runs]) => runs.map((run) => run.condition)),
      ),
    ].sort(),
  )
})

test('#716: a margin in rem scrolls the page only with 200% text at 375 px', () => {
  expectRow(
    {
      component: 'p716',
      checker: 'text-resize/page-scroll',
      condition: 'text-200-width-375',
    },
    'violation',
    /scrolls sideways.*div\.wide/u,
  )
})

test('#716: a full-width element whose rem right margin scrolls the page is named', () => {
  expectRow(
    {
      component: 'p716margin',
      checker: 'text-resize/page-scroll',
      condition: 'text-200-width-375',
    },
    'violation',
    /scrolls sideways.*div\.edge/u,
  )
  expectRow(
    {
      component: 'p716margin',
      checker: 'text-resize/page-scroll',
      condition: 'text-200-width-375',
    },
    'violation',
    /reaches 383 px/u,
  )
})

test('#814: an unbreakable heading word scrolls the page with 200% text at 375 px', () => {
  expectRow(
    {
      component: 'p814',
      checker: 'text-resize/page-scroll',
      condition: 'text-200-width-375',
    },
    'violation',
    /scrolls sideways.*h2/u,
  )
})

test('#816: a table outside a scrolling container scrolls the page at 320 px', () => {
  expectRow(
    { component: 'table', fixture: 'bare', checker: 'reflow/page-scroll' },
    'violation',
    /scrolls sideways.*table/u,
  )
  expectRow(
    { component: 'table', fixture: 'contained', checker: 'reflow/page-scroll' },
    'pass',
  )
})

test('#642: a link hidden at 375 px stays hidden while focused; revealed on focus passes', () => {
  expectRow(
    {
      component: 'skip-link',
      fixture: 'hidden',
      condition: 'width-375',
      checker: 'keyboard/visible-when-focused',
    },
    'violation',
    /no visible box.*while it has focus/u,
  )
  expectRow(
    {
      component: 'skip-link',
      fixture: 'hidden',
      condition: 'width-1280',
      checker: 'keyboard/visible-when-focused',
    },
    'pass',
  )
  for (const condition of ['width-1280', 'width-375']) {
    expectRow(
      {
        component: 'skip-link',
        fixture: 'revealed',
        condition,
        checker: 'keyboard/visible-when-focused',
      },
      'pass',
    )
  }
})

test('name-role-state: an unnamed button and a broken reference fail; named controls pass', () => {
  expectRow(
    {
      component: 'names',
      fixture: 'unnamed',
      condition: 'width-1280',
      checker: 'name-role-state/axe',
    },
    'violation',
    /axe button-name/u,
  )
  expectRow(
    {
      component: 'names',
      fixture: 'broken-reference',
      condition: 'width-375',
      checker: 'name-role-state/references',
    },
    'violation',
    /aria-describedby="missing-hint" names no element/u,
  )
  for (const checker of ['name-role-state/axe', 'name-role-state/references']) {
    expectRow(
      { component: 'names', fixture: 'named', condition: 'width-375', checker },
      'pass',
    )
  }
})

test('keyboard: an unreachable role=button, a positive tabindex and a wrong declared order fail', () => {
  expectRow(
    {
      component: 'keys',
      fixture: 'no-tabindex',
      condition: 'width-1280',
      checker: 'keyboard/reach',
    },
    'violation',
    /div is not reached by the Tab key/u,
  )
  expectRow(
    {
      component: 'keys',
      fixture: 'positive-tabindex',
      condition: 'width-375',
      checker: 'keyboard/order',
    },
    'violation',
    /comes before it in the document/u,
  )
  expectRow(
    {
      component: 'keys',
      fixture: 'declared',
      condition: 'width-1280',
      checker: 'keyboard/order',
    },
    'violation',
    /does not match the declared "#first"/u,
  )
  expectRow(
    {
      component: 'order-good',
      fixture: 'default',
      condition: 'width-1280',
      checker: 'keyboard/order',
    },
    'pass',
  )
})

test('target-size: adjacent 16 px buttons fail; isolated, inline and 24 px targets pass', () => {
  for (const condition of ['width-1280', 'width-375']) {
    const match = {
      component: 'targets',
      condition,
      checker: 'target-size/minimum',
    }
    expectRow({ ...match, fixture: 'adjacent' }, 'violation', /16 × 16 px/u)
    for (const fixture of ['isolated', 'inline', 'square']) {
      expectRow({ ...match, fixture }, 'pass')
    }
  }
})

test('text-spacing: a fixed-height box clips its text under the overrides', () => {
  for (const condition of [
    'text-spacing-width-1280',
    'text-spacing-width-375',
  ]) {
    expectRow(
      {
        component: 'spacing',
        condition,
        checker: 'text-spacing/clipped',
      },
      'violation',
      /clips its text/u,
    )
  }
})

test('overlapping text fails the overlap checks of text resize and text spacing', () => {
  expectRow(
    {
      component: 'overlap',
      condition: 'text-200-width-1280',
      checker: 'text-resize/overlap',
    },
    'violation',
    /overlaps text of/u,
  )
  expectRow(
    {
      component: 'overlap',
      condition: 'text-spacing-width-375',
      checker: 'text-spacing/overlap',
    },
    'violation',
    /overlaps text of/u,
  )
})

test('text laid out but not painted is not counted by the overlap checks', () => {
  const checks = [
    ['text-200-width-1280', 'text-resize/overlap'],
    ['text-spacing-width-1280', 'text-spacing/overlap'],
  ]
  for (const [condition, checker] of checks) {
    for (const fixture of [
      'details',
      'details-contents',
      'until',
      'until-contents',
    ]) {
      expectRow({ component: 'unpainted', fixture, condition, checker }, 'pass')
    }
    for (const fixture of ['plain', 'plain-contents']) {
      expectRow(
        { component: 'unpainted', fixture, condition, checker },
        'violation',
        /overlaps text of/u,
      )
    }
  }
})

test('a condition that did not take effect is indeterminate, never a pass', () => {
  for (const condition of ['text-200-width-1280', 'text-200-width-375']) {
    for (const checker of ['text-resize/clipped', 'text-resize/overlap']) {
      expectRow(
        { component: 'pinned', condition, checker },
        'indeterminate',
        /fixture pins it/u,
      )
    }
  }
  expectRow(
    {
      component: 'inline-spacing',
      condition: 'text-spacing-width-1280',
      checker: 'text-spacing/clipped',
    },
    'indeterminate',
    /text spacing overrides did not take effect.*letter-spacing/u,
  )
})

test('a container that scrolls sideways and hides only vertical overflow does not clip', () => {
  for (const [condition, checker] of [
    ['text-200-width-1280', 'text-resize/clipped'],
    ['text-200-width-375', 'text-resize/clipped'],
    ['text-spacing-width-1280', 'text-spacing/clipped'],
    ['text-spacing-width-375', 'text-spacing/clipped'],
  ]) {
    expectRow({ component: 'scroll-x', condition, checker }, 'pass')
  }
})

test('an inline link that wraps over two lines is visible while focused', () => {
  expectRow(
    {
      component: 'wrapped',
      condition: 'width-375',
      checker: 'keyboard/visible-when-focused',
    },
    'pass',
  )
})

test('content moved off the page is skipped by the text and target checks', () => {
  for (const row of rows(probes(), { component: 'off-page' })) {
    if (row.family === 'reflow' || row.result === 'not-applicable') continue
    assert.equal(row.result, 'pass', JSON.stringify(row))
  }
})

test('stacked blocks with a tight line height do not overlap at 200% text', () => {
  for (const condition of ['text-200-width-1280', 'text-200-width-375']) {
    expectRow(
      { component: 'line-box', condition, checker: 'text-resize/overlap' },
      'pass',
    )
  }
})

test('a line height pinned in px overlaps the next line at 200% text', () => {
  expectRow(
    {
      component: 'pinned-line-height',
      condition: 'text-200-width-375',
      checker: 'text-resize/overlap',
    },
    'violation',
    /overlaps text of/u,
  )
})

test('a display: contents wrapper does not hide its content from the checks', () => {
  expectRow(
    {
      component: 'contents',
      condition: 'width-375',
      checker: 'target-size/minimum',
    },
    'violation',
    /under 24 × 24 px/u,
  )
  expectRow(
    {
      component: 'contents',
      condition: 'text-200-width-375',
      checker: 'text-resize/clipped',
    },
    'violation',
    /clips its text/u,
  )
})

test('a display: contents wrapper does not hide overlapping text from the overlap check', () => {
  for (const component of ['contents-overlap', 'contents-text']) {
    expectRow(
      {
        component,
        condition: 'text-200-width-375',
        checker: 'text-resize/overlap',
      },
      'violation',
      /overlaps text of/u,
    )
  }
})

test('hidden text inside a display: contents element is not checked for overlap', () => {
  expectRow(
    {
      component: 'contents-hidden',
      condition: 'text-200-width-375',
      checker: 'text-resize/overlap',
    },
    'pass',
  )
})

test('visible text inside a display: contents element in a hidden box is checked for overlap', () => {
  expectRow(
    {
      component: 'contents-visible',
      condition: 'text-200-width-375',
      checker: 'text-resize/overlap',
    },
    'violation',
    /overlaps text of/u,
  )
})

test('text directly in a display: contents element is checked for the conditions taking effect', () => {
  for (const condition of ['text-200-width-1280', 'text-200-width-375']) {
    expectRow(
      {
        component: 'contents-effect',
        condition,
        checker: 'text-resize/clipped',
      },
      'indeterminate',
      /200% text did not take effect.*span has font size 16px, 16px/u,
    )
  }
  for (const condition of [
    'text-spacing-width-1280',
    'text-spacing-width-375',
  ]) {
    expectRow(
      {
        component: 'contents-effect',
        condition,
        checker: 'text-spacing/overlap',
      },
      'indeterminate',
      /did not take effect.*span has letter-spacing/u,
    )
  }
})

test('paragraph spacing and font doubling that did not take effect are indeterminate', () => {
  expectRow(
    {
      component: 'paragraph-spacing',
      condition: 'text-spacing-width-1280',
      checker: 'text-spacing/overlap',
    },
    'indeterminate',
    /did not take effect.*p.*margin-bottom 0px/u,
  )
  for (const condition of ['text-200-width-1280', 'text-200-width-375']) {
    expectRow(
      { component: 'pixel-font', condition, checker: 'text-resize/clipped' },
      'indeterminate',
      /200% text did not take effect.*p has font size 16px, 16px/u,
    )
  }
})

test('a state scopes the check to its element', () => {
  expectRow(
    {
      component: 'states',
      state: 'good-button',
      condition: 'width-1280',
      checker: 'name-role-state/axe',
    },
    'pass',
  )
  expectRow(
    {
      component: 'states',
      state: 'bad-button',
      condition: 'width-1280',
      checker: 'name-role-state/axe',
    },
    'violation',
    /axe button-name.*#bad/u,
  )
  expectRow(
    {
      component: 'states',
      state: '-',
      condition: 'width-1280',
      checker: 'name-role-state/axe',
    },
    'violation',
    /axe button-name/u,
  )
})

test('a static page without a declaration fails the run with a declaration error', () => {
  const scratch = scratchOf({ plain: { fixtures: { default: '<p>Text</p>' } } })
  const run = runClaims(scratch)
  assert.equal(run.status, 1)
  assert.equal(run.report.declarationErrors.length, 1)
  assert.match(
    run.report.declarationErrors[0],
    /^plain\.md: a static page must declare its accessibility claims/u,
  )
  assert.match(run.stderr, /a static page must declare its accessibility/u)
  assert.deepEqual(run.report.results, [])
  const only = runClaims(scratch, ['--declarations-only'])
  assert.equal(only.status, 1)
  assert.equal(only.report.declarationErrors.length, 1)
  assert.match(only.stderr, /a static page must declare its accessibility/u)
  assert.deepEqual(only.report.results, [])
})

test('the plan still gives a page without a declaration a not-enrolled row', () => {
  const scratch = scratchOf({ plain: { fixtures: { default: '<p>Text</p>' } } })
  const root = join(scratch, 'fx')
  const pages = readPages(join(scratch, 'components', 'pages'))
  const { rows, work } = planRuns(selectTargets(pages, [], root), root)
  assert.equal(work.length, 0)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].component, 'plain')
  assert.equal(rows[0].result, 'not-enrolled')
  assert.equal(rows[0].family, '-')
})

test('a not-applicable family is reported with its reason', () => {
  const [row] = rows(probes(), {
    component: 'good',
    family: 'text-contrast',
  })
  assert.equal(row.result, 'not-applicable')
  assert.equal(row.detail, 'The probe does not claim it.')
})

test('a run covers one fixture, one component or every page', () => {
  const scratch = scratchOf({
    alpha: {
      fixtures: { one: '<p>One</p>', two: '<p>Two</p>' },
      claims: {},
    },
    beta: { fixtures: { default: '<p>Text</p>' }, claims: {} },
  })
  const pairs = (run, result) =>
    run.report.results
      .filter((row) => row.result === result)
      .map((row) => `${row.component}/${row.fixture}`)
  const all = runClaims(scratch)
  assert.equal(all.status, 0, all.stderr)
  assert.deepEqual([...new Set(pairs(all, 'pass'))].sort(), [
    'alpha/one',
    'alpha/two',
    'beta/default',
  ])
  assert.deepEqual(pairs(all, 'not-enrolled'), [])

  const component = runClaims(scratch, ['alpha'])
  assert.equal(component.status, 0, component.stderr)
  assert.deepEqual(pairs(component, 'not-enrolled'), [])
  assert.deepEqual([...new Set(pairs(component, 'pass'))].sort(), [
    'alpha/one',
    'alpha/two',
  ])

  const one = runClaims(scratch, ['alpha/one'])
  assert.equal(one.status, 0, one.stderr)
  assert.deepEqual([...new Set(pairs(one, 'pass'))], ['alpha/one'])
  assert.equal(rows(one, { result: 'not-applicable' }).length, 0)

  const idle = runClaims(scratch, ['beta'])
  assert.equal(idle.status, 0, idle.stderr)
  assert.deepEqual([...new Set(pairs(idle, 'pass'))], ['beta/default'])
})

test('an interactive page declares claims that are evaluated on its HTML fixtures', () => {
  const scratch = scratchOf({
    'panel-ok': {
      kind: 'interactive',
      fixtures: {
        default:
          '<button type="button" aria-expanded="false" aria-controls="p">Details</button><div id="p" hidden>More</div>',
      },
      claims: { 'name-role-state': cases('default') },
    },
    'panel-bad': {
      kind: 'interactive',
      fixtures: {
        default:
          '<button type="button" aria-expanded="false" aria-controls="p"></button><div id="p" hidden>More</div>',
      },
      claims: { 'name-role-state': cases('default') },
    },
  })
  const run = runClaims(scratch)
  assert.equal(run.status, 1, run.stderr)
  assert.equal(run.report.declarationErrors.length, 0)
  const passed = rowsOf(run, {
    component: 'panel-ok',
    family: 'name-role-state',
  })
  assert.ok(passed.length > 0)
  for (const row of passed) assert.equal(row.result, 'pass', row.detail)
  const failed = rowsOf(run, {
    component: 'panel-bad',
    family: 'name-role-state',
    checker: 'name-role-state/axe',
  })
  assert.ok(failed.length > 0)
  for (const row of failed) assert.equal(row.result, 'violation', row.detail)

  // The page is a target by its slug, as a static page is.
  const only = runClaims(scratch, ['panel-ok'])
  assert.equal(only.status, 0, only.stderr)
})

test('an interactive page declaration is validated like a static one', () => {
  const scratch = scratchOf({
    panel: {
      kind: 'interactive',
      fixtures: { default: '<p>Text</p>' },
      claims: {},
    },
  })
  writeFileSync(
    join(scratch, 'components', 'pages', 'panel.md'),
    pageMarkdown(
      'panel',
      { families: { nonsense: { cases: ['default'] } } },
      'interactive',
    ),
  )
  const run = runClaims(scratch)
  assert.equal(run.status, 1)
  assert.ok(
    run.report.declarationErrors.some((error) =>
      /panel\.md: accessibility: unknown family "nonsense"/u.test(error),
    ),
    JSON.stringify(run.report.declarationErrors),
  )
  assert.deepEqual(run.report.results, [])
})

test('an unknown component or fixture target is an error', () => {
  const scratch = scratchOf({
    alpha: { fixtures: { one: '<p>One</p>' }, claims: {} },
  })
  for (const target of ['missing', 'alpha/missing']) {
    const run = runClaims(scratch, [target])
    assert.equal(run.status, 1)
    assert.match(run.stderr, /unknown target/u)
  }
})

test('a declaration error fails the run before anything is checked', () => {
  const scratch = scratchOf({
    alpha: { fixtures: { one: '<p>One</p>' }, claims: {} },
  })
  writeFileSync(
    join(scratch, 'components', 'pages', 'alpha.md'),
    pageMarkdown('alpha', { families: {} }),
  )
  const run = runClaims(scratch)
  assert.equal(run.status, 1)
  assert.match(run.stderr, /neither claimed nor marked not applicable/u)
  assert.deepEqual(run.report.results, [])
})

/** Runs git in a scratch folder with a fixed identity. */
function git(cwd, ...args) {
  const result = spawnSync(
    'git',
    [
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.com',
      '-c',
      'commit.gpgsign=false',
      ...args,
    ],
    { cwd, encoding: 'utf8' },
  )
  assert.equal(result.status, 0, result.stderr)
}

test('--base fails when a declaration the base had is gone, and passes when kept', () => {
  const scratch = scratchOf({
    alpha: { fixtures: { one: '<p>One</p>' }, claims: {} },
  })
  git(scratch, 'init', '-q')
  git(scratch, 'add', 'components')
  git(scratch, 'commit', '-q', '-m', 'base')

  const kept = runClaims(scratch, ['--base', 'HEAD'])
  assert.equal(kept.status, 0, kept.stderr)
  assert.match(kept.stdout, /compared with HEAD/u)
  assert.equal(kept.report.base, 'HEAD')

  writeFileSync(
    join(scratch, 'components', 'pages', 'alpha.md'),
    pageMarkdown('alpha', null),
  )
  const removed = runClaims(scratch, ['--base', 'HEAD'])
  assert.equal(removed.status, 1)
  assert.match(removed.stderr, /declaration was removed/u)
  assert.equal(removed.report.removed.length, 1)

  const without = runClaims(scratch)
  assert.equal(without.status, 1)
  assert.match(without.stderr, /alpha\.md: a static page must declare/u)
  assert.deepEqual(without.report.removed, [])
  assert.match(
    without.stdout,
    /no --base: removed declarations were not compared/u,
  )
})

// The real pages' own claims, and the browser run over them, are
// check:claims's job, so this asserts only that every static page declares its
// claims: no missing-declaration error and no not-enrolled row in the plan. It
// starts no browser.
test('every static page in the real repository declares its claims', () => {
  const repoFixtures = undefined
  const pages = readPages()
  const statics = pages.filter((page) => isStaticPublic(page, 'styles'))
  assert.ok(statics.length > 0)
  for (const page of statics) {
    assert.equal(enrolled(page), true, page.slug)
  }
  assert.deepEqual(
    pages.flatMap((page) => accessibilityProblems(page, { depth: 'presence' })),
    [],
  )
  const { rows } = planRuns(
    selectTargets(pages, [], repoFixtures),
    repoFixtures,
  )
  assert.deepEqual(
    rows.filter((row) => row.result === 'not-enrolled'),
    [],
  )
})

test('arguments name an optional base ref and the targets', () => {
  assert.deepEqual(
    parseArgs(['--base', 'origin/main', 'button', 'alert/default']),
    {
      base: 'origin/main',
      targets: ['button', 'alert/default'],
    },
  )
  assert.deepEqual(parseArgs([]), { base: undefined, targets: [] })
  assert.throws(() => parseArgs(['--base']), /needs a git ref/u)
  assert.throws(() => parseArgs(['--fast']), /unknown option/u)
})

test('arguments name one shard or the declarations-only run', () => {
  assert.deepEqual(parseArgs(['--shard', 'text', '--base', 'main', 'button']), {
    base: 'main',
    targets: ['button'],
    shard: 'text',
  })
  assert.deepEqual(parseArgs(['--declarations-only']), {
    base: undefined,
    targets: [],
    declarationsOnly: true,
  })
  assert.throws(() => parseArgs(['--shard']), /needs a shard id/u)
  assert.throws(() => parseArgs(['--shard', 'nope']), /unknown shard "nope"/u)
  assert.throws(
    () => parseArgs(['--shard', 'text', '--declarations-only']),
    /cannot be used together/u,
  )
})

test('the shards put every condition in exactly one shard', () => {
  const ids = CLAIMS_SHARDS.flatMap(({ conditions }) => conditions)
  assert.deepEqual(ids.toSorted(), CONDITIONS.map(({ id }) => id).toSorted())
  assert.equal(new Set(ids).size, ids.length)
  assert.equal(
    new Set(CLAIMS_SHARDS.map(({ id }) => id)).size,
    CLAIMS_SHARDS.length,
  )
})

test('the summary counts results and lists only failures', () => {
  const results = [
    {
      component: 'a',
      fixture: 'f',
      state: '-',
      condition: 'width-320',
      family: 'reflow',
      checker: 'reflow/page-scroll',
      result: 'violation',
      detail: 'a <b> | c',
    },
    {
      component: 'a',
      fixture: 'f',
      state: '-',
      condition: 'width-320',
      family: 'reflow',
      checker: 'reflow/page-scroll',
      result: 'pass',
      detail: '1 checked',
    },
  ]
  assert.equal(problemsOf(results).length, 1)
  assert.deepEqual(countResults(results), { violation: 1, pass: 1 })
  const summary = renderSummary({ results, declarationErrors: [], removed: [] })
  assert.match(summary, /1 violation\(s\)/u)
  assert.match(summary, /a &lt;b&gt; \\\| c/u)
  assert.doesNotMatch(summary, /1 checked/u)
})

test('the scripts are registered in the harness package', () => {
  const { scripts } = JSON.parse(
    readFileSync(join(import.meta.dirname, 'package.json'), 'utf8'),
  )
  assert.equal(scripts['check:claims'], 'node claims.mjs')
  assert.equal(scripts['merge:claims'], 'node claims-merge.mjs')
  assert.equal(scripts['check:claims:sharded'], 'node claims-sharded.mjs')
  // The two globs split the harness tests exactly: every claims test runs in
  // test:claims, so only in the claims job, and every other one in test.
  assert.equal(scripts['test:claims'], 'node --test "claims*.test.mjs"')
  assert.equal(scripts.test, 'node --test "!(claims)*.test.mjs"')
})

/** A page with scoped regions, and a fixtures folder holding its fixture. */
function scopedPlan() {
  const root = scratchOf({ widget: { fixtures: { default: '<div></div>' } } })
  const fx = join(root, 'fx')
  const region = (id, widths) => ({
    id,
    fixture: 'default',
    selector: `#${id}`,
    ...(widths ? { widths } : {}),
  })
  const family = { cases: ['default'] }
  const page = {
    slug: 'widget',
    data: {
      kind: 'component',
      implementations: {
        styles: { behaviour: 'static', visibility: 'public' },
      },
      accessibility: {
        regions: [
          region('wide', [1280]),
          region('narrow', [375]),
          region('any'),
          region('both', [1280, 375]),
        ],
        families: Object.fromEntries(
          [
            'name-role-state',
            'keyboard',
            'target-size',
            'reflow',
            'text-resize',
            'text-spacing',
            'text-contrast',
            'focus-visible',
            'reduced-motion',
          ].map((id) => [id, { 'not-applicable': 'Not probed.' }]),
        ),
      },
    },
  }
  page.data.accessibility.families['non-text-contrast'] = {
    ...family,
    regions: ['wide', 'narrow', 'any'],
  }
  page.data.accessibility.families['forced-colours'] = {
    ...family,
    regions: ['wide', 'narrow', 'any'],
    distinct: [
      ['wide', 'any'],
      ['wide', 'narrow'],
      ['both', 'any'],
    ],
  }
  page.data.accessibility.families['colour-alone'] = {
    ...family,
    cues: { default: 'A label.' },
    distinct: [['wide', 'any']],
  }
  const { work } = planRuns([{ page, fixtures: null }], fx)
  return work
}

const widthOf = (item) =>
  CONDITIONS.find(({ id }) => id === item.condition).width

test('a region with widths is planned only for runs at those widths', () => {
  const work = scopedPlan()
  for (const family of ['non-text-contrast', 'forced-colours']) {
    const runs = work.filter(
      (item) => item.family === family && item.regions !== undefined,
    )
    assert.ok(runs.length >= 2, family)
    for (const item of runs) {
      const ids = item.regions.map((region) => region.id)
      assert.equal(ids.includes('wide'), widthOf(item) === 1280, item.condition)
      assert.equal(
        ids.includes('narrow'),
        widthOf(item) === 375,
        item.condition,
      )
      assert.ok(ids.includes('any'), item.condition)
    }
  }
  const forced = work.filter(
    (item) => item.family === 'forced-colours' && item.regions,
  )
  assert.ok(forced.some((item) => item.condition.endsWith('width-375')))
})

test('a distinct group runs only at widths all its regions share', () => {
  const work = scopedPlan()
  const conditionsOf = (family, first, second) =>
    work
      .filter(
        (item) =>
          item.group &&
          item.family === family &&
          item.kase.name === `${first}+${second}`,
      )
      .map(widthOf)
  assert.deepEqual(conditionsOf('forced-colours', 'wide', 'any'), [1280, 1280])
  assert.deepEqual(conditionsOf('colour-alone', 'wide', 'any'), [1280])
  assert.deepEqual(conditionsOf('forced-colours', 'wide', 'narrow'), [])
  const unscoped = new Set(conditionsOf('forced-colours', 'both', 'any'))
  assert.deepEqual(
    [...unscoped].sort((a, b) => a - b),
    [375, 1280],
  )
})

test('the widths a region may list are the widths the region families run at', () => {
  for (const family of [
    'non-text-contrast',
    'colour-alone',
    'forced-colours',
  ]) {
    const widths = new Set(RUNS[family].map(widthOf))
    assert.deepEqual(
      [...widths].sort((a, b) => a - b),
      [...REGION_WIDTHS].sort((a, b) => a - b),
      family,
    )
  }
})

test('arguments name an affected-set file, never together with targets', () => {
  assert.deepEqual(parseArgs(['--affected', 'a.json', '--shard', 'text']), {
    base: undefined,
    targets: [],
    shard: 'text',
    affected: 'a.json',
  })
  assert.throws(() => parseArgs(['--affected']), /--affected needs a file/u)
  assert.throws(
    () => parseArgs(['--affected', 'a.json', 'button']),
    /cannot be combined with explicit targets/u,
  )
})

test('an affected set selects its components, all, or nothing', () => {
  const some = {
    mode: 'some',
    components: [
      { slug: 'alert', reasons: ['component page changed'] },
      { slug: 'button', reasons: ['fixture folder changed'] },
    ],
  }
  assert.deepEqual(affectedTargets(some), ['alert', 'button'])
  assert.deepEqual(affectedTargets({ mode: 'all', reason: 'x' }), [])
  assert.deepEqual(affectedTargets({ mode: 'none' }, true), [])
  assert.throws(() => affectedTargets({ mode: 'none' }), /declarations-only/u)
  assert.throws(
    () => affectedTargets({ mode: 'some', components: [] }),
    /lists no component/u,
  )
  assert.throws(() => affectedTargets({ mode: 'what' }), /no mode/u)
  assert.throws(() => affectedTargets(null), /no mode/u)
})

test('the summary names the affected components or why all ran', () => {
  const base = { results: [], declarationErrors: [], removed: [] }
  assert.match(
    renderSummary({
      ...base,
      affected: {
        mode: 'some',
        components: [{ slug: 'alert', reasons: ['component page changed'] }],
      },
    }),
    /Affected components: alert \(component page changed\)/u,
  )
  assert.match(
    renderSummary({ ...base, affected: { mode: 'all', reason: 'push' } }),
    /Every enrolled component ran: push/u,
  )
  assert.match(
    renderSummary({ ...base, affected: { mode: 'none' } }),
    /No enrolled component is affected/u,
  )
  assert.doesNotMatch(renderSummary({ ...base, affected: null }), /ffected/u)
})
