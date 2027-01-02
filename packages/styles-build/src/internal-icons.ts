/**
 * Inlines the USWDS icons that a compiled internal stylesheet names, so the
 * stylesheet needs no image file of the package.
 *
 * Sass writes each USWDS icon as `url("../img/usa-icons/<name>.svg")`, a path
 * for a file in `dist/`. In a file of `dist/internal/` it would not resolve,
 * and `./img/*` is a public export that an internal component must not add
 * files to. Each such URL becomes a `data:image/svg+xml` URI holding the icon
 * file of the installed USWDS. The build fails when any other relative URL is
 * left.
 */

import { relativeUrls } from './css-reader.ts'

const ICON_URL =
  /url\(\s*(["']?)\.\.\/img\/usa-icons\/([a-z0-9_-]+)\.svg\1\s*\)/gu

/** The names of the USWDS icons `css` names, each once. */
export const iconNames = (css: string): Array<string> => [
  ...new Set(Array.from(css.matchAll(ICON_URL), (match) => match[2] ?? '')),
]

/**
 * `css` with each USWDS icon URL replaced by a data URI. `read(name)` returns
 * the icon's SVG text; an icon it has no text for keeps its URL, which
 * `remainingUrls` then finds.
 */
export function inlineIcons(
  css: string,
  read: (name: string) => string | undefined,
): string {
  return css.replace(
    ICON_URL,
    (match: string, _quote: string, name: string) => {
      const svg = read(name)
      return svg === undefined
        ? match
        : `url("data:image/svg+xml,${encodeURIComponent(svg.trim())}")`
    },
  )
}

/** The relative URLs `css` still names. */
export const remainingUrls = (css: string): Array<string> => [
  ...relativeUrls(css),
]
