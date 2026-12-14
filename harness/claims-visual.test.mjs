import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import test from 'node:test'

import { CONDITIONS, planRuns, runWork, selectTargets } from './claims.mjs'
import { readPages } from '@pathableai/component-pages'
import { cases, rowsOf, runClaims, scratchOf } from './claims-probes.mjs'
import { contrast, decodePng, luminance } from './claims-visual.mjs'
import { deflateSync } from 'node:zlib'
import { join } from 'node:path'

const CHECK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M4 12l5 5 11-11' stroke='%231b1b1b' stroke-width='3' fill='none'/%3E%3C/svg%3E"

const svgIcon = (stroke) =>
  `<svg id="icon" width="24" height="24" viewBox="0 0 24 24"><path d="M4 12l5 5 11-11" stroke="${stroke}" stroke-width="3" fill="none"/></svg>`
const pad = (html) => `<div style="padding: 16px">${html}</div>`

/** A wide table in a narrow overflow-x container on a differently coloured surround. */
const scrolledTable = (ink) => {
  const cells = (tag, background) =>
    `<tr>${[1, 2, 3, 4, 5, 6]
      .map(
        (n) =>
          `<${tag} style="width: 150px; padding: 8px; text-align: left; color: ${ink}; background: ${background}">Cell ${n}</${tag}>`,
      )
      .join('')}</tr>`
  return `<div style="padding: 16px; background: #c9d6e2"><div style="width: 220px; overflow-x: auto"><table style="border-collapse: collapse; width: 900px"><thead>${cells('th', '#eef0f4')}</thead><tbody>${cells('td', '#ffffff')}${cells('td', '#ffffff')}</tbody></table></div></div>`
}

/** A probe component of one family: its fixtures, regions and claim. */
const probe = (family, fixtures, claim, extra = {}) => ({
  fixtures,
  claims: { [family]: claim ?? cases(...Object.keys(fixtures)) },
  ...extra,
})

/** A borderless input in a bordered wrapper, with a prefix inside the wrapper. */
const boundaryField = (border, input = 'border: 0; outline: 0') =>
  pad(
    `<span class="wrap" style="display: inline-flex; align-items: center; border: 1px solid ${border}; background: #ffffff"><span style="padding: 0 8px">Pre</span><input type="text" aria-label="Name" style="${input}; background: #ffffff" /></span>`,
  )

