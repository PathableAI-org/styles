/**
 * Verifies the accessibility claims a static or an interactive component page declares in its
 * `accessibility` front matter (claims-declaration.mjs): the structural
 * families here and the visual ones (claims-visual.mjs).
 *
 *   node harness/claims.mjs [--base <git ref>] [--shard <id> | --declarations-only]
 *     [<slug> | <slug>/<fixture> …]
 *
 * With no target, every static page and every interactive page that declares
 * claims runs. A static page with no declaration
 * is a declaration error, which stops the run before anything is checked.
 * Each fixture is built into a page exactly
 * as axe.mjs builds it, then checked under the conditions its families need:
 * viewport widths, 200% text, the WCAG 1.4.12 text spacing overrides, forced
 * colours in a light and a dark palette and reduced motion. A condition is
 * confirmed inside the page; one that did not take effect makes its results
 * `indeterminate`. A fixture is checked once its sprite icons have loaded, and
 * a sprite that does not load makes the results `indeterminate` too; a file
 * that does not exist stops the run with an error that names it. An axe
 * incomplete result, a condition that did not take effect and a sprite that did
 * not load are never passes, and no exception or allowlist exists. Any declaration error, removed
 * declaration, violation or indeterminate result exits 1. A JSON report is
 * written to .cache/claims-report.json (or the path in FIXTURES_CLAIMS_REPORT).
 */

import { execFileSync } from 'node:child_process'
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import process from 'node:process'

import AxeBuilder from '@axe-core/playwright'
import { readFixtures } from '@pathableai/fixtures'
import { chromium } from 'playwright'

import {
  assertStylesheetsLoaded,
  cell,
  DISABLED_RULES,
  modulePage,
  serve,
  stylesPackageDir,
} from './axe.mjs'
import {
  declarationErrors,
  enrolled,
  removedDeclarations,
} from '@pathableai/component-docs/claims-declaration'
import {
  FAMILIES,
  accessibilityProblems,
  isComponentPage,
  isStaticPublic,
  readPages,
  readPagesAt,
} from '@pathableai/component-pages'

import { cachePath, packageRoot, takeFixtures } from './fixtures-root.mjs'
import { readManifest } from './modules.mjs'
import {
  installRecorder,
  installVisual,
  isDistinctChecker,
  luminance,
  measureDistinct,
  measureItems,
  PALETTE_COLOURS,
  readPalette,
  rgbText,
  VISUAL_FAMILIES,
} from './claims-visual.mjs'

const HEIGHT = 800
const TEXT_200 = { standard: 32, fixed: 26 }
const DEFAULT_FONT_SIZES = { standard: 16, fixed: 13 }

/** What the evidence covers: one browser engine, nothing claimed about others. */
export const REPORT_SCOPE = {
  engines: ['chromium'],
  statement:
    'The checks ran in Chromium only. They claim nothing about Firefox, Safari or any other browser engine.',
}

/** The browser conditions a check can run under. */
export const CONDITIONS = [
  { id: 'width-1280', width: 1280 },
  { id: 'width-375', width: 375 },
  { id: 'width-320', width: 320 },
  { id: 'text-200-width-1280', width: 1280, fontSizes: TEXT_200 },
  { id: 'text-200-width-375', width: 375, fontSizes: TEXT_200 },
  { id: 'text-spacing-width-1280', width: 1280, spacing: true },
  { id: 'text-spacing-width-375', width: 375, spacing: true },
  ...['light', 'dark'].flatMap((palette) =>
    [1280, 375].map((width) => ({
      id: `forced-colours-${palette}-width-${width}`,
      width,
      palette,
      context: { forcedColors: 'active', colorScheme: palette },
    })),
  ),
  ...[1280, 375].map((width) => ({
    id: `reduced-motion-width-${width}`,
    width,
    motion: 'reduce',
    context: { reducedMotion: 'reduce' },
  })),
]

/**
 * The named groups of browser conditions a CI shard runs. They partition
 * CONDITIONS: every condition is in exactly one shard.
 */
export const CLAIMS_SHARDS = [
  { id: 'width-1280', conditions: ['width-1280'] },
  { id: 'width-375', conditions: ['width-375'] },
  {
    id: 'reflow-and-motion',
    conditions: [
      'width-320',
      'reduced-motion-width-1280',
      'reduced-motion-width-375',
    ],
  },
  {
    id: 'text',
    conditions: [
      'text-200-width-1280',
      'text-200-width-375',
      'text-spacing-width-1280',
      'text-spacing-width-375',
    ],
  },
  {
    id: 'forced-colours-light',
    conditions: [
      'forced-colours-light-width-1280',
      'forced-colours-light-width-375',
    ],
  },
  {
    id: 'forced-colours-dark',
    conditions: [
      'forced-colours-dark-width-1280',
      'forced-colours-dark-width-375',
    ],
  },
]

/** The WCAG 1.4.12 overrides injected after the fixture. */
export const SPACING_CSS =
  '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important } p { margin-bottom: 2em !important }'

const TEXT_CHECKS = (prefix) => [`${prefix}/clipped`, `${prefix}/overlap`]

const FORCED_CONDITIONS = CONDITIONS.filter(({ palette }) => palette).map(
  ({ id }) => id,
)

/** For each family: the conditions it runs and the checks in each. */
export const RUNS = {
  'name-role-state': ['width-1280', 'width-375'].map((condition) => ({
    condition,
    checks: ['name-role-state/axe', 'name-role-state/references'],
  })),
  keyboard: ['width-1280', 'width-375'].map((condition) => ({
    condition,
    checks: [
      'keyboard/reach',
      'keyboard/order',
      'keyboard/visible-when-focused',
    ],
  })),
  'target-size': ['width-1280', 'width-375'].map((condition) => ({
    condition,
    checks: ['target-size/minimum'],
  })),
  reflow: [{ condition: 'width-320', checks: ['reflow/page-scroll'] }],
  'text-resize': [
    {
      condition: 'text-200-width-1280',
      checks: TEXT_CHECKS('text-resize'),
    },
    {
      condition: 'text-200-width-375',
      checks: ['text-resize/page-scroll', ...TEXT_CHECKS('text-resize')],
    },
  ],
  'text-spacing': ['text-spacing-width-1280', 'text-spacing-width-375'].map(
    (condition) => ({ condition, checks: TEXT_CHECKS('text-spacing') }),
  ),
  'text-contrast': ['width-1280', 'width-375'].map((condition) => ({
    condition,
    checks: ['text-contrast/text'],
  })),
  'non-text-contrast': ['width-1280', 'width-375'].map((condition) => ({
    condition,
    checks: ['non-text-contrast/fields', 'non-text-contrast/regions'],
  })),
  'colour-alone': ['width-1280', 'width-375'].map((condition) => ({
    condition,
    checks: ['colour-alone/distinct'],
  })),
  'focus-visible': ['width-1280', 'width-375'].map((condition) => ({
    condition,
    checks: ['focus-visible/ring'],
  })),
  'forced-colours': FORCED_CONDITIONS.map((condition) => ({
    condition,
    checks: [
      'forced-colours/fields',
      'forced-colours/regions',
      'forced-colours/focus-ring',
      'forced-colours/distinct',
    ],
  })),
  'reduced-motion': [
    'reduced-motion-width-1280',
    'reduced-motion-width-375',
  ].map((condition) => ({ condition, checks: ['reduced-motion/animations'] })),
}

