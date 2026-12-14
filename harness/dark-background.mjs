/**
 * Sweeps every fixture inside `pathable-dark-background` and runs axe's
 * color-contrast rule, at a desktop and a phone viewport.
 *
 *   node harness/dark-background.mjs [folder …]    default: every component folder
 *
 * Each fixture's markup is wrapped in `<div class="pathable-dark-background">`
 * and the page links the CSS modules the wrapped markup needs, so the dark
 * module is loaded. Text on a light surface nested in the container, such as
 * a card, a table or a bg-white block, must keep the colour it has outside
 * it (components/entry-point.md, "The dark background"). A color-contrast violation fails the
 * run unless RECORDED_FINDINGS lists it with the deviation that records it;
 * a recorded finding that no longer occurs fails too, so the list cannot go
 * stale. A color-contrast result axe cannot decide is listed, and fails the
 * run likewise unless recorded.
 */

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import process from 'node:process'
import { parseArgs } from 'node:util'

import AxeBuilder from '@axe-core/playwright'
import { readFixtures } from '@pathableai/fixtures'
import { chromium } from 'playwright'

import {
  ORIGIN,
  VIEWPORTS,
  assertStylesheetsLoaded,
  modulePage,
  serve,
  stylesPackageDir,
} from './axe.mjs'
import { cachePath, fixturesRoot } from './fixtures-root.mjs'
import { readManifest } from './modules.mjs'

/**
 * The findings the sweep may report, each recorded by DEV-120 as its known
 * limit (packages/styles/DEVIATIONS.md). They are text that sets its own dark
 * colour, or no colour a light surface would reset, directly on the dark
 * container, and two cases where axe cannot decide the background:
 *
 * - checkbox and radio labels placed directly on the dark surface, and the
 *   labels of checked tiles, whose translucent tint shows the dark container
 *   through it; outline and unstyled buttons, side navigation,
 *   table captions and the cells of a stacked table, the footer's return-to-top
 *   link, and the colour utilities (`text-primary`, `text-ink`, `text-base-dark`
 *   and the others) with the inline elements (`code`, `span`, `s`, `sub`, `sup`) and bare `p` they colour;
 * - a fixed-height or line-height demonstration box (utilities-height-and-width,
 *   tokens-typesetting-line-height), whose background axe cannot determine.
 *
 * Each entry is `{ folder, html, deviation }`: the fixture folder, the opening
 * tag of the failing node (whitespace collapsed, at most 100 characters) and
 * the DEV id. An entry that matches no finding fails the run, so the list
 * cannot go stale. A finding that the base CSS did not have is fixed in the
 * CSS, never recorded here: every finding below also fails on the base CSS,
 * except for the `a` outline button and the `span` of a colour-utility
 * paragraph, which are new elements with the same cause (the base CSS drew
 * their text pale or white only through USWDS's `a` and `span` rules).
 */
const DEV = 'DEV-120'
const record = (folder, ...fragments) =>
  fragments.map((html) => ({ folder, html, deviation: DEV }))