const PROBES = {
  'text-good': probe('text-contrast', {
    good: '<p style="color: #1b1b1b">Dark text on white.</p><p style="color: #949494; font-size: 24px">Large text at three to one.</p>',
  }),
  'text-scrolled': probe('text-contrast', {
    wide: scrolledTable('#1b1b1b'),
    pale: scrolledTable('#bbbbbb'),
    tall: '<div style="padding: 16px; background: #c9d6e2"><div style="width: 200px; height: 80px; overflow-y: auto; background: #ffffff; color: #1b1b1b; font-size: 16px; line-height: 24px"><div style="height: 200px"></div><p style="margin: 0">Several words of text that wrap onto four separate lines here and again.</p></div></div>',
    taller:
      '<div style="padding: 16px; background: #c9d6e2"><div style="width: 200px; height: 40px; overflow-y: auto; background: #ffffff; color: #1b1b1b; font-size: 16px; line-height: 24px"><div style="height: 200px"></div><p style="margin: 0">Several words of text that wrap onto four separate lines here and again.</p></div></div>',
    direct:
      '<div style="padding: 16px; background: #c9d6e2"><div style="width: 200px; overflow-x: auto; white-space: nowrap; background: #ffffff; color: #1b1b1b">A long line of text that runs well past the right edge of its own scrolling box.</div></div>',
  }),
  'text-bad': probe('text-contrast', {
    pale: '<p style="color: #999999">Pale text.</p>',
  }),
  'text-contents': probe('text-contrast', {
    pale: '<div style="background: #fff; color: #000"><span style="display: contents; color: #eee">Low contrast text</span></div>',
    background:
      '<div style="background: #fff; color: #000"><span style="display: contents; background: #000; color: #fff">White on its own black</span></div>',
    scroller:
      '<div style="background: #fff; color: #000"><span style="display: contents; overflow: auto; color: #eee">Low contrast text</span></div>',
    details:
      '<div style="background: #fff; color: #000"><details><summary>Open me</summary><span style="display: contents; color: #eee">Hidden in closed details</span></details></div>',
    'details-own':
      '<div style="background: #fff; color: #000"><details style="display: contents; color: #eee"><summary style="color: #000">Open me</summary>Pale direct body</details></div>',
    canvas:
      '<div style="background: #fff; color: #000"><canvas width="200" height="40"><span style="display: contents; color: #eee">Fallback</span></canvas></div>',
    hidden:
      '<div style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); background: #fff; color: #000"><span style="display: contents; color: #eee">Visually hidden text</span></div>',
  }),
  'text-unpainted': probe('text-contrast', {
    details:
      '<div style="background: #fff; color: #000"><details><summary style="color: #000">Open me</summary>Pale hidden body</details></div>',
    'details-contents':
      '<div style="background: #fff; color: #000"><details><summary style="color: #000">Open me</summary><span style="display: contents; color: #eee">Pale hidden body</span></details></div>',
    until:
      '<div style="background: #fff; color: #000"><div hidden="until-found" style="color: #eee">Pale hidden</div></div>',
    'until-contents':
      '<div style="background: #fff; color: #000"><div hidden="until-found"><span style="display: contents; color: #eee">Pale hidden</span></div></div>',
    cv: '<div style="background: #fff; color: #000"><div style="content-visibility: hidden; height: 40px; color: #eee">Pale hidden</div></div>',
    'cv-contents':
      '<div style="background: #fff; color: #000"><div style="content-visibility: hidden; height: 40px"><span style="display: contents; color: #eee">Pale hidden</span></div></div>',
    'details-open':
      '<div style="background: #fff; color: #000"><details open style="color: #eee"><summary style="color: #000">Open me</summary>Pale body</details></div>',
    plain:
      '<div style="background: #fff; color: #000"><div style="color: #eee">Pale text</div></div>',
    'gen-cv':
      '<style>.g::before { content: "Generated text"; color: #eee }</style><div style="background: #fff; color: #000"><div class="g" style="content-visibility: hidden; height: 40px"></div></div>',
    'gen-until':
      '<style>.g::before { content: "Generated text"; color: #eee }</style><div style="background: #fff; color: #000"><div class="g" hidden="until-found"></div></div>',
    'gen-plain':
      '<style>.g::before { content: "Generated text"; color: #eee }</style><div style="background: #fff; color: #000"><div class="g"></div></div>',
    summary:
      '<div style="background: #fff; color: #000"><details><summary style="color: #eee">Pale summary</summary></details></div>',
  }),
  'text-generated-contents': probe('text-contrast', {
    contents:
      '<style>.g::before { content: "Generated text"; color: #eee }</style><div style="background: #fff; color: #000"><span class="g" style="display: contents"></span></div>',
    box: '<style>.g::before { content: "Generated text"; color: #eee }</style><div style="background: #fff; color: #000"><span class="g"></span></div>',
    hidden:
      '<style>.g::before { content: "Generated text"; color: #eee }</style><div style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); background: #fff; color: #000"><span class="g" style="display: contents"></span></div>',
    details:
      '<style>.g::before { content: "Generated text"; color: #eee }</style><div style="background: #fff; color: #000"><details><summary>Open me</summary><span class="g" style="display: contents"></span></details></div>',
    canvas:
      '<style>.g::before { content: "Generated text"; color: #eee }</style><div style="background: #fff; color: #000"><canvas width="200" height="40"><span class="g" style="display: contents"></span></canvas></div>',
  }),
  'text-hover': probe('text-contrast', {
    link: '<style>.x { color: #1b1b1b } .x:hover { color: #bbbbbb }</style><a class="x" href="#target">Hover me</a>',
  }),
  'text-hover-wrapped': probe('text-contrast', {
    link: '<style>.x { color: #1b1b1b } .x:hover { color: #bbbbbb }</style><p style="margin: 0; line-height: 80px; font-size: 16px"><a class="x" href="#target">First line<br />Second line</a></p>',
  }),
  'text-image': probe('text-contrast', {
    image:
      '<div style="background-image: linear-gradient(#000000, #ffffff)"><p>Over an image.</p></div>',
  }),
  'text-pseudo': probe('text-contrast', {
    backdrop: `<style>.card { position: relative; z-index: 0; color: #ffffff; padding: 20px } .card::before { content: ''; position: absolute; inset: 0; background: #222222; z-index: -1 }</style><div class="card">Over a pseudo-element.</div>`,
  }),
  'text-disabled': probe('text-contrast', {
    off: '<p>Fine text.</p><button type="button" disabled style="color: #cccccc; background: #ffffff">Unavailable</button>',
  }),
  'text-fade': probe('text-contrast', {
    faded:
      '<div style="opacity: 0.35"><div style="background: #ffffff"><p style="color: #1b1b1b">Faded text.</p></div></div>',
  }),
  'text-controls': probe('text-contrast', {
    'select-pale':
      '<select aria-label="Pick" style="color: #cccccc; background: #ffffff"><option>Pale option</option></select>',
    'select-dark':
      '<select aria-label="Pick" style="color: #1b1b1b; background: #ffffff"><option>Dark option</option></select>',
    'submit-pale':
      '<input type="submit" value="Send" style="color: #cccccc; background: #ffffff" />',
    'select-blank':
      '<select aria-label="Pick" style="color: #cccccc; background: #ffffff"><option></option><option>Other</option></select>',
    'select-empty':
      '<select aria-label="Pick" style="color: #cccccc; background: #ffffff"></select>',
    'button-empty':
      '<input type="button" style="color: #cccccc; background: #ffffff" />',
    'submit-default':
      '<input type="submit" style="color: #cccccc; background: #ffffff" />',
    'submit-blank':
      '<input type="submit" value="" style="color: #cccccc; background: #ffffff" />',
    'text-value':
      '<input type="text" aria-label="Name" value="Ada" style="color: #cccccc; background: #ffffff" />',
    'text-value-dark':
      '<input type="text" aria-label="Year" value="2025" style="width: 4ch; color: #1b1b1b; background: #ffffff" />',
    'text-hint':
      '<style>input::placeholder { color: #1b1b1b; opacity: 1 }</style><input type="text" aria-label="Name" placeholder="Your name" style="background: #ffffff" />',
    'option-label-blank':
      '<select aria-label="Pick" style="color: #cccccc; background: #ffffff"><option label="">Pale option</option></select>',
    'text-space-value':
      '<input type="text" aria-label="Name" value="   " placeholder="Your name" style="color: #cccccc; background: #ffffff" />',
    'text-space-value-bare':
      '<input type="text" aria-label="Name" value="   " style="color: #cccccc; background: #ffffff" />',
    'text-space-hint':
      '<input type="text" aria-label="Name" placeholder="   " style="color: #cccccc; background: #ffffff" />',
    'text-hint-pale':
      '<style>input::placeholder { color: #cccccc; opacity: 1 }</style><input type="text" aria-label="Name" placeholder="Your name" style="background: #ffffff" />',
  }),
  'state-text': {
    fixtures: {
      mixed:
        '<p style="color: #999999">Pale text outside.</p><div id="fine"><p style="color: #1b1b1b">Fine text.</p></div><div id="weak"><p style="color: #999999">Pale text inside.</p></div>',
    },
    states: [
      { id: 'fine-part', fixture: 'mixed', selector: '#fine' },
      { id: 'weak-part', fixture: 'mixed', selector: '#weak' },
    ],
    claims: {
      'text-contrast': { cases: ['mixed', 'fine-part', 'weak-part'] },
    },
  },
  'state-motion': {
    fixtures: {
      links:
        '<style>.l { transition: color 200ms } .l:hover { color: #333333 }</style><div id="in"><button type="button">Inside</button></div><a class="l" href="#x">Outside</a>',
    },
    states: [{ id: 'in-part', fixture: 'links', selector: '#in' }],
    claims: { 'reduced-motion': { cases: ['links', 'in-part'] } },
  },
  'state-region': {
    fixtures: {
      both: pad(
        '<div id="inner"><svg id="dark" width="24" height="24" viewBox="0 0 24 24"><path d="M4 12l5 5 11-11" stroke="#1b1b1b" stroke-width="3" fill="none"/></svg></div><svg id="pale" width="24" height="24" viewBox="0 0 24 24"><path d="M4 12l5 5 11-11" stroke="#cccccc" stroke-width="3" fill="none"/></svg>',
      ),
    },
    states: [{ id: 'inner-part', fixture: 'both', selector: '#inner' }],
    regions: [
      { id: 'dark-mark', fixture: 'both', selector: '#dark' },
      { id: 'pale-mark', fixture: 'both', selector: '#pale' },
    ],
    claims: {
      'non-text-contrast': {
        cases: ['both', 'inner-part'],
        regions: ['dark-mark', 'pale-mark'],
      },
    },
  },
  'forced-distinct': {
    fixtures: {
      buttons:
        '<button type="button" id="plain" style="box-sizing: border-box; width: 100px; height: 36px; border: 0; padding: 0">Save</button> <button type="button" id="ruled" style="box-sizing: border-box; width: 100px; height: 36px; border: 4px solid; padding: 0">Save</button>',
    },
    states: [
      { id: 'plain-part', fixture: 'buttons', selector: '#plain' },
      { id: 'ruled-part', fixture: 'buttons', selector: '#ruled' },
    ],
    regions: [
      { id: 'plain-box', fixture: 'buttons', selector: '#plain' },
      { id: 'ruled-box', fixture: 'buttons', selector: '#ruled' },
    ],
    claims: {
      'forced-colours': {
        cases: ['buttons', 'plain-part', 'ruled-part'],
        distinct: [['plain-box', 'ruled-box']],
      },
    },
  },
  'label-text': probe('text-contrast', {
    hidden:
      '<style>.cb { position: absolute; left: -999em; width: 1px; height: 1px } label { color: #1b1b1b } label:hover { color: #cccccc }</style><input type="checkbox" id="c" class="cb" /><label for="c">Accept</label>',
  }),
  'label-motion': probe('reduced-motion', {
    hidden:
      '<style>.cb { position: absolute; left: -999em; width: 1px; height: 1px } label { transition: color 200ms } label:hover { color: #333333 }</style><input type="checkbox" id="c" class="cb" /><label for="c">Accept</label>',
  }),
  'text-placeholder': probe('text-contrast', {
    faded:
      '<style>input::placeholder { color: #000000; opacity: 0.2 }</style><input type="text" aria-label="Name" placeholder="Name" />',
  }),
  'text-generated': probe('text-contrast', {
    pale: '<style>.r::before { content: "Required"; color: #cccccc }</style><span class="r"></span>',
    dark: '<style>.r::before { content: "Required"; color: #1b1b1b }</style><span class="r"></span>',
    blank:
      '<style>.r::before { content: " "; color: #cccccc }</style><span class="r"></span>',
  }),
  'text-generated-hidden': probe('text-contrast', {
    'off-page':
      '<style>a { position: relative } a::before { content: "External."; position: absolute; left: -999em; color: #cccccc }</style><a href="#x">Visible link</a>',
    clipped:
      '<style>a { position: relative } a::before { content: "External."; position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); color: #cccccc }</style><a href="#x">Visible link</a>',
    above:
      '<style>a { position: relative } a::before { content: "External."; position: absolute; top: -999em; color: #cccccc }</style><a href="#x">Visible link</a>',
    straddling:
      '<style>a { position: relative } a::before { content: "External label"; position: absolute; top: 0; left: -40px; width: 200px; color: #1b1b1b }</style><p style="margin: 0"><a href="#x">Visible link</a></p>',
    disabled:
      '<style>a { position: relative } a::before { content: "External."; position: absolute; left: -999em; color: #cccccc }</style><a href="#x" aria-disabled="true">Visible link</a> <span>Other text</span>',
  }),
  'alone-values': {
    fixtures: {
      inputs:
        '<input type="button" id="one" value="Yes" style="width: 100px; height: 36px" /> <input type="button" id="two" value="No" style="width: 100px; height: 36px" />',
    },
    regions: [
      { id: 'one-input', fixture: 'inputs', selector: '#one' },
      { id: 'two-input', fixture: 'inputs', selector: '#two' },
    ],
    claims: {
      'colour-alone': {
        cases: ['inputs'],
        cues: { inputs: 'Values differ.' },
        distinct: [['one-input', 'two-input']],
      },
    },
  },
  'alone-silent': {
    fixtures: {
      radios:
        '<label id="one"><input type="radio" name="r" value="1" /> Option</label> <label id="two"><input type="radio" name="r" value="2" checked /> Option</label>',
      ranges:
        '<input type="range" id="one" min="0" max="100" value="20" style="width: 200px" /> <input type="range" id="two" min="0" max="100" value="80" style="width: 200px" />',
    },
    regions: [
      { id: 'one-radio', fixture: 'radios', selector: '#one' },
      { id: 'two-radio', fixture: 'radios', selector: '#two' },
      { id: 'one-range', fixture: 'ranges', selector: '#one' },
      { id: 'two-range', fixture: 'ranges', selector: '#two' },
    ],
    claims: {
      'colour-alone': {
        cases: ['radios', 'ranges'],
        cues: { radios: 'Mark.', ranges: 'Thumb.' },
        distinct: [
          ['one-radio', 'two-radio'],
          ['one-range', 'two-range'],
        ],
      },
    },
  },
  'alone-pseudo': {
    fixtures: {
      plain:
        '<style>.m::after { content: ""; display: inline-block; width: 24px; height: 24px; box-sizing: border-box; border: 2px solid #000000 } #on::after { background: #000000 } #off::after { background: #ffffff }</style><label id="on" class="m">Alpha</label> <label id="off" class="m">Beta</label>',
      texted:
        '<style>.m::after { display: inline-block; width: 60px; height: 24px; color: #000000 } #on::after { content: "Yes" } #off::after { content: "No" }</style><label id="on" class="m">Alpha</label> <label id="off" class="m">Beta</label>',
    },
    regions: [
      { id: 'on-plain', fixture: 'plain', selector: '#on', pseudo: 'after' },
      { id: 'off-plain', fixture: 'plain', selector: '#off', pseudo: 'after' },
      { id: 'on-text', fixture: 'texted', selector: '#on', pseudo: 'after' },
      { id: 'off-text', fixture: 'texted', selector: '#off', pseudo: 'after' },
    ],
    claims: {
      'colour-alone': {
        cases: ['plain', 'texted'],
        cues: { plain: 'Fill.', texted: 'Words.' },
        distinct: [
          ['on-plain', 'off-plain'],
          ['on-text', 'off-text'],
        ],
      },
    },
  },
  'alone-near': {
    fixtures: {
      squares:
        '<style>.sq { display: inline-block; width: 24px; height: 24px; box-sizing: border-box; border: 2px solid #000000 }</style><span id="dim" class="sq" style="background: #595959"></span><span id="lit" class="sq" style="background: #5a5a5a"></span>',
    },
    regions: [
      { id: 'dim-square', fixture: 'squares', selector: '#dim' },
      { id: 'lit-square', fixture: 'squares', selector: '#lit' },
    ],
    claims: {
      'colour-alone': {
        cases: ['squares'],
        cues: { squares: 'Fill only.' },
        distinct: [['dim-square', 'lit-square']],
      },
    },
  },
  'ntc-fields': probe('non-text-contrast', {
    strong:
      '<input type="text" aria-label="Name" style="border: 2px solid #565c65; background: #ffffff" />',
    faint:
      '<input type="text" aria-label="Name" style="border: 2px solid #dddddd; background: #ffffff" />',
  }),
  'ntc-boundary': {
    fixtures: {
      dark: boundaryField('#565c65'),
      pale: boundaryField('#dddddd'),
      own: boundaryField('#565c65', 'border: 1px solid #dddddd; outline: 0'),
    },
    claims: { 'non-text-contrast': cases('dark', 'pale', 'own') },
    'field-boundary': '.wrap',
  },
  'ntc-no-boundary': probe('non-text-contrast', {
    dark: boundaryField('#565c65'),
  }),
  'forced-boundary': probe(
    'forced-colours',
    { dark: boundaryField('CanvasText') },
    undefined,
    { 'field-boundary': '.wrap' },
  ),
  'ntc-regions': {
    fixtures: {
      dark: pad(svgIcon('#1b1b1b')),
      pale: pad(svgIcon('#cccccc')),
      absent: pad('<span id="plain">No pseudo-element here.</span>'),
    },
    regions: [
      { id: 'dark-icon', fixture: 'dark', selector: '#icon' },
      { id: 'pale-icon', fixture: 'pale', selector: '#icon' },
      {
        id: 'no-after',
        fixture: 'absent',
        selector: '#plain',
        pseudo: 'after',
      },
    ],
    claims: {
      'non-text-contrast': {
        cases: ['dark', 'pale', 'absent'],
        regions: ['dark-icon', 'pale-icon', 'no-after'],
      },
    },
  },
  'alone-good': {
    fixtures: {
      boxes: `<style>.box { display: inline-block; width: 24px; height: 24px; border: 2px solid #1b1b1b; box-sizing: border-box; vertical-align: middle }</style><span id="empty" class="box"></span><span id="checked" class="box">${svgIcon('#1b1b1b').replace('id="icon"', '')}</span>`,
    },
    regions: [
      { id: 'empty-box', fixture: 'boxes', selector: '#empty' },
      { id: 'checked-box', fixture: 'boxes', selector: '#checked' },
    ],
    claims: {
      'colour-alone': {
        cases: ['boxes'],
        cues: { boxes: 'A check mark inside the box.' },
        distinct: [['empty-box', 'checked-box']],
      },
    },
  },
  'alone-bad': {
    fixtures: {
      buttons:
        '<button type="button" id="red" style="width: 100px; height: 36px; border: 0; color: #ffffff; background: #cc0000">Save</button> <button type="button" id="green" style="width: 100px; height: 36px; border: 0; color: #ffffff; background: #006600">Save</button>',
    },
    regions: [
      { id: 'red-button', fixture: 'buttons', selector: '#red' },
      { id: 'green-button', fixture: 'buttons', selector: '#green' },
    ],
    claims: {
      'colour-alone': {
        cases: ['buttons'],
        cues: { buttons: 'Only the fill differs.' },
        distinct: [['red-button', 'green-button']],
      },
    },
  },
  'alone-sizes': {
    fixtures: {
      sized:
        '<button type="button" id="short" style="width: 100px; height: 36px">Save</button> <button type="button" id="tall" style="width: 100px; height: 48px">Save</button>',
    },
    regions: [
      { id: 'short-button', fixture: 'sized', selector: '#short' },
      { id: 'tall-button', fixture: 'sized', selector: '#tall' },
    ],
    claims: {
      'colour-alone': {
        cases: ['sized'],
        cues: { sized: 'Sizes differ.' },
        distinct: [['short-button', 'tall-button']],
      },
    },
  },
  'alone-widths': (() => {
    const box = (id, width, border, align, extra = '', height = 36) =>
      `<span id="${id}" style="position: relative; display: inline-block; box-sizing: border-box; width: ${width}px; height: ${height}px; line-height: 34px; text-align: ${align}; background: #ffffff; color: #1b1b1b; ${border}">Save${extra}</span>`
    const line = (colour) => `border: 1px solid ${colour}`
    const bar = (height) =>
      `<span style="position: absolute; right: 1px; top: ${(34 - height) / 2}px; width: 12px; height: ${height}px; background: #1b1b1b"></span>`
    const fixtures = {
      thick: `${box('a', 160, line('#1b1b1b'), 'left')} ${box('b', 140, 'border: 4px solid #1b1b1b', 'left')}`,
      tinted: `${box('a', 160, line('#1b1b1b'), 'center')} ${box('b', 140, line('#005ea2'), 'center')}`,
      'tinted-left': `${box('a', 160, line('#1b1b1b'), 'left', bar(20))} ${box('b', 140, line('#005ea2'), 'left', bar(20))}`,
      arrow: `${box('a', 160, line('#1b1b1b'), 'left', bar(20))} ${box('b', 140, line('#1b1b1b'), 'left', bar(10))}`,
      swapped: `${box('a', 160, line('#1b1b1b'), 'left')} ${box('b', 140, 'border: 4px solid #1b1b1b', 'left')}`,
      'one-px': `${box('a', 160, line('#1b1b1b'), 'right')} ${box('b', 159, line('#005ea2'), 'right')}`,
      'one-high': `${box('a', 160, line('#1b1b1b'), 'left')} ${box('b', 140, line('#005ea2'), 'left', '', 35)}`,
    }
    const names = Object.keys(fixtures)
    return {
      fixtures,
      regions: names.flatMap((name) => [
        { id: `${name}-wide`, fixture: name, selector: '#a' },
        { id: `${name}-narrow`, fixture: name, selector: '#b' },
      ]),
      claims: {
        'colour-alone': {
          cases: names,
          cues: Object.fromEntries(names.map((name) => [name, 'A cue.'])),
          distinct: names.map((name) =>
            name === 'swapped'
              ? [`${name}-narrow`, `${name}-wide`]
              : [`${name}-wide`, `${name}-narrow`],
          ),
        },
      },
    }
  })(),
  // Full-width blocks of 1240 px with short text: the cue is a small share of
  // the area, but every other column is paper in both captures.
  'alone-blocks': (() => {
    const block = (id, style) =>
      `<div id="${id}" style="box-sizing: border-box; width: 1240px; height: 36px; line-height: 36px; padding: 0 4px; background: #ffffff; color: #1b1b1b; ${style}">Home</div>`
    const bar = 'border-left: 4px solid; padding-left: 0; font-weight: bold'
    const fixtures = {
      // A 4 px bar and bold text against the plain block.
      bar: `${block('a', 'border-left: 0')} ${block('b', bar)}`,
      // Only the text colour changes.
      'text-colour': `${block('a', 'color: #1b1b1b')} ${block('b', 'color: #005ea2')}`,
      // Both have the bar and only its colour changes.
      'bar-colour': `${block('a', 'border-left: 4px solid #1b1b1b; padding-left: 0')} ${block('b', 'border-left: 4px solid #005ea2; padding-left: 0')}`,
    }
    const names = Object.keys(fixtures)
    const claim = {
      cases: names,
      distinct: names.map((name) => [`${name}-plain`, `${name}-current`]),
    }
    return {
      fixtures,
      regions: names.flatMap((name) => [
        { id: `${name}-plain`, fixture: name, selector: '#a' },
        { id: `${name}-current`, fixture: name, selector: '#b' },
      ]),
      claims: {
        'colour-alone': {
          ...claim,
          cues: Object.fromEntries(names.map((name) => [name, 'A cue.'])),
        },
        'forced-colours': claim,
      },
    }
  })(),
  // The same blocks, each with a 1 px full-width divider along the bottom in
  // both versions: a rule row, which does not stop the columns being paper.
  'alone-divided': (() => {
    const block = (id, style) =>
      `<div id="${id}" style="box-sizing: border-box; width: 1240px; height: 37px; line-height: 36px; padding: 0 4px; background: #ffffff; color: #1b1b1b; border-bottom: 1px solid #1b1b1b; ${style}">Home</div>`
    const bar = 'border-left: 4px solid; padding-left: 0; font-weight: bold'
    const fixtures = {
      bar: `${block('a', 'border-left: 0')} ${block('b', bar)}`,
      'text-colour': `${block('a', 'color: #1b1b1b')} ${block('b', 'color: #005ea2')}`,
    }
    const names = Object.keys(fixtures)
    const claim = {
      cases: names,
      distinct: names.map((name) => [`${name}-plain`, `${name}-current`]),
    }
    return {
      fixtures,
      regions: names.flatMap((name) => [
        { id: `${name}-plain`, fixture: name, selector: '#a' },
        { id: `${name}-current`, fixture: name, selector: '#b' },
      ]),
      claims: {
        'colour-alone': {
          ...claim,
          cues: Object.fromEntries(names.map((name) => [name, 'A cue.'])),
        },
        'forced-colours': claim,
      },
    }
  })(),
  'forced-widths': (() => {
    const box = (id, width, border) =>
      `<button type="button" id="${id}" style="box-sizing: border-box; width: ${width}px; height: 36px; padding: 0; ${border}">Save</button>`
    const fixtures = {
      ruled: `${box('a', 160, 'border: 0')} ${box('b', 140, 'border: 4px solid')}`,
      same: `${box('a', 160, 'border: 0')} ${box('b', 140, 'border: 0')}`,
    }
    const names = Object.keys(fixtures)
    return {
      fixtures,
      regions: names.flatMap((name) => [
        { id: `${name}-wide`, fixture: name, selector: '#a' },
        { id: `${name}-narrow`, fixture: name, selector: '#b' },
      ]),
      claims: {
        'forced-colours': {
          cases: names,
          distinct: names.map((name) => [`${name}-wide`, `${name}-narrow`]),
        },
      },
    }
  })(),
  ring: probe('focus-visible', {
    good: pad(
      '<style>.b:focus-visible { outline: 2px solid #005ea2; outline-offset: 2px }</style><button type="button" class="b">Go</button>',
    ),
    none: pad(
      '<style>.b:focus-visible { outline: none }</style><button type="button" class="b">Go</button>',
    ),
    pale: pad(
      '<style>.b:focus-visible { outline: 2px solid #cccccc; outline-offset: 2px }</style><button type="button" class="b">Go</button>',
    ),
    clipped: pad(
      '<style>.b:focus-visible { outline: 2px solid #005ea2; outline-offset: 2px }</style><div style="overflow: hidden"><button type="button" class="b">Go</button></div>',
    ),
    covered: pad(
      '<style>.b:focus-visible { outline: 2px solid #005ea2; outline-offset: 2px }</style><div style="position: relative"><button type="button" class="b">Go</button><div style="position: absolute; left: -10px; top: -10px; right: -10px; bottom: -10px; background: #ffffff; pointer-events: none"></div></div>',
    ),
  }),
  'ring-glyph': {
    fixtures: {
      link: pad(
        '<style>.l:focus { outline: 4px solid #4899e8; outline-offset: 0 } @media (forced-colors: active) { .l:focus { outline-color: CanvasText } }</style><p style="color:#1b1b1b; font-size:16px; line-height:25.6px">Read <a class="l" href="#t">how to reschedule an appointment</a>.</p>',
      ),
    },
    regions: [{ id: 'glyph-link', fixture: 'link', selector: '.l' }],
    claims: {
      'focus-visible': cases('link'),
      'text-contrast': cases('link'),
      'forced-colours': { cases: ['link'], regions: ['glyph-link'] },
    },
  },
  'ring-glyph-translucent': {
    fixtures: {
      link: pad(
        '<style>.l:focus { outline: 4px solid rgba(0, 94, 162, 0.8); outline-offset: 0 } @media (forced-colors: active) { .l:focus { outline-color: Highlight } }</style><p style="color:#1b1b1b; font-size:16px; line-height:25.6px">Read <a class="l" href="#t">how to reschedule an appointment</a>.</p>',
      ),
    },
    regions: [{ id: 'glyph-link', fixture: 'link', selector: '.l' }],
    claims: {
      'focus-visible': cases('link'),
      'text-contrast': cases('link'),
      'forced-colours': { cases: ['link'], regions: ['glyph-link'] },
    },
  },
  'ring-wrapped': {
    fixtures: {
      apart: pad(
        '<style>.l:focus { outline: 2px solid #005ea2; outline-offset: 0 } @media (forced-colors: active) { .l:focus { outline-color: CanvasText } }</style><p style="width: 200px; margin: 0; line-height: 20px; color: #1b1b1b">Some text before it <a class="l" href="#t">go<br />back home</a></p>',
      ),
      joined: pad(
        '<style>.l:focus { outline: 2px solid #005ea2; outline-offset: 0 } @media (forced-colors: active) { .l:focus { outline-color: CanvasText } }</style><p style="width: 200px; margin: 0; line-height: 16px; color: #1b1b1b">Hi <a class="l" href="#t">there you go and then<br />more words here ok</a></p>',
      ),
      near: pad(
        '<style>.l:focus { outline: 0.25rem solid #2491ff; outline-offset: 0 }</style><p style="width: 200px; margin: 0; line-height: 1.5; color: #1b1b1b">Some text before <a class="l" href="#t">a link that wraps onto the next line</a> after</p>',
      ),
      rounded: pad(
        '<style>.l:focus { outline: 2px solid #005ea2; outline-offset: 2px; border-radius: 12px }</style><p style="width: 200px; margin: 0; line-height: 22px; color: #1b1b1b">Hi <a class="l" href="#t">there you go and then<br />more words here ok</a></p>',
      ),
      clipped: pad(
        '<style>.l:focus { outline: 2px solid #005ea2; outline-offset: 0 }</style><p style="width: 200px; margin: 0; line-height: 20px; height: 38px; overflow: hidden; color: #1b1b1b">Some text before it <a class="l" href="#t">go<br />back home</a></p>',
      ),
      pill: pad(
        '<style>.l:focus { outline: 2px solid #ffffff; outline-offset: 2px; border-radius: 9999px }</style><p style="width: 200px; margin: 0; line-height: 22px; color: #1b1b1b">Hi <a class="l" href="#t">there you go and then<br />more words here ok</a></p>',
      ),
      pale: pad(
        '<style>.l:focus { outline: 2px solid #cccccc; outline-offset: 0 }</style><p style="width: 200px; margin: 0; line-height: 20px; color: #1b1b1b">Some text before it <a class="l" href="#t">go<br />back home</a></p>',
      ),
    },
    regions: [{ id: 'joined-link', fixture: 'joined', selector: '.l' }],
    claims: {
      'focus-visible': cases(
        'apart',
        'joined',
        'near',
        'rounded',
        'clipped',
        'pill',
        'pale',
      ),
      'forced-colours': { cases: ['joined'], regions: ['joined-link'] },
    },
  },
  'ring-wrapped-text': {
    fixtures: {
      link: pad(
        '<style>.l:focus { outline: 4px solid #4899e8; outline-offset: 0 }</style><p style="width: 200px; margin: 0; line-height: 24px; background: #00365c; color: #ffffff; padding: 8px"><span>(</span><a class="l" href="#t" style="color: #ffffff">link words<br />wrapping on</a><span>)</span></p>',
      ),
    },
    claims: { 'text-contrast': cases('link') },
  },
  'ring-revealed': {
    fixtures: {
      full: pad(
        '<style>a { color: #1b1b1b; font: 16px/25.6px sans-serif } .r { position: absolute; left: -9999px } .r:focus { position: static; display: block } .s { display: block; padding: 12px 0; font-size: 40px; line-height: 40px } a:focus { outline: 4px solid #1b1b1b; outline-offset: 0 } @media (forced-colors: active) { a:focus { outline-color: CanvasText } }</style><div style="width: 200px"><a class="r" href="#t">Back</a><a class="s" href="#t">&#9608;&#9608;&#9608;&#9608;<br />&#9608;&#9608;&#9608;&#9608;</a></div>',
      ),
      clipped: pad(
        '<style>a { color: #1b1b1b; font: 16px/25.6px sans-serif } .r { position: absolute; left: -9999px } .r:focus { position: static; display: block } .s { display: block; padding: 12px 0; font-size: 40px; line-height: 40px } a:focus { outline: 4px solid #1b1b1b; outline-offset: 0 } @media (forced-colors: active) { a:focus { outline-color: CanvasText } }</style><div style="width: 200px; overflow: hidden"><a class="r" href="#t">Back</a><a class="s" href="#t">&#9608;&#9608;&#9608;&#9608;<br />&#9608;&#9608;&#9608;&#9608;</a></div>',
      ),
      covered: pad(
        '<style>a { color: #1b1b1b; font: 16px/25.6px sans-serif } .r { position: absolute; left: -9999px } .r:focus { position: static; display: block } .s { display: block; padding: 12px 0; font-size: 40px; line-height: 40px } a:focus { outline: 4px solid #1b1b1b; outline-offset: 0 } @media (forced-colors: active) { a:focus { outline-color: CanvasText } }</style><div style="width: 200px; position: relative"><a class="r" href="#t">Back</a><div style="position: absolute; left: -10px; top: -10px; width: 220px; height: 46px; background: #ffffff; pointer-events: none"></div><a class="s" href="#t">&#9608;&#9608;&#9608;&#9608;<br />&#9608;&#9608;&#9608;&#9608;</a></div>',
      ),
    },
    regions: [{ id: 'pushed-link', fixture: 'full', selector: '.s' }],
    claims: {
      'focus-visible': cases('full', 'clipped', 'covered'),
      'forced-colours': { cases: ['full'], regions: ['pushed-link'] },
    },
  },
  'ring-pale-translucent': probe('focus-visible', {
    pale: pad(
      '<style>.b:focus-visible { outline: 2px solid rgba(0, 94, 162, 0.3); outline-offset: 2px }</style><button type="button" class="b">Go</button>',
    ),
  }),
  'ring-inside': probe('focus-visible', {
    same: pad(
      '<style>.b:focus-visible { outline: 2px solid #005ea2; outline-offset: -4px }</style><button type="button" class="b" style="background: #005ea2; color: #ffffff">Go</button>',
    ),
  }),
  'ring-overlay': probe('focus-visible', {
    same: pad(
      '<style>.b:focus-visible { outline: 2px solid #005ea2; outline-offset: 2px }</style><div style="position: relative"><button type="button" class="b">Go</button><div style="position: absolute; inset: -10px; background: #005ea2; pointer-events: none"></div></div>',
    ),
  }),
  'ring-pseudo': probe('focus-visible', {
    plus: pad(
      '<style>.b { position: relative; width: 120px; height: 60px; padding: 0; border: 0; background: linear-gradient(#005ea2, #005ea2) center / 40% 100% no-repeat, linear-gradient(#005ea2, #005ea2) center / 100% 40% no-repeat, #ffffff } .b:focus-visible { outline: none } .b:focus-visible::before { content: ""; position: absolute; inset: 8px; outline: 2px solid #005ea2; outline-offset: 0 }</style><button type="button" class="b"></button>',
    ),
  }),
  'forced-good': {
    fixtures: {
      good: pad(
        '<style>:focus-visible { outline: 2px solid CanvasText; outline-offset: 2px }</style><button type="button" id="go">Go</button> <input type="text" aria-label="Name" />',
      ),
    },
    regions: [{ id: 'go-button', fixture: 'good', selector: '#go' }],
    claims: {
      'forced-colours': { cases: ['good'], regions: ['go-button'] },
    },
  },
  'forced-661': {
    fixtures: {
      mark: pad(
        `<style>.m { display: inline-block; width: 24px; height: 24px; background-color: #ffffff; background-image: url("${CHECK}") } @media (forced-colors: active) { .m { background-color: GrayText } }</style><span id="mark" class="m"></span>`,
      ),
    },
    regions: [
      { id: 'check-mark', fixture: 'mark', selector: '#mark', hide: 'image' },
    ],
    claims: { 'forced-colours': { cases: ['mark'], regions: ['check-mark'] } },
  },
  'forced-665': {
    fixtures: {
      icon: pad(
        `<style>.i { position: relative; display: inline-block; width: 24px; height: 24px } .i::after { content: ''; position: absolute; inset: 0; background-color: currentColor; -webkit-mask: url("${CHECK}") center / contain no-repeat; mask: url("${CHECK}") center / contain no-repeat }</style><span id="icon" class="i"></span>`,
      ),
    },
    regions: [
      {
        id: 'mask-icon',
        fixture: 'icon',
        selector: '#icon',
        pseudo: 'after',
        hide: 'image',
      },
    ],
    claims: { 'forced-colours': { cases: ['icon'], regions: ['mask-icon'] } },
  },
  'forced-641': {
    fixtures: {
      separator: pad(
        `<style>.s::before { content: ''; display: block; width: 80px; height: 4px; background-image: linear-gradient(#cccccc, #cccccc) }</style><div id="sep" class="s"></div>`,
      ),
    },
    regions: [
      {
        id: 'sep-line',
        fixture: 'separator',
        selector: '#sep',
        pseudo: 'before',
        hide: 'image',
      },
    ],
    claims: {
      'forced-colours': { cases: ['separator'], regions: ['sep-line'] },
    },
  },
  'forced-728': {
    fixtures: {
      current: pad(
        `<style>.c { position: relative; display: inline-block; padding-bottom: 8px } .c::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background-color: #005ea2 }</style><span id="current" class="c">Current</span>`,
      ),
    },
    regions: [
      { id: 'bar', fixture: 'current', selector: '#current', pseudo: 'after' },
    ],
    claims: { 'forced-colours': { cases: ['current'], regions: ['bar'] } },
  },
  'forced-817': {
    fixtures: {
      progress: pad(
        '<span id="circle" style="display: inline-block; width: 32px; height: 32px; border-radius: 50%; background-color: #005ea2"></span>',
      ),
    },
    regions: [{ id: 'circle', fixture: 'progress', selector: '#circle' }],
    claims: { 'forced-colours': { cases: ['progress'], regions: ['circle'] } },
  },
  'forced-1262-ring': {
    fixtures: {
      circle: pad(
        '<style>.k { display: inline-flex; align-items: center; justify-content: center; position: relative; width: 40px; height: 40px; border-radius: 50%; background-color: #ffffff; color: #1b1b1b; font: 20px/1 sans-serif } .l { position: relative; display: inline-block } .l::before { content: ""; position: absolute; left: -10px; right: -10px; top: 50%; border-top: 2px solid CanvasText } @media (forced-colors: active) { .k { outline: 2px solid CanvasText; outline-offset: -2px } }</style><span class="l"><span id="circle" class="k">8</span></span>',
      ),
    },
    regions: [
      { id: 'ring', fixture: 'circle', selector: '#circle', hide: 'outline' },
    ],
    claims: { 'forced-colours': { cases: ['circle'], regions: ['ring'] } },
  },
  'forced-1262-bare': {
    fixtures: {
      circle: pad(
        '<style>.k { display: inline-flex; align-items: center; justify-content: center; position: relative; width: 40px; height: 40px; border-radius: 50%; background-color: #ffffff; color: #1b1b1b; font: 20px/1 sans-serif } .l { position: relative; display: inline-block } .l::before { content: ""; position: absolute; left: -10px; right: -10px; top: 50%; border-top: 2px solid CanvasText }</style><span class="l"><span id="circle" class="k">8</span></span>',
      ),
    },
    regions: [
      { id: 'ring', fixture: 'circle', selector: '#circle', hide: 'outline' },
    ],
    claims: { 'forced-colours': { cases: ['circle'], regions: ['ring'] } },
  },
  'forced-648': {
    fixtures: {
      buttons:
        '<button type="button" id="red" style="width: 100px; height: 36px; border: 0; background: #cc0000; color: #ffffff">Save</button> <button type="button" id="green" style="width: 100px; height: 36px; border: 0; background: #006600; color: #ffffff">Save</button>',
    },
    regions: [
      { id: 'red-button', fixture: 'buttons', selector: '#red' },
      { id: 'green-button', fixture: 'buttons', selector: '#green' },
    ],
    claims: {
      'forced-colours': {
        cases: ['buttons'],
        distinct: [['red-button', 'green-button']],
      },
    },
  },
  motion: probe('reduced-motion', {
    gated:
      '<style>@media (prefers-reduced-motion: no-preference) { .b { transition: background-color 200ms } .b:hover { background: #dddddd } }</style><button type="button" class="b">Go</button>',
    hover:
      '<style>.b { transition: background-color 200ms } .b:hover { background: #dddddd }</style><button type="button" class="b">Go</button>',
    rest: '<style>@keyframes spin { to { transform: rotate(1turn) } } .s { width: 10px; height: 10px; background: #000000; animation: spin 1s linear infinite }</style><div class="s"></div>',
  }),
}

