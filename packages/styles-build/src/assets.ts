/** Which images and fonts the styles package ships beside its CSS. */

import { isAbsolute, normalize, relative, resolve, sep } from 'node:path'

import { Result, Schema } from 'effect'

/** A stylesheet URL leads out of the USWDS folder it is copied from. */
export class UnsafeAssetPath extends Schema.TaggedError<UnsafeAssetPath>()(
  'UnsafeAssetPath',
  { kind: Schema.Literals(['image', 'font']), url: Schema.String },
) {
  override get message(): string {
    const step = this.kind === 'image' ? 'copy-icons' : 'copy-fonts'
    return `[${step}] Unsafe stylesheet ${this.kind} path: ${this.url}`
  }
}

/**
 * The images copied whether or not the CSS names them. The icon sprite is not
 * referenced from CSS: components point an inline `<use href>` at it, so it
 * ships with the stylesheet's other images. The fixtures' card, collection and
 * footer examples use `hero.jpg` as their sample image, so it ships too.
 */
export const ALWAYS_COPIED_IMAGES: ReadonlyArray<string> = [
  'sprite.svg',
  'hero.jpg',
]

/**
 * The Fontsource files copied to `fonts/`: the latin subset of each weight a
 * font is used at. Fontsource names a file
 * `{fontname}-{subset}-{weight}-normal.woff2`.
 */
export const FONT_MAPPINGS = [
  {
    package: '@fontsource/fredoka',
    sourceFile: 'fredoka-latin-400-normal.woff2',
    destFile: 'fredoka/Fredoka-Regular.woff2',
  },
  {
    package: '@fontsource/nunito',
    sourceFile: 'nunito-latin-400-normal.woff2',
    destFile: 'nunito/Nunito-Regular.woff2',
  },
  {
    package: '@fontsource/nunito',
    sourceFile: 'nunito-latin-600-normal.woff2',
    destFile: 'nunito/Nunito-SemiBold.woff2',
  },
  {
    package: '@fontsource/poppins',
    sourceFile: 'poppins-latin-700-normal.woff2',
    destFile: 'poppins/Poppins-Bold.woff2',
  },
  {
    package: '@fontsource/montserrat',
    sourceFile: 'montserrat-latin-700-normal.woff2',
    destFile: 'montserrat/Montserrat-Bold.woff2',
  },
] as const

const URL_PATTERN = /url\(\s*(['"]?)(.*?)\1\s*\)/gu

/**
 * The paths, relative to `sourceRoot`, of the URLs in `css` that start with
 * `prefix`; `base` is the part of the URL that stands for `sourceRoot`.
 */
const pathsUnder = (
  css: string,
  {
    kind,
    prefix,
    base,
    sourceRoot,
  }: {
    readonly kind: 'image' | 'font'
    readonly prefix: string
    readonly base: string
    readonly sourceRoot: string
  },
): Result.Result<Set<string>, UnsafeAssetPath> => {
  const paths = new Set<string>()
  for (const match of css.matchAll(URL_PATTERN)) {
    const url = (match[2] ?? '').trim().split(/[?#]/u, 1)[0] ?? ''
    if (!url.startsWith(prefix)) continue

    const assetPath = normalize(url.slice(base.length))
    const sourceRelativePath = relative(
      sourceRoot,
      resolve(sourceRoot, assetPath),
    )
    if (
      isAbsolute(assetPath) ||
      sourceRelativePath === '' ||
      sourceRelativePath === '..' ||
      sourceRelativePath.startsWith(`..${sep}`) ||
      isAbsolute(sourceRelativePath)
    ) {
      return Result.fail(new UnsafeAssetPath({ kind, url }))
    }
    paths.add(assetPath)
  }
  return Result.succeed(paths)
}

/** The images `css` names, relative to the USWDS image folder `sourceRoot`. */
export const imagePaths = (css: string, sourceRoot: string) =>
  pathsUnder(css, {
    kind: 'image',
    prefix: '../img/',
    base: '../img/',
    sourceRoot,
  })

/** The Roboto Mono files `css` names, relative to the USWDS font folder `sourceRoot`. */
export const fontPaths = (css: string, sourceRoot: string) =>
  pathsUnder(css, {
    kind: 'font',
    prefix: '../fonts/roboto-mono/',
    base: '../fonts/',
    sourceRoot,
  })