export const RECORDED_FINDINGS = [
  ...record(
    'button',
    '<button type="button" class="pathable-button pathable-button--outline">',
    '<button type="button" class="pathable-button pathable-button--unstyled">',
  ),
  ...record(
    'button-group',
    '<a href="/intake/household" class="pathable-button pathable-button--outline">',
    '<button type="button" class="pathable-button pathable-button--outline width-auto" aria-pressed="fals',
    '<button type="button" class="pathable-button pathable-button--outline" aria-pressed="false">',
    '<button type="button" class="pathable-button pathable-button--outline">',
  ),
  ...record(
    'checkbox',
    '<label class="pathable-checkbox__label" for="checkbox-checked-child-care">',
    '<label class="pathable-checkbox__label" for="checkbox-checked-interview-clothing">',
    '<label class="pathable-checkbox__label" for="checkbox-checked-transportation">',
    '<label class="pathable-checkbox__label" for="checkbox-default-child-care">',
    '<label class="pathable-checkbox__label" for="checkbox-default-interview-clothing">',
    '<label class="pathable-checkbox__label" for="checkbox-default-transportation">',
    '<label class="pathable-checkbox__label" for="checkbox-indeterminate-all">',
    '<label class="pathable-checkbox__label" for="checkbox-indeterminate-identification">',
    '<label class="pathable-checkbox__label" for="checkbox-indeterminate-income">',
    '<label class="pathable-checkbox__label" for="checkbox-tile-states-documents">',
    '<label class="pathable-checkbox__label" for="checkbox-tile-text">',
  ),
  ...record('footer', '<a href="#">'),
  ...record(
    'form',
    '<label class="pathable-radio__label" for="form-default-contact-email">',
    '<label class="pathable-radio__label" for="form-default-contact-phone">',
  ),
  ...record('prose', '<caption>'),
  ...record(
    'radio',
    '<label class="pathable-radio__label" for="radio-checked-education">',
    '<label class="pathable-radio__label" for="radio-checked-job-search">',
    '<label class="pathable-radio__label" for="radio-checked-training">',
    '<label class="pathable-radio__label" for="radio-default-email">',
    '<label class="pathable-radio__label" for="radio-default-phone">',
    '<label class="pathable-radio__label" for="radio-default-text">',
    '<label class="pathable-radio__label" for="radio-tile-standard">',
    '<label class="pathable-radio__label" for="radio-yes-no-no">',
    '<label class="pathable-radio__label" for="radio-yes-no-yes">',
  ),
  ...record(
    'side-navigation',
    '<a href="/account/accessibility">',
    '<a href="/account/notifications" class="pathable-current" aria-current="page">',
    '<a href="/account/notifications">',
    '<a href="/account/privacy">',
    '<a href="/account/profile" class="pathable-current" aria-current="page">',
    '<a href="/account/profile">',
    '<a href="/help" class="pathable-current" aria-current="page">',
    '<a href="/help">',
    '<a href="/help/accessibility">',
    '<a href="/help/applications" class="pathable-current">',
    '<a href="/help/applications">',
    '<a href="/help/applications/documents" class="pathable-current">',
    '<a href="/help/applications/documents">',
    '<a href="/help/applications/documents/accepted-formats" class="pathable-current" aria-current="page"',
    '<a href="/help/applications/documents/accepted-formats">',
    '<a href="/help/applications/documents/upload">',
    '<a href="/help/applications/start">',
    '<a href="/pathways" class="pathable-current" aria-current="page">',
    '<a href="/pathways">',
    '<a href="/pathways/healthcare" class="pathable-current">',
    '<a href="/pathways/healthcare">',
    '<a href="/pathways/healthcare/certified-nursing-assistant">',
    '<a href="/pathways/healthcare/medical-billing">',
    '<a href="/pathways/healthcare/patient-care-technician" class="pathable-current" aria-current="page">',
    '<a href="/pathways/healthcare/patient-care-technician">',
    '<a href="/pathways/logistics">',
  ),
  ...record(
    'table',
    '<caption>',
    '<td data-label="Case worker">',
    '<td data-label="Next appointment">',
    '<td data-label="Status">',
    '<th data-label="Participant" scope="row">',
  ),
  ...record(
    'tag',
    '<h2 class="font-family-heading text-normal text-ink">',
    '<h3 class="font-family-heading text-normal text-ink">',
  ),
  ...record('tokens-opacity', '<code>', '<span class="text-ink">'),
  ...record(
    'tokens-typesetting-line-height',
    '<p class="font-body-sm line-height-body-1 measure-3 margin-y-2">',
  ),
  ...record(
    'utilities-border',
    '<p class="border border-base-dark text-primary margin-0 padding-2">',
    '<p class="border-1px border-primary radius-lg text-primary margin-0 padding-2">',
    '<p class="border-1px border-primary radius-md text-primary margin-0 padding-2">',
    '<p class="border-1px border-primary radius-pill text-primary margin-0 padding-y-1 padding-x-3">',
    '<p class="border-1px border-primary radius-sm text-primary margin-0 padding-2">',
    '<p class="border-1px tablet:border-2px border-primary radius-0 tablet:radius-lg text-primary margin-',
    '<p class="border-2px border-dashed border-primary text-primary margin-0 padding-2">',
    '<p class="border-2px border-dotted border-primary text-primary margin-0 padding-2">',
    '<p class="border-2px border-primary mobile-lg:border-accent-cool-dark tablet:border-primary desktop:',
    '<p class="border-2px border-solid border-primary text-primary margin-0 padding-2">',
    '<p class="border-bottom border-bottom-width-05 border-secondary text-primary margin-0 padding-2">',
    '<p class="border-bottom-2px border-primary text-primary margin-0 padding-2">',
    '<p class="border-left-05 border-accent-cool-dark text-primary margin-0 padding-2">',
    '<p class="border-top-1 border-secondary text-primary margin-0 padding-2">',
    '<p class="border-width-2px border-solid border-primary text-primary margin-0 padding-2">',
  ),
  ...record(
    'utilities-color',
    '<p class="text-base-dark margin-0 padding-1">',
    '<p class="text-primary margin-0 padding-1">',
    '<p class="text-primary-vivid margin-0 padding-1">',
    '<p class="text-secondary-dark margin-0 padding-1">',
  ),
  ...record(
    'utilities-font-size-and-family',
    '<p class="font-body-2xl text-primary margin-0">',
    '<p class="font-body-2xs text-primary margin-0">',
    '<p class="font-body-3xl text-primary margin-0">',
    '<p class="font-body-3xs text-primary margin-0">',
    '<p class="font-body-lg text-primary margin-0">',
    '<p class="font-body-md text-primary margin-0">',
    '<p class="font-body-sm desktop:font-body-lg text-primary margin-0">',
    '<p class="font-body-sm text-primary margin-0">',
    '<p class="font-body-xl text-primary margin-0">',
    '<p class="font-body-xs text-primary margin-0">',
    '<p class="font-family-alt font-body-lg text-primary margin-0">',
    '<p class="font-family-body font-body-lg text-primary margin-0">',
    '<p class="font-family-code font-body-lg text-primary margin-0">',
    '<p class="font-family-heading font-body-lg text-primary margin-0">',
    '<p class="font-family-ui font-body-lg text-primary margin-0">',
    '<p class="font-heading-xl text-primary margin-0">',
    '<p class="font-ui-2xs text-base-dark margin-0">',
  ),
  ...record('utilities-height-and-width', '<p>'),
  ...record(
    'utilities-outline',
    '<p class="outline-05 outline-primary text-primary margin-1 padding-2">',
    '<p class="outline-1px outline-primary text-primary margin-1 padding-2">',
    '<p class="outline-2px outline-accent-cool-dark text-primary margin-1 padding-2">',
    '<p class="outline-2px outline-error-dark text-primary margin-1 padding-2">',
    '<p class="outline-2px outline-primary text-primary margin-1 padding-2">',
    '<p class="outline-2px outline-secondary-dark text-primary margin-1 padding-2">',
  ),
  ...record(
    'utilities-paragraph-styles',
    '<p class="line-height-body-3 text-primary measure-4 margin-bottom-2">',
    '<p class="line-height-body-5 text-primary measure-4 margin-bottom-2">',
    '<p class="line-height-body-6 text-primary measure-4 margin-0">',
    '<p class="measure-1 desktop:measure-4 line-height-body-4 tablet:line-height-body-6 text-primary marg',
    '<p class="measure-1 text-primary margin-bottom-2">',
    '<p class="measure-4 text-primary margin-0">',
    '<p class="text-center text-primary margin-0">',
    '<p class="text-indent-2 text-primary measure-4 margin-bottom-2">',
    '<p class="text-indent-neg-2 padding-left-2 text-primary measure-4 margin-0">',
    '<p class="text-left text-primary margin-0">',
    '<p class="text-right text-primary margin-0">',
  ),
  ...record(
    'utilities-text-styles',
    '<p class="text-bold text-primary margin-0">',
    '<p class="text-light text-primary margin-0">',
    '<p class="text-lowercase text-primary margin-0">',
    '<p class="text-ls-3 text-primary margin-0">',
    '<p class="text-ls-neg-1 text-primary margin-0">',
    '<p class="text-no-underline text-primary margin-0">',
    '<p class="text-normal mobile-lg:text-semibold tablet:text-normal desktop:text-bold text-primary marg',
    '<p class="text-normal text-primary margin-0">',
    '<p class="text-primary margin-0">',
    '<p class="text-semibold text-primary margin-0">',
    '<p class="text-uppercase text-bold text-ls-2 text-primary-vivid margin-0">',
    '<pre class="text-pre-wrap font-family-body text-primary margin-0">',
    '<s class="text-strike">',
    '<span class="text-bold">',
    '<span class="text-italic">',
    '<span class="text-no-wrap">',
    '<sub class="text-sub">',
    '<sup class="text-super">',
  ),
]