const WIDGET_ROLES = [
  'button',
  'link',
  'checkbox',
  'radio',
  'switch',
  'textbox',
  'searchbox',
  'combobox',
  'listbox',
  'option',
  'slider',
  'spinbutton',
  'tab',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'treeitem',
]

/** The elements the keyboard and target size families treat as interactive. */
export const INTERACTIVE_SELECTOR = [
  'a[href]',
  'button',
  'input:not([type=hidden])',
  'select',
  'textarea',
  'summary',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable=""]',
  '[contenteditable=true]',
  ...WIDGET_ROLES.map((role) => `[role="${role}"]`),
].join(', ')

/**
 * Parses `[--base <ref>] [--fixtures <dir>] [--shard <id> |
 * --declarations-only] [--affected <file> | target …]`; throws on a flag it does not know.
 * `fixtures`, `shard`, `declarationsOnly` and `affected` appear in the result only when
 * given.
 */
export function parseArgs(args) {
  const { fixtures, rest: argv } = takeFixtures(args)
  let base
  let shard
  let declarationsOnly = false
  let affected
  const targets = []
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--base') {
      base = argv[(index += 1)]
      if (!base) throw new Error('--base needs a git ref')
    } else if (arg === '--shard') {
      shard = argv[(index += 1)]
      if (!shard) throw new Error('--shard needs a shard id')
      if (!CLAIMS_SHARDS.some(({ id }) => id === shard)) {
        throw new Error(
          `unknown shard "${shard}"; the shards are ${CLAIMS_SHARDS.map(({ id }) => id).join(', ')}`,
        )
      }
    } else if (arg === '--declarations-only') {
      declarationsOnly = true
    } else if (arg === '--affected') {
      affected = argv[(index += 1)]
      if (!affected) throw new Error('--affected needs a file')
    } else if (arg.startsWith('--')) {
      throw new Error(`unknown option ${arg}`)
    } else {
      targets.push(arg)
    }
  }
  if (shard !== undefined && declarationsOnly) {
    throw new Error('--shard and --declarations-only cannot be used together')
  }
  if (affected !== undefined && targets.length > 0) {
    throw new Error('--affected cannot be combined with explicit targets')
  }
  return {
    base,
    targets,
    ...(shard === undefined ? {} : { shard }),
    ...(declarationsOnly ? { declarationsOnly } : {}),
    ...(affected === undefined ? {} : { affected }),
    ...(fixtures === undefined ? {} : { fixtures }),
  }
}

/**
 * The targets an affected-set result (claims-affected.mjs) selects: its
 * component slugs for `some`, none (every static page) for `all`. `none` is
 * valid only for a declarations-only run, which needs no component.
 */
export function affectedTargets(affected, declarationsOnly = false) {
  if (affected?.mode === 'some') {
    if (!Array.isArray(affected.components) || affected.components.length === 0)
      throw new Error('the affected set is "some" but lists no component')
    return affected.components.map(({ slug }) => slug)
  }
  if (affected?.mode === 'all') return []
  if (affected?.mode === 'none') {
    if (!declarationsOnly) {
      throw new Error(
        'the affected set is "none": only --declarations-only may run',
      )
    }
    return []
  }
  throw new Error('the affected file holds no mode of all, some or none')
}

/** Reads and checks the affected-set file named by `--affected`. */
function readAffected(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    throw new Error(`cannot read the affected set ${file}: ${error.message}`, {
      cause: error,
    })
  }
}

/**
 * The pages a run covers, as `{ page, fixtures }`: `fixtures` is a Set of
 * fixture names when a `<slug>/<fixture>` target limits the run, else null.
 * Throws for a slug or fixture that does not exist.
 */
export function selectTargets(pages, targets, root) {
  // A component static and public in styles, and any other component page
  // that declares accessibility claims, which are checked on its HTML fixtures.
  const statics = pages.filter(
    (page) =>
      isStaticPublic(page, 'styles') ||
      (isComponentPage(page) && page.data.accessibility !== undefined),
  )
  if (targets.length === 0)
    return statics.map((page) => ({ page, fixtures: null }))
  const selected = new Map()
  for (const target of targets) {
    const [slug, fixture, ...extra] = target.split('/')
    const page = statics.find((candidate) => candidate.slug === slug)
    if (!page || extra.length > 0) {
      throw new Error(
        `unknown target "${target}": no static component or enrolled interactive component "${slug}"`,
      )
    }
    const entry = selected.get(slug) ?? { page, whole: false, names: new Set() }
    selected.set(slug, entry)
    if (fixture === undefined) {
      entry.whole = true
      continue
    }
    const name = fixture.replace(/\.html$/u, '')
    if (!readFixtures(root, { folders: [slug] })[0].fixtures.has(name)) {
      throw new Error(
        `unknown target "${target}": no fixture ${slug}/${name}.html`,
      )
    }
    entry.names.add(name)
  }
  return [...selected.values()].map(({ page, whole, names }) => ({
    page,
    fixtures: whole ? null : names,
  }))
}

/** Every case of a page: each fixture, then each declared state. */
export function casesOf(page, root) {
  const fixtures = [
    ...readFixtures(root, { folders: [page.slug] })[0].fixtures.keys(),
  ].map((name) => ({
    name,
    fixture: name,
    state: null,
    selector: null,
  }))
  const states = (page.data.accessibility?.states ?? []).map((state) => ({
    name: state.id,
    fixture: state.fixture,
    state: state.id,
    selector: state.selector,
  }))
  return [...fixtures, ...states]
}

/** Whether a region is drawn at the width of a condition (no `widths`: always). */
const drawnAt = (region, condition) =>
  region.widths === undefined ||
  region.widths.includes(CONDITIONS.find(({ id }) => id === condition).width)

/** The declared regions named by `ids`, in order. */
const regionsOf = (page, ids = []) =>
  ids.map((id) =>
    page.data.accessibility.regions.find((region) => region.id === id),
  )