let probeRun
/** The one run of every probe component, shared by the tests. */
function probes() {
  probeRun ??= runClaims(scratchOf(PROBES))
  return probeRun
}

/** Asserts exactly one row matches, with its result and a detail fragment. */
function expectRow(match, result, fragment) {
  const found = rowsOf(probes(), match)
  assert.equal(found.length, 1, `rows for ${JSON.stringify(match)}`)
  assert.equal(found[0].result, result, found[0].detail)
  assert.equal(found[0].checker, match.checker)
  if (fragment) assert.match(found[0].detail, fragment)
}

const both = ['width-1280', 'width-375']

test('the probe run completes without a declaration error', () => {
  const run = probes()
  assert.deepEqual(run.report?.declarationErrors, [], run.stderr)
})

test('text-contrast: dark text and large 3:1 text pass', () => {
  for (const condition of both) {
    expectRow(
      { component: 'text-good', condition, checker: 'text-contrast/text' },
      'pass',
      /2 checked/u,
    )
  }
})

test('text-contrast: text scrolled out of an overflow container is measured where it is painted', () => {
  for (const condition of both) {
    expectRow(
      {
        component: 'text-scrolled',
        fixture: 'wide',
        condition,
        checker: 'text-contrast/text',
      },
      'pass',
      /36 checked/u,
    )
    expectRow(
      {
        component: 'text-scrolled',
        fixture: 'direct',
        condition,
        checker: 'text-contrast/text',
      },
      'pass',
    )
    expectRow(
      {
        component: 'text-scrolled',
        fixture: 'tall',
        condition,
        checker: 'text-contrast/text',
      },
      'pass',
    )
    expectRow(
      {
        component: 'text-scrolled',
        fixture: 'taller',
        condition,
        checker: 'text-contrast/text',
      },
      'indeterminate',
      /cannot be scrolled wholly into view/u,
    )
    expectRow(
      {
        component: 'text-scrolled',
        fixture: 'pale',
        condition,
        checker: 'text-contrast/text',
      },
      'violation',
      /\("Cell 6"\) has contrast 1\.[69]\d:1, needs 4\.5:1/u,
    )
  }
})