/** The markup a fixture is checked as: inside the dark container. */
export const wrapInDarkBackground = (html) =>
  `<div class="pathable-dark-background">\n${html}\n</div>`

/**
 * The nodes of axe's color-contrast result as `{ kind, target, html, summary }`,
 * violations and results axe could not decide ("incomplete") alike.
 */
export function contrastFindings(axeResults) {
  const nodes = (rules, kind) =>
    rules
      .filter((rule) => rule.id === 'color-contrast')
      .flatMap((rule) =>
        rule.nodes.map((node) => ({
          kind,
          target: node.target.join(' '),
          html: node.html,
          summary: (node.failureSummary ?? '').replace(/\s+/gu, ' ').trim(),
        })),
      )
  return [
    ...nodes(axeResults.violations ?? [], 'violation'),
    ...nodes(axeResults.incomplete ?? [], 'incomplete'),
  ]
}

/** Whitespace collapsed, as the records are written. */
const squash = (text) => text.replace(/\s+/gu, ' ')

const isRecorded = (entry, run, finding) =>
  entry.folder === run.fixture.split('/')[0] &&
  squash(finding.html).includes(entry.html)

/**
 * Splits findings into those no entry of `recorded` covers (`unrecorded`) and
 * the entries that covered nothing in any run (`stale`). `runs` is a list of
 * `{ fixture, viewport, findings }`.
 */