const baseRow = (page) => ({
  component: page.slug,
  fixture: '-',
  state: '-',
  condition: '-',
  family: '-',
  checker: '-',
})

/**
 * Turns a selection into `rows` that need no browser (not enrolled, not
 * applicable) and `work` items for the browser, each
 * `{ page, kase, family, condition, checks, focusOrder, regions }`. A `distinct`
 * group of regions makes an item with a `group` instead of a case.
 */
export function planRuns(selection, root) {
  const rows = []
  const work = []
  for (const { page, fixtures } of selection) {
    if (!enrolled(page)) {
      rows.push({
        ...baseRow(page),
        result: 'not-enrolled',
        detail: 'the page declares no accessibility claims',
      })
      continue
    }
    const cases = casesOf(page, root)
    for (const family of FAMILIES) {
      const entry = page.data.accessibility.families[family.id]
      if (entry['not-applicable'] !== undefined) {
        if (fixtures === null) {
          rows.push({
            ...baseRow(page),
            family: family.id,
            result: 'not-applicable',
            detail: entry['not-applicable'],
          })
        }
        continue
      }
      for (const name of entry.cases) {
        const kase = cases.find((candidate) => candidate.name === name)
        if (fixtures && !fixtures.has(kase.fixture)) continue
        const inFixture = regionsOf(page, entry.regions).filter(
          (region) => region.fixture === kase.fixture,
        )
        for (const run of RUNS[family.id]) {
          const regions = inFixture.filter((region) =>
            drawnAt(region, run.condition),
          )
          const checks = run.checks.filter((check) => !isDistinctChecker(check))
          if (checks.length === 0) continue
          work.push({
            page,
            kase,
            family: family.id,
            condition: run.condition,
            checks,
            focusOrder: entry['focus-order']?.[name],
            regions,
          })
        }
      }
      for (const group of entry.distinct ?? []) {
        const members = regionsOf(page, group)
        if (fixtures && !members.some((region) => fixtures.has(region.fixture)))
          continue
        const names = [...new Set(members.map((region) => region.fixture))]
        for (const run of RUNS[family.id]) {
          if (!members.every((region) => drawnAt(region, run.condition)))
            continue
          for (const check of run.checks.filter(isDistinctChecker)) {
            work.push({
              page,
              kase: {
                name: group.join('+'),
                fixture: names.join('+'),
                state: null,
                selector: null,
              },
              family: family.id,
              condition: run.condition,
              checks: [check],
              group: members,
            })
          }
        }
      }
    }
  }
  return { rows, work }
}

/** The failing results (violations and indeterminate ones) of a run. */
export const problemsOf = (results) =>
  results.filter(
    ({ result }) => result === 'violation' || result === 'indeterminate',
  )

/** Counts of each result kind in a run. */
export function countResults(results) {
  const counts = {}
  for (const { result } of results) counts[result] = (counts[result] ?? 0) + 1
  return counts
}

/** A Markdown job summary of the run: counts, then one row per failure. */
export function renderSummary(report) {
  const counts = countResults(report.results)
  const count = (kind) => counts[kind] ?? 0
  const lines = [
    '## Accessibility claims',
    '',
    `${report.results.length} result(s): ${count('pass')} pass, ${count('violation')} violation(s), ${count('indeterminate')} indeterminate, ${count('not-applicable')} not applicable, ${count('not-enrolled')} not enrolled.`,
  ]
  if (report.affected) {
    const { mode, reason, components } = report.affected
    lines.push(
      '',
      mode === 'all'
        ? `Every enrolled component ran: ${cell(reason)}.`
        : mode === 'none'
          ? 'No enrolled component is affected; only declarations were checked.'
          : `Affected components: ${components.map(({ slug, reasons }) => `${slug} (${cell(reasons.join('; '))})`).join(', ')}.`,
    )
  }
  const errors = [...report.declarationErrors, ...report.removed]
  const problems = problemsOf(report.results)
  if (errors.length > 0) {
    lines.push('', ...errors.map((error) => `- ${cell(error)}`))
  }
  if (problems.length > 0) {
    lines.push(
      '',
      'An indeterminate result fails the run: the claim is undecided.',
      '',
      '| Component | Fixture | State | Condition | Family | Checker | Result | Detail |',
      '| --------- | ------- | ----- | --------- | ------ | ------- | ------ | ------ |',
    )
    for (const row of problems) {
      lines.push(
        `| ${[row.component, row.fixture, row.state, row.condition, row.family, row.checker, row.result, row.detail].map(cell).join(' | ')} |`,
      )
    }
  }
  return `${lines.join('\n')}\n`
}

/**
 * Helpers the in-page checks share, installed as window.__claims after each
 * navigation. Runs in the browser; it uses nothing from this module.
 */