test('text-contrast: #999 on white fails with its ratio', () => {
  expectRow(
    {
      component: 'text-bad',
      condition: 'width-1280',
      checker: 'text-contrast/text',
    },
    'violation',
    /contrast 2\.85:1, needs 4\.5:1/u,
  )
})

test('text-contrast: text directly in a display: contents element is measured', () => {
  for (const condition of both) {
    expectRow(
      {
        component: 'text-contents',
        fixture: 'pale',
        condition,
        checker: 'text-contrast/text',
      },
      'violation',
      /1\.16:1/u,
    )
  }
})

test('text-contrast: a display: contents element with overflow is not a scroll container', () => {
  for (const condition of both) {
    expectRow(
      {
        component: 'text-contents',
        fixture: 'scroller',
        condition,
        checker: 'text-contrast/text',
      },
      'violation',
      /1\.16:1/u,
    )
  }
})

test('text-contrast: display: contents text that is not painted is skipped', () => {
  const fixtures = {
    details: /^3 checked/u, // the summary: rest, hovered, focused
    'details-own': /^3 checked/u,
    canvas: /^0 checked/u,
  }
  for (const condition of both) {
    for (const [fixture, count] of Object.entries(fixtures)) {
      expectRow(
        {
          component: 'text-contents',
          fixture,
          condition,
          checker: 'text-contrast/text',
        },
        'pass',
        count,
      )
    }
  }
})

