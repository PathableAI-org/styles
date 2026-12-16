/**
 * Inlines the USWDS icons that a compiled internal stylesheet names, so the
 * stylesheet needs no image file of the package.
 *
 *   node scripts/inline-internal-icons.mjs <file.css>...   (from
 *     packages/styles, after the sass compile in `build`)
 *
 * Sass writes each USWDS icon as `url("../img/usa-icons/<name>.svg")`, a path
 * for a file in `dist/`. In a file of `dist/internal/` it would not resolve,
 * and `./img/*` is a public export that an internal component must not add
 * files to. Each such URL becomes a `data:image/svg+xml` URI holding the icon
 * file of the installed USWDS. The build fails when any other relative URL is
 * left.
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import process from 'node:process'

import { relativeUrls } from './build-css-modules.mjs'

const iconsDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../node_modules/@uswds/uswds/dist/img/usa-icons',
)
const ICON_URL =
  /url\(\s*(["']?)\.\.\/img\/usa-icons\/([a-z0-9_-]+)\.svg\1\s*\)/gu

/** `css` with each USWDS icon URL replaced by a data URI; `read(name)` returns the icon's SVG text. */
export function inlineIcons(css, read) {
  return css.replace(
    ICON_URL,
    (_match, _quote, name) =>
      `url("data:image/svg+xml,${encodeURIComponent(read(name).trim())}")`,
  )
}

/** The relative URLs `css` still names. */
export const remainingUrls = (css) => [...relativeUrls(css)]

function main(files) {
  if (files.length === 0) {
    throw new Error('[inline-internal-icons] name the CSS files to rewrite')
  }
  for (const file of files) {
    const css = inlineIcons(readFileSync(file, 'utf8'), (name) =>
      readFileSync(resolve(iconsDir, `${name}.svg`), 'utf8'),
    )
    const left = remainingUrls(css)
    if (left.length > 0) {
      throw new Error(
        `[inline-internal-icons] ${file} still names relative URLs: ${left.join(', ')}`,
      )
    }
    writeFileSync(file, css)
    process.stdout.write(`[inline-internal-icons] ${file}\n`)
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main(process.argv.slice(2))
}