function installHelpers(interactiveSelector) {
  const claims = {}
  claims.sequence = []
  claims.visible = []
  claims.rendered = (el) => el.checkVisibility({ visibilityProperty: true })
  // The nearest element from `el` up that has a box: `el` itself unless it is
  // `display: contents`; null when none is left.
  claims.boxOf = (el) => {
    let box = el
    while (box && getComputedStyle(box).display === 'contents')
      box = box.parentElement
    return box
  }
  // Whether the text directly inside `el` is painted. A `display: contents`
  // element has no box of its own (it reports 0 × 0 and is not rendered), so
  // it never hides its text: decide from the nearest ancestor that has a box.
  // Visibility is inherited and a child can set it back to visible, so it is
  // read on `el` itself, never on that box.
  claims.textShown = (el) => {
    const box = claims.boxOf(el)
    return (
      Boolean(box) &&
      box.checkVisibility() &&
      getComputedStyle(el).visibility === 'visible'
    )
  }
  // Whether the text directly inside `el` is painted, not only laid out:
  // shown as `claims.textShown` decides, not in the closed body of a `details`
  // (outside its first `summary`), and not in a `content-visibility: hidden`
  // box (as `hidden="until-found"` sets), found from the nearest ancestor that
  // has a box. Chromium still reports client rectangles for such text.
  claims.textPainted = (el) => {
    if (!claims.textShown(el)) return false
    const box = claims.boxOf(el)
    if (getComputedStyle(box).contentVisibility === 'hidden') return false
    for (let node = el; node; node = node.parentElement) {
      if (
        node.localName === 'details' &&
        !node.open &&
        !node.querySelector(':scope > summary')?.contains(el)
      )
        return false
    }
    return true
  }
  claims.path = (el) => {
    const parts = []
    for (
      let node = el;
      node && node.id !== 'fixture' && node !== document.body;
      node = node.parentElement
    ) {
      let part = node.localName
      if (node.id) part += `#${node.id}`
      else if (node.classList.length)
        part += `.${[...node.classList].join('.')}`
      parts.unshift(part)
    }
    return ['#fixture', ...parts].join(' > ')
  }
  claims.scope = (selector) => {
    const root = document.getElementById('fixture')
    return selector ? root.querySelector(selector) : root
  }
  claims.all = (scope) => [scope, ...scope.querySelectorAll('*')]
  claims.interactive = (root) =>
    claims
      .all(root)
      .filter(
        (el) =>
          el.matches(interactiveSelector) &&
          !el.matches(':disabled') &&
          !el.closest('[inert]') &&
          claims.rendered(el),
      )
  claims.textNodes = (root) => {
    const found = []
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.textContent.trim() !== '') found.push(node)
    }
    return found
  }
  claims.tiny = (el) => {
    const rect = el.getBoundingClientRect()
    return rect.width <= 1 && rect.height <= 1
  }
  // A box with no size (an empty element, or `display: contents`) is never
  // off the page, so its descendants are still checked.
  claims.onPage = (el) => {
    const rect = el.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) return true
    return rect.right + window.scrollX > 0 && rect.bottom + window.scrollY > 0
  }
  claims.offPage = (el) => {
    for (
      let node = el;
      node && node.id !== 'fixture';
      node = node.parentElement
    )
      if (!claims.onPage(node)) return true
    return false
  }
  claims.visibleWhenFocused = (el) => {
    for (const candidate of [el, ...(el.labels ?? [])]) {
      const rect = candidate.getBoundingClientRect()
      if (
        rect.width <= 1 ||
        rect.height <= 1 ||
        rect.left < -0.5 ||
        rect.top < -0.5 ||
        rect.right > window.innerWidth + 0.5 ||
        rect.bottom > window.innerHeight + 0.5
      )
        continue
      for (const part of candidate.getClientRects()) {
        if (part.width <= 1 || part.height <= 1) continue
        const hit = document.elementFromPoint(
          part.left + part.width / 2,
          part.top + part.height / 2,
        )
        if (hit && (el.contains(hit) || candidate.contains(hit))) return null
      }
    }
    return `${claims.path(el)} has no visible box inside the viewport while it has focus`
  }
  window.__claims = claims
}

/** In page: the Tab step; records the focused element when it is in #fixture. */
function tabStep() {
  const claims = window.__claims
  const el = document.activeElement
  if (!el || !document.getElementById('fixture').contains(el)) return 'outside'
  if (claims.sequence.includes(el)) return 'repeat'
  claims.sequence.push(el)
  claims.visible.push(claims.visibleWhenFocused(el))
  return 'recorded'
}

const REFERENCE_ATTRIBUTES = {
  for: ['label', 'output'],
  'aria-labelledby': null,
  'aria-describedby': null,
  'aria-controls': null,
  'aria-owns': null,
  'aria-activedescendant': null,
  'aria-details': null,
  'aria-errormessage': null,
  headers: ['td', 'th'],
  list: ['input'],
}

/** In page: every IDREF in scope names an element of the page. */
function referencesCheck({ selector, attributes }) {
  const claims = window.__claims
  const scope = claims.scope(selector)
  const failures = []
  let checked = 0
  for (const el of claims.all(scope)) {
    for (const [attribute, tags] of Object.entries(attributes)) {
      const value = el.getAttribute(attribute)
      if (value === null || (tags && !tags.includes(el.localName))) continue
      for (const id of value.split(/\s+/u).filter(Boolean)) {
        checked += 1
        if (!document.getElementById(id)) {
          failures.push(
            `${claims.path(el)} ${attribute}="${id}" names no element in the page`,
          )
        }
      }
    }
  }
  return { checked, failures }
}

/** In page: the page does not scroll sideways. */
function pageScrollCheck() {
  const claims = window.__claims
  const root = document.scrollingElement
  if (root.scrollWidth <= root.clientWidth) return { checked: 1, failures: [] }
  const contained = (el) => {
    for (let node = el.parentElement; node; node = node.parentElement) {
      if (node.id === 'fixture') return false
      if (/auto|scroll|hidden|clip/u.test(getComputedStyle(node).overflowX))
        return true
    }
    return false
  }
  // A right margin widens the page too: a full-width element with one
  // scrolls it sideways (#716).
  const reach = (el) =>
    Math.max(
      el.getBoundingClientRect().right +
        Math.max(parseFloat(getComputedStyle(el).marginRight) || 0, 0),
      el.getBoundingClientRect().left + el.scrollWidth,
    )
  const wide = [...document.querySelectorAll('#fixture *')].filter(
    (el) =>
      claims.rendered(el) &&
      reach(el) > root.clientWidth + 0.5 &&
      !contained(el),
  )
  const offenders = wide
    .filter((el) => !wide.some((other) => other !== el && el.contains(other)))
    .slice(0, 3)
    .map((el) => `${claims.path(el)} reaches ${Math.round(reach(el))} px`)
  return {
    checked: 1,
    failures: [
      `the page scrolls sideways: scrollWidth ${root.scrollWidth} px is wider than clientWidth ${root.clientWidth} px${offenders.length ? `; ${offenders.join('; ')}` : ''}`,
    ],
  }
}

/** In page: no element in scope that hides overflow loses its text. */
function clippedCheck(selector) {
  const claims = window.__claims
  const failures = []
  let checked = 0
  for (const el of claims.all(claims.scope(selector))) {
    const style = getComputedStyle(el)
    const hidesX = /hidden|clip/u.test(style.overflowX)
    const hidesY = /hidden|clip/u.test(style.overflowY)
    if (!hidesX && !hidesY) continue
    if (!claims.rendered(el) || claims.tiny(el) || claims.offPage(el)) continue
    if (claims.textNodes(el).length === 0) continue
    checked += 1
    if (
      (hidesX && el.scrollWidth > el.clientWidth + 1) ||
      (hidesY && el.scrollHeight > el.clientHeight + 1)
    ) {
      failures.push(
        `${claims.path(el)} clips its text: content ${el.scrollWidth} × ${el.scrollHeight} px in a box of ${el.clientWidth} × ${el.clientHeight} px`,
      )
    }
  }
  return { checked, failures }
}