test('text-contrast: text laid out but not painted is skipped, controls are measured', () => {
  for (const condition of both) {
    for (const fixture of [
      'details',
      'details-contents',
      'until',
      'until-contents',
      'cv',
      'cv-contents',
      'gen-cv',
      'gen-until',
    ]) {
      const row = {
        component: 'text-unpainted',
        fixture,
        condition,
        checker: 'text-contrast/text',
      }
      expectRow(row, 'pass', /^3 checked|^0 checked/u)
    }
    for (const fixture of ['details-open', 'plain', 'summary', 'gen-plain']) {
      expectRow(
        {
          component: 'text-unpainted',
          fixture,
          condition,
          checker: 'text-contrast/text',
        },
        'violation',
        /1\.16:1/u,
      )
    }
  }
})

test('text-contrast: a display: contents element paints no background behind its text', () => {
  for (const condition of both) {
    expectRow(
      {
        component: 'text-contents',
        fixture: 'background',
        condition,
        checker: 'text-contrast/text',
      },
      'violation',
      /1\.00:1/u,
    )
  }
})

test('text-contrast: text in a display: contents element inside visually hidden text stays skipped', () => {
  for (const condition of both) {
    expectRow(
      {
        component: 'text-contents',
        fixture: 'hidden',
        condition,
        checker: 'text-contrast/text',
      },
      'pass',
      /0 checked/u,
    )
  }
})