export function classify(runs, recorded) {
  const used = new Set()
  const unrecorded = []
  for (const run of runs) {
    for (const finding of run.findings) {
      const covering = recorded.flatMap((entry, index) =>
        isRecorded(entry, run, finding) ? [index] : [],
      )
      if (covering.length === 0) unrecorded.push({ ...run, finding })
      for (const index of covering) used.add(index)
    }
  }
  const stale = recorded.filter((_, index) => !used.has(index))
  return { unrecorded, stale }
}

export async function runSweep(named, root = fixturesRoot) {
  const records = readFixtures(root, { folders: named })
  const folders = records.map(({ folder }) => folder)
  const packageDir = stylesPackageDir()
  const manifest = readManifest()
  const missing = new Set()
  const browser = await chromium.launch()
  const runs = []
  try {
    for (const viewport of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
      })
      const state = { html: '' }
      await serve(context, packageDir, missing, state)
      const page = await context.newPage()
      for (const { folder, fixtures } of records) {
        for (const [name, { source }] of fixtures) {
          const file = `${name}.html`
          const html = wrapInDarkBackground(source)
          const { names, page: pageHtml } = modulePage(html, manifest)
          state.html = pageHtml
          await page.goto(`${ORIGIN}/`)
          await assertStylesheetsLoaded(
            page,
            names.length,
            `${folder}/${file} (${viewport.name})`,
          )
          await page.locator('#fixture').evaluate((main, markup) => {
            main.innerHTML = markup
          }, html)
          await page.evaluate(() => document.fonts.ready)
          const axe = await new AxeBuilder({ page })
            .withRules(['color-contrast'])
            .analyze()
          runs.push({
            fixture: `${folder}/${file}`,
            viewport: viewport.name,
            findings: contrastFindings(axe),
          })
        }
      }
      await context.close()
    }
  } finally {
    await browser.close()
  }
  if (missing.size > 0) {
    throw new Error(
      `the stylesheet requested files that do not exist: ${[...missing].sort().join(', ')}`,
    )
  }
  return { folders, runs }
}

async function main(argv) {
  const { positionals } = parseArgs({ args: argv, allowPositionals: true })
  const named = positionals
    .flatMap((arg) => arg.split(/[\s,]+/u))
    .filter(Boolean)
  const report = await runSweep(named.length > 0 ? named : undefined)
  const { folders } = report
  const all = argv.length === 0
  const { unrecorded, stale } = classify(
    report.runs,
    // With a folder filter, an entry for another folder cannot be judged.
    all
      ? RECORDED_FINDINGS
      : RECORDED_FINDINGS.filter((entry) => folders.includes(entry.folder)),
  )
  const reportPath = resolve(
    process.env.FIXTURES_DARK_REPORT ??
      cachePath('dark-background-report.json'),
  )
  mkdirSync(dirname(reportPath), { recursive: true })
  writeFileSync(
    reportPath,
    `${JSON.stringify({ ...report, unrecorded, stale }, null, 2)}\n`,
  )
  for (const { fixture, viewport, finding } of unrecorded) {
    process.stderr.write(
      `[fixtures:dark-background] ${fixture} (${viewport}): ${finding.kind} color-contrast\n    ${finding.target}: ${finding.html}\n      ${finding.summary}\n`,
    )
  }
  for (const entry of stale) {
    process.stderr.write(
      `[fixtures:dark-background] recorded finding no longer occurs, remove it: ${entry.folder} ${JSON.stringify(entry.html)} ${entry.deviation}\n`,
    )
  }
  process.stdout.write(
    `[fixtures:dark-background] ${report.runs.length} run(s) over ${folders.length} folder(s); ${unrecorded.length} unrecorded finding(s), ${stale.length} stale record(s); report: ${reportPath}\n`,
  )
  if (unrecorded.length > 0 || stale.length > 0) process.exitCode = 1
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(
      `[fixtures:dark-background] ${error.stack ?? error.message}\n`,
    )
    process.exitCode = 1
  })
}