/** In page: no two text runs of different elements overlap. */
function overlapCheck(selector) {
  const claims = window.__claims
  const runs = []
  for (const node of claims.textNodes(claims.scope(selector))) {
    const owner = node.parentElement
    if (!claims.textPainted(owner)) continue
    let hidden = false
    for (let el = owner; el && el.id !== 'fixture'; el = el.parentElement) {
      if (getComputedStyle(el).display === 'contents') continue
      if (claims.tiny(el)) hidden = true
    }
    if (hidden || claims.offPage(owner)) continue
    const style = getComputedStyle(owner)
    // The line box, but never less than the font's em box: a line height
    // pinned below the font size draws its glyphs over the next line.
    const lineHeight = Math.max(
      parseFloat(style.lineHeight),
      parseFloat(style.fontSize),
    )
    const range = document.createRange()
    range.selectNodeContents(node)
    for (const client of range.getClientRects()) {
      if (client.width <= 0 || client.height <= 0) continue
      // Clamp the font's content area to that height L: an L smaller than
      // the rect leaves (h - L) / 2 above and below it.
      const inset =
        lineHeight < client.height ? (client.height - lineHeight) / 2 : 0
      const rect = {
        left: client.left,
        right: client.right,
        top: client.top + inset,
        bottom: client.bottom - inset,
      }
      runs.push({ owner, rect })
    }
  }
  const failures = []
  const reported = new Set()
  for (let i = 0; i < runs.length; i += 1) {
    for (let j = i + 1; j < runs.length; j += 1) {
      const a = runs[i]
      const b = runs[j]
      if (a.owner === b.owner || a.owner.contains(b.owner)) continue
      if (b.owner.contains(a.owner)) continue
      const x =
        Math.min(a.rect.right, b.rect.right) -
        Math.max(a.rect.left, b.rect.left)
      const y =
        Math.min(a.rect.bottom, b.rect.bottom) -
        Math.max(a.rect.top, b.rect.top)
      const key = `${i}:${a.owner.localName}:${b.owner.localName}`
      if (x > 1 && y > 1 && !reported.has(key)) {
        reported.add(key)
        failures.push(
          `text of ${claims.path(a.owner)} overlaps text of ${claims.path(b.owner)} by ${Math.round(x)} × ${Math.round(y)} px`,
        )
      }
    }
  }
  return { checked: runs.length, failures }
}

/** In page: the keyboard reaches every interactive element in scope. */
function reachCheck(selector) {
  const claims = window.__claims
  const targets = claims.interactive(claims.scope(selector))
  const reached = (el) => {
    if (claims.sequence.includes(el)) return true
    if (el.localName !== 'input' || el.type !== 'radio' || !el.name)
      return false
    return [...document.getElementsByName(el.name)].some(
      (other) =>
        other.type === 'radio' &&
        other.form === el.form &&
        claims.sequence.includes(other),
    )
  }
  return {
    checked: targets.length,
    failures: targets
      .filter((el) => !reached(el))
      .map((el) => `${claims.path(el)} is not reached by the Tab key`),
  }
}

/** In page: focus order matches the declared order, or the document order. */
function orderCheck({ selector, order }) {
  const claims = window.__claims
  const scope = claims.scope(selector)
  const stops = claims.sequence.filter((el) => scope.contains(el))
  const failures = []
  if (order) {
    if (stops.length !== order.length) {
      failures.push(
        `focus visits ${stops.length} element(s) in scope, the declared focus-order lists ${order.length}`,
      )
    } else {
      stops.forEach((el, index) => {
        let matches
        try {
          matches = el.matches(order[index])
        } catch {
          matches = false
        }
        if (!matches) {
          failures.push(
            `focus stop ${index + 1} is ${claims.path(el)}, which does not match the declared "${order[index]}"`,
          )
        }
      })
    }
  } else {
    for (let i = 1; i < stops.length; i += 1) {
      if (!(stops[i - 1].compareDocumentPosition(stops[i]) & 4)) {
        failures.push(
          `${claims.path(stops[i])} takes focus after ${claims.path(stops[i - 1])} but comes before it in the document`,
        )
      }
    }
  }
  return { checked: stops.length, failures }
}

/** In page: each element in scope that took focus was visible while it had it. */
function visibleCheck(selector) {
  const claims = window.__claims
  const scope = claims.scope(selector)
  const failures = []
  let checked = 0
  claims.sequence.forEach((el, index) => {
    if (!scope.contains(el)) return
    checked += 1
    if (claims.visible[index]) failures.push(claims.visible[index])
  })
  return { checked, failures }
}

/** In page: every interactive element in scope is at least 24 × 24 px or spaced. */
function targetSizeCheck(selector) {
  const claims = window.__claims
  const box = (el) => {
    let best = el.getBoundingClientRect()
    for (const label of el.labels ?? []) {
      const rect = label.getBoundingClientRect()
      if (rect.width * rect.height > best.width * best.height) best = rect
    }
    return best
  }
  const small = (rect) => rect.width < 23.99 || rect.height < 23.99
  const centre = (rect) => ({
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  })
  const inlineLink = (el) => {
    if (el.localName !== 'a' || getComputedStyle(el).display !== 'inline')
      return false
    let block = el.parentElement
    while (block && getComputedStyle(block).display === 'inline')
      block = block.parentElement
    return (
      block !== null &&
      claims.textNodes(block).some((node) => !node.parentElement.closest('a'))
    )
  }
  const circleHitsBox = (c, rect) => {
    const dx = Math.max(rect.left - c.x, 0, c.x - rect.right)
    const dy = Math.max(rect.top - c.y, 0, c.y - rect.bottom)
    return dx * dx + dy * dy < 144
  }
  const all = claims
    .interactive(document.body)
    .filter((el) => !claims.offPage(el))
    .map((el) => ({ el, rect: box(el) }))
  const undersized = all.filter(({ rect }) => small(rect))
  const inScope = new Set(claims.interactive(claims.scope(selector)))
  const failures = []
  let checked = 0
  for (const target of all) {
    if (!inScope.has(target.el)) continue
    checked += 1
    if (!small(target.rect) || inlineLink(target.el)) continue
    const here = centre(target.rect)
    const others = all.filter((other) => other !== target)
    const crowded =
      others.some((other) => circleHitsBox(here, other.rect)) ||
      undersized.some((other) => {
        if (other === target) return false
        const there = centre(other.rect)
        return Math.hypot(there.x - here.x, there.y - here.y) < 24
      })
    if (crowded) {
      failures.push(
        `${claims.path(target.el)} is ${Math.round(target.rect.width)} × ${Math.round(target.rect.height)} px, under 24 × 24 px, and a 24 px circle on it meets another target`,
      )
    }
  }
  return { checked, failures }
}