test('text-contrast: generated text on a display: contents host is measured, with or without a box', () => {
  for (const condition of both) {
    for (const fixture of ['contents', 'box']) {
      expectRow(
        {
          component: 'text-generated-contents',
          fixture,
          condition,
          checker: 'text-contrast/text',
        },
        'violation',
        /1\.16:1, needs 4\.5:1/u,
      )
    }
  }
})

test('text-contrast: generated text on a display: contents host that is not painted is not measured', () => {
  const fixtures = {
    hidden: /^0 checked/u,
    details: /^3 checked/u, // the summary: rest, hovered, focused
    canvas: /^0 checked/u,
  }
  for (const condition of both) {
    for (const [fixture, count] of Object.entries(fixtures)) {
      expectRow(
        {
          component: 'text-generated-contents',
          fixture,
          condition,
          checker: 'text-contrast/text',
        },
        'pass',
        count,
      )
    }
  }
})

test('text-contrast: text under 4.5:1 only while hovered fails naming the hover', () => {
  expectRow(
    {
      component: 'text-hover',
      condition: 'width-1280',
      checker: 'text-contrast/text',
    },
    'violation',
    /while hovering #fixture > a\.x/u,
  )
})

test('text-contrast: a link wrapped onto two lines is hovered at its first fragment and measured', () => {
  expectRow(
    {
      component: 'text-hover-wrapped',
      condition: 'width-1280',
      checker: 'text-contrast/text',
    },
    'violation',
    /while hovering #fixture > p > a\.x/u,
  )
})

test('text-contrast: text over a background-image is indeterminate', () => {
  expectRow(
    {
      component: 'text-image',
      condition: 'width-1280',
      checker: 'text-contrast/text',
    },
    'indeterminate',
    /background-image/u,
  )
})

test('text-contrast: a backdrop computed style does not see is indeterminate by pixels', () => {
  expectRow(
    {
      component: 'text-pseudo',
      condition: 'width-1280',
      checker: 'text-contrast/text',
    },
    'indeterminate',
    /rendered background differs from computed style/u,
  )
})

test('text-contrast: the text of a disabled control is exempt', () => {
  expectRow(
    {
      component: 'text-disabled',
      condition: 'width-1280',
      checker: 'text-contrast/text',
    },
    'pass',
    /1 exempt/u,
  )
})

test('non-text-contrast: a #565c65 field border passes and #dddddd fails', () => {
  expectRow(
    {
      component: 'ntc-fields',
      fixture: 'strong',
      condition: 'width-1280',
      checker: 'non-text-contrast/fields',
    },
    'pass',
  )
  expectRow(
    {
      component: 'ntc-fields',
      fixture: 'faint',
      condition: 'width-1280',
      checker: 'non-text-contrast/fields',
    },
    'violation',
    /has no boundary that reaches 3:1/u,
  )
})

test('non-text-contrast: field-boundary measures the wrapper that draws the boundary', () => {
  const match = (component, fixture) => ({
    component,
    fixture,
    condition: 'width-1280',
    checker: 'non-text-contrast/fields',
  })
  expectRow(match('ntc-boundary', 'dark'), 'pass')
  expectRow(
    match('ntc-boundary', 'pale'),
    'violation',
    /has no boundary that reaches 3:1.*boundary drawn by/su,
  )
  const own = rowsOf(probes(), match('ntc-boundary', 'own'))
  assert.equal(own.length, 1)
  assert.equal(own[0].result, 'violation', own[0].detail)
  assert.doesNotMatch(own[0].detail, /boundary drawn by/u)
  expectRow(
    match('ntc-no-boundary', 'dark'),
    'violation',
    /has no boundary that reaches 3:1/u,
  )
})

test('forced-colours: field-boundary passes a CanvasText wrapper in both palettes', () => {
  for (const palette of ['light', 'dark']) {
    expectRow(
      forced('forced-boundary', palette, 'forced-colours/fields'),
      'pass',
    )
  }
})

test('non-text-contrast: a dark icon passes, a #cccccc icon fails, a missing pseudo-element is indeterminate', () => {
  const match = (fixture) => ({
    component: 'ntc-regions',
    fixture,
    condition: 'width-1280',
    checker: 'non-text-contrast/regions',
  })
  expectRow(match('dark'), 'pass')
  expectRow(
    match('pale'),
    'violation',
    /nothing drawn in region pale-icon reaches 3:1/u,
  )
  expectRow(match('absent'), 'indeterminate', /::?after|after pseudo-element/u)
})

test('colour-alone: a check mark tells boxes apart; fill hue alone does not; heights cannot be compared', () => {
  const group = (component, regions) => ({
    component,
    condition: 'width-1280',
    checker: 'colour-alone/distinct',
    ...regions,
  })
  expectRow(group('alone-good', { fixture: 'boxes' }), 'pass')
  expectRow(
    group('alone-bad', { fixture: 'buttons' }),
    'violation',
    /regions red-button and green-button differ only in colour/u,
  )
  expectRow(
    group('alone-sizes', { fixture: 'sized' }),
    'indeterminate',
    /differ in height/u,
  )
})

test('colour-alone: regions of different widths are compared under the best column alignment', () => {
  const match = (fixture) => ({
    component: 'alone-widths',
    fixture,
    condition: 'width-1280',
    checker: 'colour-alone/distinct',
  })
  expectRow(match('thick'), 'pass')
  expectRow(match('tinted'), 'violation', /differ only in colour/u)
  expectRow(match('tinted-left'), 'violation', /differ only in colour/u)
  expectRow(match('swapped'), 'pass')
  expectRow(match('one-px'), 'violation', /differ only in colour/u)
  expectRow(match('one-high'), 'violation', /differ only in colour/u)
  expectRow(match('arrow'), 'pass')
})

test('colour-alone: blank columns of a full-width block leave the threshold', () => {
  const match = (fixture) => ({
    component: 'alone-blocks',
    fixture,
    condition: 'width-1280',
    checker: 'colour-alone/distinct',
  })
  expectRow(match('bar'), 'pass')
  expectRow(match('text-colour'), 'violation', /differ only in colour/u)
  expectRow(match('bar-colour'), 'violation', /differ only in colour/u)
})

test('forced-colours: a bar border on a full-width block is enough in both palettes', () => {
  for (const palette of ['light', 'dark']) {
    expectRow(
      forced('alone-blocks', palette, 'forced-colours/distinct', {
        fixture: 'bar',
      }),
      'pass',
      /1 pair\(s\) of regions differ/u,
    )
  }
})

test('a full-width bottom divider does not stop the columns being blank', () => {
  const match = (fixture) => ({
    component: 'alone-divided',
    fixture,
    condition: 'width-1280',
    checker: 'colour-alone/distinct',
  })
  expectRow(match('bar'), 'pass')
  expectRow(match('text-colour'), 'violation', /differ only in colour/u)
  for (const palette of ['light', 'dark']) {
    expectRow(
      forced('alone-divided', palette, 'forced-colours/distinct', {
        fixture: 'bar',
      }),
      'pass',
      /1 pair\(s\) of regions differ/u,
    )
  }
})

test('focus-visible: a 2 px #005ea2 ring passes; none, #ccc, clipped and covered rings fail', () => {
  const match = (fixture) => ({
    component: 'ring',
    fixture,
    condition: 'width-1280',
    checker: 'focus-visible/ring',
  })
  expectRow(match('good'), 'pass')
  expectRow(match('none'), 'violation', /has no focus indicator/u)
  expectRow(match('pale'), 'violation', /visible on only its/u)
  const [pale] = rowsOf(probes(), match('pale'))
  assert.doesNotMatch(pale.detail, /changed on focus/u)
  expectRow(match('clipped'), 'violation', /visible on only its/u)
  expectRow(match('covered'), 'violation', /visible on only its/u)
})

test('focus ring painted over an adjacent glyph still passes ring and text contrast', () => {
  expectRow(
    {
      component: 'ring-glyph',
      condition: 'width-1280',
      checker: 'focus-visible/ring',
    },
    'pass',
  )
  expectRow(
    {
      component: 'ring-glyph',
      condition: 'width-1280',
      checker: 'text-contrast/text',
    },
    'pass',
  )
})

