/** Locates the compiled stylesheets through the @pathableai/styles dependency. */

import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

/**
 * The absolute path of a compiled stylesheet, resolved through the published
 * subpath `specifier` (`@pathableai/styles`, `@pathableai/styles/utilities` or
 * `@pathableai/styles/css/<file>`); `file` names it in the hint. Throws if
 * unbuilt.
 */
function distPath(file, specifier) {
  const hint = `dist/${file} is missing: run \`pnpm --filter @pathableai/styles build\` first`
  let path
  try {
    path = require.resolve(specifier)
  } catch {
    throw new Error(hint)
  }
  if (!existsSync(path)) throw new Error(hint)
  return path
}

/** The absolute path of the full stylesheet, @pathableai/styles; throws if unbuilt. */
export function stylesCssPath() {
  return distPath('styles.css', '@pathableai/styles')
}

/** The absolute path of @pathableai/styles/utilities; throws if unbuilt. */
export function utilitiesCssPath() {
  return distPath('utilities.css', '@pathableai/styles/utilities')
}

/** The absolute path of @pathableai/styles/css/<file>; throws if unbuilt. */
export function cssModulePath(file) {
  return distPath(`css/${file}`, `@pathableai/styles/css/${file}`)
}

/** The absolute path of @pathableai/styles/css/manifest.json; throws if unbuilt. */
export function manifestPath() {
  return cssModulePath('manifest.json')
}

/**
 * The installed @pathableai/styles package folder, found through its exported
 * `./package.json`; no build check.
 */
export function installedStylesRoot() {
  return dirname(require.resolve('@pathableai/styles/package.json'))
}

/**
 * The installed @pathableai/styles package folder, for serving it as an
 * application would; throws if unbuilt.
 */
export function stylesPackageRoot() {
  stylesCssPath()
  return installedStylesRoot()
}

/**
 * The absolute path of the internal stylesheet of the component page `slug`
 * (`dist/internal/<slug>.css` in the installed styles package), or undefined
 * when the package has none. An internal stylesheet has no export and is in no
 * manifest module: only a page whose styles implementation is internal has
 * one, and the harness links it beside the modules when it renders that
 * page's fixtures.
 */
export function internalCssPath(slug) {
  const path = join(installedStylesRoot(), 'dist', 'internal', `${slug}.css`)
  return existsSync(path) ? path : undefined
}