/** In page: the text spacing overrides took effect on every text element in scope. */
function spacingEffect(selector) {
  const claims = window.__claims
  const problems = []
  for (const el of claims.all(claims.scope(selector))) {
    if (!claims.textShown(el)) continue
    const hasOwnText = [...el.childNodes].some(
      (node) => node.nodeType === 3 && node.textContent.trim() !== '',
    )
    if (!hasOwnText) continue
    const style = getComputedStyle(el)
    const size = parseFloat(style.fontSize)
    const near = (value, expected) => Math.abs(value - expected) <= 0.5
    if (
      !near(parseFloat(style.letterSpacing), 0.12 * size) ||
      !near(parseFloat(style.wordSpacing), 0.16 * size) ||
      !near(parseFloat(style.lineHeight), 1.5 * size)
    ) {
      problems.push(
        `${claims.path(el)} has letter-spacing ${style.letterSpacing}, word-spacing ${style.wordSpacing}, line-height ${style.lineHeight} at ${style.fontSize}`,
      )
    }
  }
  for (const el of claims.all(claims.scope(selector))) {
    if (el.localName !== 'p' || !claims.rendered(el)) continue
    const style = getComputedStyle(el)
    const size = parseFloat(style.fontSize)
    if (Math.abs(parseFloat(style.marginBottom) - 2 * size) > 0.5) {
      problems.push(
        `${claims.path(el)} has margin-bottom ${style.marginBottom} at ${style.fontSize}, not 2 × its font size`,
      )
    }
  }
  return problems
}

/** In page: the font size of each text element of the fixture, by position. */
function fontSizes() {
  return [...document.querySelectorAll('#fixture *')].map((el) =>
    parseFloat(getComputedStyle(el).fontSize),
  )
}

/**
 * In page: every element in scope whose own text is shown has at least 1.99
 * times its font size at the default size; `base` is fontSizes() then.
 */
function fontEffect({ selector, base }) {
  const claims = window.__claims
  const positions = new Map(
    [...document.querySelectorAll('#fixture *')].map((el, index) => [
      el,
      index,
    ]),
  )
  const problems = []
  for (const el of claims.all(claims.scope(selector))) {
    if (!positions.has(el) || !claims.textShown(el)) continue
    const hasOwnText = [...el.childNodes].some(
      (node) => node.nodeType === 3 && node.textContent.trim() !== '',
    )
    if (!hasOwnText) continue
    const before = base[positions.get(el)]
    const now = parseFloat(getComputedStyle(el).fontSize)
    if (now < 1.99 * before) {
      problems.push(
        `${claims.path(el)} has font size ${now}px, ${before}px at the default size`,
      )
    }
  }
  return problems
}

/** The first few failures of a check as one detail text. */
const summarize = (failures) =>
  failures.length > 5
    ? `${failures.slice(0, 5).join('; ')}; and ${failures.length - 5} more`
    : failures.join('; ')

/** Turns an in-page `{ checked, failures }` into a result and detail. */
const decide = ({ checked, failures }) =>
  failures.length > 0
    ? { result: 'violation', detail: summarize(failures) }
    : { result: 'pass', detail: `${checked} checked` }

/** Runs axe over the scope and decides the name-role-state/axe check. */
async function axeCheck(page, { kase }, context) {
  await page.evaluate((selector) => {
    window.__claims.scope(selector).setAttribute('data-claims-scope', '')
  }, kase.selector)
  const axe = await new AxeBuilder({ page })
    .include('[data-claims-scope]')
    .withTags(['wcag412', 'wcag131'])
    .disableRules(DISABLED_RULES)
    .analyze()
  context.axe = axe.testEngine.version
  await page.evaluate(() => {
    document
      .querySelector('[data-claims-scope]')
      .removeAttribute('data-claims-scope')
  })
  const describe = (rule) =>
    `axe ${rule.id}: ${rule.help} (${rule.nodes.map((node) => node.target.join(' ')).join(', ')})`
  if (axe.violations.length > 0) {
    return {
      result: 'violation',
      detail: summarize(axe.violations.map(describe)),
    }
  }
  if (axe.incomplete.length > 0) {
    return {
      result: 'indeterminate',
      detail: `axe could not decide: ${summarize(axe.incomplete.map(describe))}`,
    }
  }
  return { result: 'pass', detail: `${axe.passes.length} axe rule(s) passed` }
}

/** The check functions by checker id; each is `(page, item, context)`. */
const CHECK_FUNCTIONS = {
  'name-role-state/axe': axeCheck,
  'name-role-state/references': async (page, { kase }) =>
    decide(
      await page.evaluate(referencesCheck, {
        selector: kase.selector,
        attributes: REFERENCE_ATTRIBUTES,
      }),
    ),
  'keyboard/reach': async (page, { kase }) =>
    decide(await page.evaluate(reachCheck, kase.selector)),
  'keyboard/order': async (page, { kase, focusOrder }) =>
    decide(
      await page.evaluate(orderCheck, {
        selector: kase.selector,
        order: focusOrder ?? null,
      }),
    ),
  'keyboard/visible-when-focused': async (page, { kase }) =>
    decide(await page.evaluate(visibleCheck, kase.selector)),
  'target-size/minimum': async (page, { kase }) =>
    decide(await page.evaluate(targetSizeCheck, kase.selector)),
  'reflow/page-scroll': async (page) =>
    decide(await page.evaluate(pageScrollCheck)),
  'text-resize/page-scroll': async (page) =>
    decide(await page.evaluate(pageScrollCheck)),
  'text-resize/clipped': async (page, { kase }) =>
    decide(await page.evaluate(clippedCheck, kase.selector)),
  'text-resize/overlap': async (page, { kase }) =>
    decide(await page.evaluate(overlapCheck, kase.selector)),
  'text-spacing/clipped': async (page, { kase }) =>
    decide(await page.evaluate(clippedCheck, kase.selector)),
  'text-spacing/overlap': async (page, { kase }) =>
    decide(await page.evaluate(overlapCheck, kase.selector)),
}

/** Presses Tab through the page once, recording focus in window.__claims. */
async function recordTabSequence(page) {
  const total = await page.evaluate(
    () => window.__claims.interactive(document.body).length,
  )
  await page.evaluate(() => {
    document.activeElement?.blur()
  })
  let entered = false
  for (let press = 0; press < total + 5; press += 1) {
    await page.keyboard.press('Tab')
    const step = await page.evaluate(tabStep)
    if (step === 'repeat' || (step === 'outside' && entered)) break
    if (step === 'recorded') entered = true
  }
}

/** The package version of a dependency, from its package.json. */
function packageVersion(name) {
  const require = createRequire(import.meta.url)
  return require(`${name}/package.json`).version
}

/** How long a sprite may take to load before its fixture is indeterminate. */
const SPRITE_TIMEOUT = 10_000

/**
 * In page: writes the fixture into the page and waits for every external
 * sprite its `<use>` elements draw. Resolves to why a sprite is not there, one
 * reason for each sprite, or to an empty list.
 */
