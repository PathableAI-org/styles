/**
 * The reference accordion: a harness-only implementation of the accordion's
 * toggle behaviour, rendered with the accordion's built CSS. It ships in no
 * package. It stands in for a plain-JavaScript target and stays afterwards as
 * a self-test of the harness.
 *
 * The markup is the harness's own minimal accordion until the canonical
 * accordion fixtures exist; the styles accordion work replaces it with them.
 */

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)

/** The accordion's built CSS, read from the @pathableai/styles build. */
export function accordionCss() {
  const root = dirname(require.resolve('@pathableai/styles/package.json'))
  const file = join(root, 'dist', 'internal', 'accordion.css')
  try {
    return readFileSync(file, 'utf8')
  } catch (error) {
    throw new Error(
      `the reference accordion needs the built CSS at ${file}; run pnpm --filter @pathableai/styles build first`,
      { cause: error },
    )
  }
}

/**
 * A configuration of the reference accordion.
 *
 * @typedef {{
 *   panels?: number,
 *   open?: number[],
 *   multiple?: boolean,
 * }} AccordionOptions
 */

/**
 * The markup of an accordion with `panels` sections, named "Section 1" to
 * "Section <panels>". `open` lists the 1-based sections that start expanded;
 * a single-open accordion (`multiple` false) takes at most one.
 *
 * @param {AccordionOptions} [options]
 */
export function accordionMarkup({
  panels = 3,
  open = [],
  multiple = false,
} = {}) {
  if (!Number.isInteger(panels) || panels < 1) {
    throw new Error(`an accordion needs at least one panel, got ${panels}`)
  }
  for (const section of open) {
    if (!Number.isInteger(section) || section < 1 || section > panels) {
      throw new Error(
        `the open section ${section} is not one of 1 to ${panels}`,
      )
    }
  }
  if (!multiple && new Set(open).size > 1) {
    throw new Error(
      'a single-open accordion starts with at most one open panel',
    )
  }
  const sections = []
  for (let section = 1; section <= panels; section += 1) {
    const expanded = open.includes(section)
    const id = `reference-accordion-panel-${section}`
    sections.push(
      [
        '<h3 class="pathable-accordion__heading">',
        `<button type="button" class="pathable-accordion__button" aria-expanded="${expanded}" aria-controls="${id}">Section ${section}</button>`,
        '</h3>',
        `<div id="${id}" class="pathable-accordion__panel"${expanded ? '' : ' hidden'}>`,
        `<p>The content of section ${section}.</p>`,
        '</div>',
      ].join(''),
    )
  }
  const mode = multiple ? ' data-allow-multiple' : ''
  return `<div class="pathable-accordion"${mode}>${sections.join('')}</div>`
}

/**
 * The reference toggle behaviour, run in the page. Pressing a button (by
 * pointer, or by Enter or Space, which a native button turns into a click)
 * flips its aria-expanded value and shows or hides the panel it names in
 * aria-controls. In a single-open accordion, expanding a panel collapses
 * every other panel.
 *
 * Playwright serializes this function into the page, so it uses nothing from
 * this module.
 */
function behaviour() {
  for (const accordion of document.querySelectorAll('.pathable-accordion')) {
    const multiple = accordion.hasAttribute('data-allow-multiple')
    const buttons = [...accordion.querySelectorAll('button[aria-controls]')]
    const panelOf = (button) =>
      document.getElementById(button.getAttribute('aria-controls'))
    const set = (button, expanded) => {
      button.setAttribute('aria-expanded', String(expanded))
      panelOf(button).hidden = !expanded
    }
    for (const button of buttons) {
      button.addEventListener('click', () => {
        const expanded = button.getAttribute('aria-expanded') !== 'true'
        if (expanded && !multiple) {
          for (const other of buttons) {
            if (other !== button) set(other, false)
          }
        }
        set(button, expanded)
      })
    }
  }
}

/**
 * Renders the reference accordion in `page`: a whole document with the
 * accordion's built CSS, the markup and the reference behaviour.
 *
 * @param {any} page A Playwright page.
 * @param {AccordionOptions} [options]
 */
export async function renderReferenceAccordion(page, options) {
  const html = [
    '<!doctype html>',
    '<html lang="en">',
    '<head><meta charset="utf-8"><title>Reference accordion</title>',
    `<style>${accordionCss()}</style>`,
    '</head>',
    `<body><main>${accordionMarkup(options)}</main></body>`,
    '</html>',
  ].join('')
  await page.setContent(html)
  await page.evaluate(behaviour)
}