test('focus-visible: a link wrapped onto two lines is judged on each fragment', () => {
  const match = (fixture) => ({
    component: 'ring-wrapped',
    fixture,
    condition: 'width-1280',
    checker: 'focus-visible/ring',
  })
  expectRow(match('apart'), 'pass')
  expectRow(match('joined'), 'pass')
  expectRow(match('near'), 'pass')
  expectRow(match('rounded'), 'pass')
  expectRow(match('clipped'), 'violation', /line 2 bottom side/u)
  expectRow(match('pale'), 'violation', /visible on only its/u)
  expectRow(match('pill'), 'violation', /visible on only its/u)
})

test('text-contrast: text beside each line of a wrapped focused link is outside the ring band', () => {
  expectRow(
    {
      component: 'ring-wrapped-text',
      condition: 'width-1280',
      checker: 'text-contrast/text',
    },
    'pass',
  )
})

test('focus-visible: a ring drawn inside a button of its own colour fails', () => {
  expectRow(
    {
      component: 'ring-inside',
      fixture: 'same',
      condition: 'width-1280',
      checker: 'focus-visible/ring',
    },
    'violation',
    /visible on only its/u,
  )
})

test('focus-visible: a ring hidden by an overlay of its own colour fails', () => {
  expectRow(
    {
      component: 'ring-overlay',
      fixture: 'same',
      condition: 'width-1280',
      checker: 'focus-visible/ring',
    },
    'violation',
    /changed on focus/u,
  )
})

test('focus-visible: a pseudo-element ring over its owner of the same colour fails', () => {
  expectRow(
    {
      component: 'ring-pseudo',
      fixture: 'plus',
      condition: 'width-1280',
      checker: 'focus-visible/ring',
    },
    'violation',
    /visible on only its/u,
  )
})

test('focus ring of a translucent colour over an adjacent glyph passes ring and text contrast', () => {
  for (const checker of ['focus-visible/ring', 'text-contrast/text']) {
    expectRow(
      { component: 'ring-glyph-translucent', condition: 'width-1280', checker },
      'pass',
    )
  }
})

test('focus-visible: a translucent ring under 3:1 on the surface fails as not visible', () => {
  const match = {
    component: 'ring-pale-translucent',
    fixture: 'pale',
    condition: 'width-1280',
    checker: 'focus-visible/ring',
  }
  expectRow(match, 'violation', /visible on only its/u)
  const [row] = rowsOf(probes(), match)
  assert.doesNotMatch(row.detail, /changed on focus/u)
})

const forced = (component, palette, checker, extra = {}) => ({
  component,
  condition: `forced-colours-${palette}-width-1280`,
  checker,
  ...extra,
})

test('focus-visible: a ring over where a link revealed on focus pushed a sibling from passes; clipped and covered rings fail', () => {
  const match = (fixture) => ({
    component: 'ring-revealed',
    fixture,
    condition: 'width-1280',
    checker: 'focus-visible/ring',
  })
  // The sibling's own ring is clipped or covered too, so name the revealed link.
  const revealed =
    /> a\.r focus ring: the outline of [^;]*> a\.r is visible on only its/u
  expectRow(match('full'), 'pass')
  expectRow(match('clipped'), 'violation', revealed)
  expectRow(match('covered'), 'violation', revealed)
})

test('forced-colours: a ring over where a revealed link pushed a sibling from passes in both palettes', () => {
  for (const palette of ['light', 'dark']) {
    expectRow(
      forced('ring-revealed', palette, 'forced-colours/focus-ring', {
        fixture: 'full',
      }),
      'pass',
    )
  }
})

test('forced-colours: a ring painted over an adjacent glyph passes in both palettes', () => {
  for (const palette of ['light', 'dark']) {
    expectRow(
      forced('ring-glyph', palette, 'forced-colours/focus-ring'),
      'pass',
    )
  }
})

test('forced-colours: a ring around a wrapped link whose fragments join passes in both palettes', () => {
  for (const palette of ['light', 'dark']) {
    expectRow(
      forced('ring-wrapped', palette, 'forced-colours/focus-ring', {
        fixture: 'joined',
      }),
      'pass',
    )
  }
})

test('forced-colours: a translucent Highlight ring over a glyph passes in both palettes', () => {
  for (const palette of ['light', 'dark']) {
    expectRow(
      forced('ring-glyph-translucent', palette, 'forced-colours/focus-ring'),
      'pass',
    )
  }
})

test('forced-colours: a known-good page passes in both palettes', () => {
  for (const palette of ['light', 'dark']) {
    for (const checker of [
      'forced-colours/fields',
      'forced-colours/regions',
      'forced-colours/focus-ring',
    ]) {
      expectRow(
        forced('forced-good', palette, checker),
        'pass',
        new RegExp(`${palette} palette`, 'u'),
      )
    }
  }
})

test('forced-colours #661: a fixed dark mark on a GrayText fill is lost in the light palette', () => {
  expectRow(
    forced('forced-661', 'light', 'forced-colours/regions'),
    'violation',
    /nothing drawn in region check-mark reaches 3:1/u,
  )
})

test('forced-colours #665, #641, #728 and #817: graphics drawn with a mask or a background are lost', () => {
  for (const [component, checker] of [
    ['forced-665', /region mask-icon/u],
    ['forced-641', /region sep-line/u],
    ['forced-728', /region bar/u],
    ['forced-817', /region circle/u],
  ]) {
    expectRow(
      forced(component, 'light', 'forced-colours/regions'),
      'violation',
      checker,
    )
  }
})

test('forced-colours #1262: a ring around text is decided by the ring, even over a line behind it', () => {
  for (const palette of ['light', 'dark']) {
    expectRow(
      forced('forced-1262-ring', palette, 'forced-colours/regions'),
      'pass',
      new RegExp(`${palette} palette`, 'u'),
    )
    expectRow(
      forced('forced-1262-bare', palette, 'forced-colours/regions'),
      'violation',
      /nothing drawn in region ring reaches 3:1/u,
    )
  }
})

test('forced-colours #648: buttons told apart only by fill look the same', () => {
  for (const palette of ['light', 'dark']) {
    expectRow(
      forced('forced-648', palette, 'forced-colours/distinct'),
      'violation',
      new RegExp(
        `regions red-button and green-button look the same in the ${palette} palette`,
        'u',
      ),
    )
  }
})

test('text-contrast: opacity above an opaque background makes the text indeterminate', () => {
  expectRow(
    {
      component: 'text-fade',
      condition: 'width-1280',
      checker: 'text-contrast/text',
    },
    'indeterminate',
    /opacity below 1/u,
  )
})

test('text-contrast: a select label and a submit value are measured', () => {
  const match = (fixture) => ({
    component: 'text-controls',
    fixture,
    condition: 'width-1280',
    checker: 'text-contrast/text',
  })
  expectRow(
    match('select-pale'),
    'violation',
    /\("Pale option"\) has contrast 1\.6\d:1, needs 4\.5:1/u,
  )
  expectRow(match('select-dark'), 'pass', /3 checked/u)
  expectRow(
    match('submit-pale'),
    'violation',
    /\("Send"\) has contrast 1\.6\d:1, needs 4\.5:1/u,
  )
  expectRow(
    match('submit-default'),
    'violation',
    /\("Submit"\) has contrast 1\.6\d:1/u,
  )
  expectRow(
    match('text-value'),
    'violation',
    /\("Ada"\) has contrast 1\.6\d:1/u,
  )
  // Focusing the input with Tab selects its value; the selection highlight
  // must not leave the focused measurement undecided.
  expectRow(match('text-value-dark'), 'pass', /3 checked/u)
  expectRow(
    match('text-hint-pale'),
    'violation',
    /\("Your name"\) has contrast 1\.6\d:1/u,
  )
  expectRow(match('text-hint'), 'pass', /3 checked/u)
  expectRow(
    match('option-label-blank'),
    'violation',
    /\("Pale option"\) has contrast 1\.6\d:1/u,
  )
})

test('text-contrast: a select or button input that shows no text is not measured', () => {
  const match = (fixture) => ({
    component: 'text-controls',
    fixture,
    condition: 'width-1280',
    checker: 'text-contrast/text',
  })
  for (const fixture of [
    'select-blank',
    'select-empty',
    'button-empty',
    'submit-blank',
    'text-space-value',
    'text-space-value-bare',
    'text-space-hint',
  ]) {
    expectRow(match(fixture), 'pass', /0 checked/u)
  }
})

test('a state scopes text contrast to its element', () => {
  const match = (fixture, state) => ({
    component: 'state-text',
    fixture,
    state,
    condition: 'width-1280',
    checker: 'text-contrast/text',
  })
  expectRow(match('mixed', '-'), 'violation', /Pale text outside/u)
  expectRow(match('mixed', 'fine-part'), 'pass')
  expectRow(match('mixed', 'weak-part'), 'violation', /Pale text inside/u)
})