async function writeFixture(main, { markup, timeout }) {
  main.innerHTML = markup
  const outcomes = [...main.querySelectorAll('use')]
    .filter((use) => /^[^#]/u.test(use.href.baseVal))
    .map(
      (use) =>
        new Promise((resolve) => {
          const sprite = use.href.baseVal.replace(/#.*$/su, '')
          // Chromium fires `load` on a `<use>` once its external content is
          // there to draw. A request that never ends fires neither event.
          use.addEventListener('load', () => resolve(null))
          use.addEventListener('error', () =>
            resolve(`the sprite ${sprite} failed to load`),
          )
          setTimeout(
            () =>
              resolve(
                `the sprite ${sprite} did not load within ${timeout / 1000} s`,
              ),
            timeout,
          )
        }),
    )
  return [...new Set(await Promise.all(outcomes))].filter(Boolean)
}

/**
 * Loads one fixture into a fresh page of the context under the condition.
 * Returns why the fixture cannot be measured, or null.
 */
async function loadFixture(env, condition, slug, name, visual = false) {
  const { page, cdp, state, manifest, root } = env
  const html = readFixtures(root, { folders: [slug] })[0].fixtures.get(
    name,
  ).source
  const { names, page: pageHtml } = modulePage(html, manifest, slug)
  state.html = pageHtml
  if (condition.fontSizes) {
    await cdp.send('Page.setFontSizes', { fontSizes: DEFAULT_FONT_SIZES })
  }
  // The pointer from the last fixture must not hover the next one.
  if (visual) await page.mouse.move(-1, -1)
  await page.goto('http://fixtures.test/')
  await assertStylesheetsLoaded(
    page,
    names.length,
    `${slug}/${name} (${condition.id})`,
  )
  if (visual) await page.evaluate(installRecorder)
  const absent = await page
    .locator('#fixture')
    .evaluate(writeFixture, { markup: html, timeout: SPRITE_TIMEOUT })
  if (condition.spacing) {
    await page.evaluate((css) => {
      document.body.insertAdjacentHTML(
        'beforeend',
        `<style id="claims-spacing">${css}</style>`,
      )
    }, SPACING_CSS)
  }
  await page.evaluate(() => document.fonts.ready)
  if (condition.fontSizes) {
    // Chromium applies Page.setFontSizes to the loaded page, so the sizes at
    // the default font size are measured first, then the text doubled.
    state.baseFontSizes = await page.evaluate(fontSizes)
    await cdp.send('Page.setFontSizes', { fontSizes: condition.fontSizes })
    await page.evaluate(() => document.fonts.ready)
  }
  await page.evaluate(installHelpers, INTERACTIVE_SELECTOR)
  if (visual) await page.evaluate(installVisual)
  return absent.length > 0 ? absent.join('; ') : null
}

/**
 * Why the condition did not take effect on the loaded page, or null. A
 * confirmed forced-colours palette is recorded in `palettes` by name, as its
 * system colours.
 */
async function conditionFailure(page, condition, palettes) {
  const width = await page.evaluate(() => window.innerWidth)
  if (width !== condition.width) {
    return `the viewport is ${width} px wide, not ${condition.width} px`
  }
  if (condition.palette || condition.motion) {
    const read = await page.evaluate(readPalette, PALETTE_COLOURS)
    if (condition.motion && !read.reduced) {
      return 'prefers-reduced-motion: reduce does not match, so reduced motion did not take effect'
    }
    if (condition.palette) {
      if (!read.active) {
        return 'forced-colors: active does not match, so forced colours did not take effect'
      }
      if (!read.colours.Canvas || !read.colours.CanvasText) {
        return 'the system colours Canvas and CanvasText cannot be read'
      }
      const lighter =
        luminance(read.colours.Canvas) > luminance(read.colours.CanvasText)
      if (lighter !== (condition.palette === 'light')) {
        return `Canvas is ${lighter ? 'lighter' : 'darker'} than CanvasText, so the palette is not the ${condition.palette} one`
      }
      palettes[condition.palette] = read.colours
    }
  }
  if (condition.fontSizes) {
    const size = await page.evaluate(
      () => getComputedStyle(document.documentElement).fontSize,
    )
    if (size !== '32px') {
      return `the root font size is ${size}, not 32px: the fixture pins it, so 200% text did not take effect`
    }
  }
  return null
}

/** A result row for one checker of one work item. */
const resultRow = (condition, item, checker, result, detail) => ({
  component: item.page.slug,
  fixture: item.kase.fixture,
  state: item.kase.state ?? '-',
  condition: condition.id,
  family: item.family,
  checker,
  result,
  detail,
})

/** The palettes as `{ name: { systemColour: 'rgb(…)' } }` for the report. */
const paletteReport = (palettes) =>
  Object.fromEntries(
    Object.entries(palettes).map(([name, colours]) => [
      name,
      Object.fromEntries(
        Object.entries(colours).map(([colour, value]) => [
          colour,
          rgbText(value),
        ]),
      ),
    ]),
  )

/**
 * Runs the work items in one browser; returns `{ results, tools, palettes }`.
 * Each item is `{ page, kase, family, condition, checks, focusOrder, regions }`
 * from planRuns. `conditions` are the definitions an item's condition names;
 * a test passes one whose emulation is not applied to see it reported
 * `indeterminate`.
 */
export async function runWork(work, root, conditions = CONDITIONS) {
  const tools = {
    node: process.version,
    playwright: packageVersion('playwright'),
    chromium: null,
    axe: null,
  }
  const results = []
  const palettes = {}
  if (work.length === 0) return { results, tools, palettes: {} }
  const manifest = readManifest()
  const missing = new Set()
  const browser = await chromium.launch()
  const context = {}
  tools.chromium = browser.version()
  try {
    for (const condition of conditions) {
      const items = work.filter((item) => item.condition === condition.id)
      if (items.length === 0) continue
      const browserContext = await browser.newContext({
        viewport: { width: condition.width, height: HEIGHT },
        ...condition.context,
      })
      const state = { html: '' }
      await serve(browserContext, stylesPackageDir(), missing, state)
      const page = await browserContext.newPage()
      const cdp = await browserContext.newCDPSession(page)
      const env = { page, cdp, state, manifest, root }
      const palette = () =>
        condition.palette && palettes[condition.palette]
          ? { name: condition.palette, colours: palettes[condition.palette] }
          : null
      const groups = new Map()
      for (const item of items.filter((candidate) => !candidate.group)) {
        const key = `${item.page.slug}/${item.kase.fixture}`
        groups.set(key, [...(groups.get(key) ?? []), item])
      }
      for (const group of groups.values()) {
        const { page: component, kase } = group[0]
        const visual = group.some((item) =>
          VISUAL_FAMILIES.includes(item.family),
        )
        const absent = await loadFixture(
          env,
          condition,
          component.slug,
          kase.fixture,
          visual,
        )
        const failure =
          absent ?? (await conditionFailure(page, condition, palettes))
        const tabbed = group.some((item) => item.family === 'keyboard')
        if (!failure && tabbed) await recordTabSequence(page)
        const measurable = []
        for (const item of group) {
          const row = (checker, result, detail) =>
            results.push(resultRow(condition, item, checker, result, detail))
          const scopeMissing =
            item.kase.selector &&
            (await page.evaluate(
              (selector) => !window.__claims.scope(selector),
              item.kase.selector,
            ))
          const spacing =
            !failure && !scopeMissing && condition.spacing
              ? await page.evaluate(spacingEffect, item.kase.selector)
              : []
          const unscaled =
            !failure && !scopeMissing && condition.fontSizes
              ? await page.evaluate(fontEffect, {
                  selector: item.kase.selector,
                  base: state.baseFontSizes,
                })
              : []
          const undecided =
            failure ??
            (scopeMissing
              ? `the selector "${item.kase.selector}" matches no element in the rendered fixture`
              : null) ??
            (spacing.length > 0
              ? `the text spacing overrides did not take effect: ${summarize(spacing)}`
              : null) ??
            (unscaled.length > 0
              ? `200% text did not take effect: ${summarize(unscaled)}`
              : null)
          if (undecided) {
            for (const checker of item.checks)
              row(checker, 'indeterminate', undecided)
          } else if (VISUAL_FAMILIES.includes(item.family)) {
            measurable.push(item)
          } else {
            for (const checker of item.checks) {
              const outcome = await CHECK_FUNCTIONS[checker](
                page,
                item,
                context,
              )
              row(checker, outcome.result, outcome.detail)
            }
          }
        }
        if (measurable.length > 0) {
          const outcomes = await measureItems({
            page,
            cdp,
            condition,
            items: measurable,
            palette: palette(),
          })
          for (const { item, checker, result, detail } of outcomes) {
            results.push(resultRow(condition, item, checker, result, detail))
          }
        }
      }
      const distinct = items.filter((item) => item.group)
      if (distinct.length > 0) {
        const load = async (slug, fixture) => {
          const absent = await loadFixture(env, condition, slug, fixture, true)
          return absent ?? conditionFailure(page, condition, palettes)
        }
        const outcomes = await measureDistinct({
          page,
          cdp,
          condition,
          items: distinct,
          palette,
          load,
        })
        for (const { item, checker, result, detail } of outcomes) {
          results.push(resultRow(condition, item, checker, result, detail))
        }
      }
      await browserContext.close()
    }
  } finally {
    await browser.close()
  }
  if (missing.size > 0) {
    throw new Error(
      `the stylesheet requested files that do not exist: ${[...missing].sort().join(', ')}`,
    )
  }
  tools.axe = context.axe ?? null
  return { results, tools, palettes: paletteReport(palettes) }
}

/** The git work tree root that holds a components folder. */
const repoRootOf = (dir) =>
  execFileSync('git', ['rev-parse', '--show-toplevel'], {
    cwd: dir,
    encoding: 'utf8',
  }).trim()

async function main(argv) {
  const {
    base,
    targets: given,
    shard,
    declarationsOnly,
    affected: affectedFile,
    fixtures,
  } = parseArgs(argv)
  const affected =
    affectedFile === undefined ? null : readAffected(affectedFile)
  const targets =
    affected === null ? given : affectedTargets(affected, declarationsOnly)
  const shardIds = shard
    ? CLAIMS_SHARDS.find(({ id }) => id === shard).conditions
    : null
  const conditions = shardIds
    ? CONDITIONS.filter(({ id }) => shardIds.includes(id))
    : declarationsOnly
      ? []
      : CONDITIONS
  // The only place CLAIMS_COMPONENTS_ROOT is read: it names the pages folder.
  const override = process.env.CLAIMS_COMPONENTS_ROOT
  const dir = override === undefined ? undefined : resolve(override)
  const pages = readPages(dir)
  const selection = selectTargets(pages, targets, fixtures)
  const errors = [
    ...pages.flatMap((page) =>
      accessibilityProblems(page, { depth: 'presence' }).map(
        (problem) => `${problem.file}: ${problem.message}`,
      ),
    ),
    ...pages.flatMap((page) =>
      declarationErrors(page, { fixturesRoot: fixtures }),
    ),
  ]
  const removed = base
    ? removedDeclarations(
        readPagesAt(base, repoRootOf(dir ?? packageRoot)),
        pages,
      )
    : []
  const report = {
    scope: REPORT_SCOPE,
    tools: null,
    conditions,
    palettes: {},
    shard: declarationsOnly ? 'declarations' : (shard ?? null),
    base: base ?? null,
    targets,
    affected,
    declarationErrors: errors,
    removed,
    results: [],
  }
  if (errors.length > 0 || declarationsOnly) {
    report.tools = { node: process.version }
  } else {
    const { rows, work } = planRuns(selection, fixtures)
    const run = await runWork(work, fixtures, conditions)
    report.tools = run.tools
    report.palettes = run.palettes
    report.results = [...rows, ...run.results]
  }
  const reportPath = resolve(
    process.env.FIXTURES_CLAIMS_REPORT ?? cachePath('claims-report.json'),
  )
  mkdirSync(dirname(reportPath), { recursive: true })
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`)

  for (const error of [...errors, ...removed]) {
    process.stderr.write(`[fixtures:claims] ${error}\n`)
  }
  for (const row of problemsOf(report.results)) {
    const where = [row.component, row.fixture, row.state]
      .filter((part) => part !== '-')
      .join('/')
    process.stderr.write(
      `[fixtures:claims] ${where} (${row.condition}) ${row.checker}: ${row.result}: ${row.detail}\n`,
    )
  }
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, renderSummary(report))
  const counts = countResults(report.results)
  const count = (kind) => counts[kind] ?? 0
  process.stdout.write(
    `[fixtures:claims] ${report.results.length} result(s): ${count('pass')} pass, ${count('violation')} violation(s), ${count('indeterminate')} indeterminate, ${count('not-applicable')} not applicable, ${count('not-enrolled')} not enrolled; ${errors.length} declaration error(s), ${removed.length} removed declaration(s); ${base ? `compared with ${base}` : 'no --base: removed declarations were not compared'}; report: ${reportPath}\n`,
  )
  if (
    errors.length > 0 ||
    removed.length > 0 ||
    problemsOf(report.results).length > 0
  )
    process.exitCode = 1
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`[fixtures:claims] ${error.stack ?? error.message}\n`)
    process.exitCode = 1
  })
}
