/**
 * Maps a fixture to the CSS modules it needs, from the manifest that
 * @pathableai/styles writes to dist/css/manifest.json, and builds the page
 * that links them.
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { internalCssPath, manifestPath } from './css.mjs'

/** The parsed dist/css/manifest.json; throws if the styles package is unbuilt. */
export function readManifest() {
  return JSON.parse(readFileSync(manifestPath(), 'utf8'))
}

/** The href of a module's stylesheet as the harness serves it. */
export const moduleHref = (manifest, name) =>
  `/dist/css/${manifest.modules.find((module) => module.name === name).file}`

/**
 * The href of the internal stylesheet of the page `slug`, as the harness serves
 * it, or undefined when the styles package has none for it.
 */
export const internalHref = (slug) =>
  internalCssPath(slug) === undefined ? undefined : `/dist/internal/${slug}.css`

/** page.html with `hrefs` linked as stylesheets, in order. */
export function renderPage(hrefs) {
  const template = readFileSync(join(import.meta.dirname, 'page.html'), 'utf8')
  const links = hrefs
    .map((href) => `<link rel="stylesheet" href="${href}" />`)
    .join('\n    ')
  return template.replace('<!-- stylesheets -->', links)
}