test('hover and focus measurements of a state stay inside its element', () => {
  const match = (state) => ({
    component: 'state-motion',
    state,
    condition: 'reduced-motion-width-1280',
    checker: 'reduced-motion/animations',
  })
  expectRow(match('-'), 'violation', /while hovering #fixture > a\.l/u)
  expectRow(match('in-part'), 'pass', /1 hovered/u)
})

test('a region outside the state element is not measured for the state', () => {
  const match = (state) => ({
    component: 'state-region',
    state,
    condition: 'width-1280',
    checker: 'non-text-contrast/regions',
  })
  expectRow(match('-'), 'violation', /region pale-mark/u)
  expectRow(match('inner-part'), 'pass', /1 checked/u)
})

test('forced-colours: same-label states told apart by a border look different', () => {
  for (const palette of ['light', 'dark']) {
    expectRow(
      forced('forced-distinct', palette, 'forced-colours/distinct'),
      'pass',
      new RegExp(`${palette} palette.*1 pair\\(s\\) of regions differ`, 'u'),
    )
  }
})

test('forced-colours: regions of different widths are compared', () => {
  for (const palette of ['light', 'dark']) {
    expectRow(
      forced('forced-widths', palette, 'forced-colours/distinct', {
        fixture: 'ruled',
      }),
      'pass',
      /1 pair\(s\) of regions differ/u,
    )
    expectRow(
      forced('forced-widths', palette, 'forced-colours/distinct', {
        fixture: 'same',
      }),
      'violation',
      /look the same/u,
    )
  }
})

test('a checkbox hidden off the page is hovered through its label', () => {
  expectRow(
    {
      component: 'label-text',
      condition: 'width-1280',
      checker: 'text-contrast/text',
    },
    'violation',
    /while hovering #fixture > input#c/u,
  )
  expectRow(
    {
      component: 'label-motion',
      condition: 'reduced-motion-width-1280',
      checker: 'reduced-motion/animations',
    },
    'violation',
    /CSS transition of color lasting 200 ms \(while hovering #fixture > input#c/u,
  )
})

test('text-contrast: a placeholder with an opacity below 1 is indeterminate', () => {
  expectRow(
    {
      component: 'text-placeholder',
      condition: 'width-1280',
      checker: 'text-contrast/text',
    },
    'indeterminate',
    /::placeholder with an opacity below 1/u,
  )
})

test('text-contrast: generated text is measured; blank generated content is not', () => {
  const match = (fixture) => ({
    component: 'text-generated',
    fixture,
    condition: 'width-1280',
    checker: 'text-contrast/text',
  })
  expectRow(match('pale'), 'violation', /span\.r::before.*contrast 1\.6\d:1/u)
  expectRow(match('dark'), 'pass', /1 checked/u)
  expectRow(match('blank'), 'pass', /0 checked/u)
})

test('text-contrast: generated text off the page or 1 by 1 px or smaller is skipped', () => {
  for (const fixture of ['off-page', 'clipped', 'above']) {
    for (const condition of both) {
      expectRow(
        {
          component: 'text-generated-hidden',
          fixture,
          condition,
          checker: 'text-contrast/text',
        },
        'pass',
        // Rest, hovered and focused each measure only the visible link text.
        /^3 checked \[3 measurement/u,
      )
    }
  }
})

test('text-contrast: generated text only partly off the page is measured', () => {
  expectRow(
    {
      component: 'text-generated-hidden',
      fixture: 'straddling',
      condition: 'width-1280',
      checker: 'text-contrast/text',
    },
    'pass',
    // Rest, hovered and focused each measure the link text and its label.
    /^6 checked \[3 measurement/u,
  )
})

test('text-contrast: hidden generated text on a disabled host is not counted as exempt', () => {
  expectRow(
    {
      component: 'text-generated-hidden',
      fixture: 'disabled',
      condition: 'width-1280',
      checker: 'text-contrast/text',
    },
    'pass',
    // Rest, hovered and focused each check the other text and exempt only the
    // link text, not its hidden label.
    /^3 checked, 3 exempt as inactive \[3 measurement/u,
  )
})

test('colour-alone: regions with different control values are indeterminate', () => {
  expectRow(
    {
      component: 'alone-values',
      condition: 'width-1280',
      checker: 'colour-alone/distinct',
    },
    'indeterminate',
    /differ in text/u,
  )
})

test('colour-alone: controls that display no text add nothing to region text', () => {
  for (const fixture of ['radios', 'ranges']) {
    const [row] = rowsOf(probes(), {
      component: 'alone-silent',
      fixture,
      condition: 'width-1280',
      checker: 'colour-alone/distinct',
    })
    assert.doesNotMatch(row.detail, /differ in text/u, row.detail)
  }
})

test('colour-alone: pseudo regions compare their generated text, not the host text', () => {
  const match = (fixture) => ({
    component: 'alone-pseudo',
    fixture,
    condition: 'width-1280',
    checker: 'colour-alone/distinct',
  })
  const [plain] = rowsOf(probes(), match('plain'))
  assert.notEqual(plain.result, 'indeterminate', plain.detail)
  assert.doesNotMatch(plain.detail, /differ in text/u)
  expectRow(match('texted'), 'indeterminate', /differ in text/u)
})

test('colour-alone: near-identical fills are never a pass', () => {
  const [row] = rowsOf(probes(), {
    component: 'alone-near',
    condition: 'width-1280',
    checker: 'colour-alone/distinct',
  })
  assert.notEqual(row.result, 'pass', row.detail)
  assert.match(row.detail, /between ink and paper|differ only in colour/u)
})

test('forced-colours: the report names each palette and its system colours', () => {
  const { palettes } = probes().report
  assert.deepEqual(Object.keys(palettes).sort(), ['dark', 'light'])
  assert.equal(palettes.light.Canvas, 'rgb(255, 255, 255)')
  assert.equal(palettes.light.CanvasText, 'rgb(0, 0, 0)')
  assert.equal(palettes.dark.Canvas, 'rgb(0, 0, 0)')
  assert.equal(palettes.dark.CanvasText, 'rgb(255, 255, 255)')
  assert.match(palettes.light.GrayText, /^rgb\(\d+, \d+, \d+\)$/u)
  assert.equal(Object.keys(palettes.light).length, 19)
  const rows = rowsOf(probes(), { family: 'forced-colours' }).filter((row) =>
    row.checker.startsWith('forced-colours/'),
  )
  assert.ok(rows.length > 0)
  for (const row of rows) {
    const name = row.condition.includes('-light-') ? 'light' : 'dark'
    assert.match(row.detail, new RegExp(`${name} palette \\(Canvas rgb`, 'u'))
  }
})

test('reduced-motion: motion only under no-preference passes; a hover transition and an endless animation fail', () => {
  const match = (fixture) => ({
    component: 'motion',
    fixture,
    condition: 'reduced-motion-width-1280',
    checker: 'reduced-motion/animations',
  })
  expectRow(match('gated'), 'pass')
  expectRow(
    match('hover'),
    'violation',
    /CSS transition of background-color lasting 200 ms \(while hovering #fixture > button\.b\)/u,
  )
  expectRow(
    match('rest'),
    'violation',
    /CSS animation spin lasting for ever \(at rest\)/u,
  )
})

test('every visual family is decided at 1280 px and 375 px, or in the conditions it names', () => {
  const seen = new Map()
  for (const row of probes().report.results) {
    if (row.checker === '-') continue
    seen.set(
      row.family,
      new Set([...(seen.get(row.family) ?? []), row.condition]),
    )
  }
  for (const family of [
    'text-contrast',
    'non-text-contrast',
    'focus-visible',
  ]) {
    assert.deepEqual([...seen.get(family)].sort(), both.slice().sort())
  }
  assert.equal(seen.get('forced-colours').size, 4)
  assert.equal(seen.get('reduced-motion').size, 2)
})

test('a forced-colours or reduced-motion condition that did not take effect is indeterminate', async () => {
  const scratch = scratchOf({
    'forced-good': PROBES['forced-good'],
    motion: PROBES.motion,
  })
  const root = join(scratch, 'fx')
  const pages = readPages(join(scratch, 'components', 'pages'))
  const { work } = planRuns(selectTargets(pages, [], root), root)
  const unapplied = CONDITIONS.map((condition) =>
    condition.palette || condition.motion
      ? { ...condition, context: {} }
      : condition,
  )
  const { results } = await runWork(work, root, unapplied)
  for (const family of ['forced-colours', 'reduced-motion']) {
    const rows = results.filter((row) => row.family === family)
    assert.ok(rows.length > 0, family)
    for (const row of rows) {
      assert.equal(row.result, 'indeterminate', JSON.stringify(row))
      assert.match(row.detail, /did not take effect/u)
    }
  }
})

test('the contrast maths follows WCAG 2.x and decodes PNG captures', () => {
  assert.equal(contrast([0, 0, 0], [255, 255, 255]), 21)
  assert.ok(Math.abs(luminance([255, 255, 255]) - 1) < 1e-9)
  assert.ok(contrast([118, 118, 118], [255, 255, 255]) > 4.5)
  assert.ok(contrast([119, 119, 119], [255, 255, 255]) < 4.5)
  const header = Buffer.alloc(13)
  header.writeUInt32BE(2, 0)
  header.writeUInt32BE(2, 4)
  header[8] = 8
  header[9] = 2
  const chunk = (kind, body) => {
    const out = Buffer.alloc(body.length + 12)
    out.writeUInt32BE(body.length, 0)
    out.write(kind, 4, 'ascii')
    body.copy(out, 8)
    return out
  }
  // Row one is unfiltered; row two uses the Sub filter.
  const raw = Buffer.from([0, 255, 0, 0, 0, 255, 0, 1, 0, 0, 255, 1, 2, 3])
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
  const image = decodePng(png)
  assert.deepEqual([image.width, image.height], [2, 2])
  assert.deepEqual([...image.data.subarray(0, 4)], [255, 0, 0, 255])
  assert.deepEqual([...image.data.subarray(4, 8)], [0, 255, 0, 255])
  assert.deepEqual([...image.data.subarray(8, 12)], [0, 0, 255, 255])
  assert.deepEqual([...image.data.subarray(12, 16)], [1, 2, 2, 255])
})
