/**
 * The CSS build of `@pathableai/styles`: writes `dist/`, `img/` and `fonts/`
 * from the SCSS, and removes the generated `components/`, which a later step
 * of the package's `build` writes.
 */

import {
  Console,
  Effect,
  FileSystem,
  Path,
  Runtime,
  Schema,
  type PlatformError,
} from 'effect'
import postcss from 'postcss'

import {
  ALWAYS_COPIED_IMAGES,
  FONT_MAPPINGS,
  fontPaths,
  imagePaths,
} from './assets.ts'
import {
  assertAllForwarded,
  assertCoverage,
  assertSegmentsMatchBundle,
  componentsCompile,
  layerChildren,
  manifestText,
  moduleFile,
  nodesCss,
  pathableClasses,
  planModules,
  resolveEmptySegments,
  rewriteAssetUrls,
  segmentIds,
  splitSegments,
  wrapperNames,
} from './css-modules.ts'
import { relativeUrls } from './css-reader.ts'
import { iconNames, inlineIcons, remainingUrls } from './internal-icons.ts'
import { Sass, SassFailed } from './sass.ts'
import {
  FileOperationFailed,
  FileUnreadable,
  readText,
  StylesPackage,
} from './styles-package.ts'
import { stripFile, stripUsaSelectors } from './usa-selectors.ts'

/** Sass failed on a bundle; it has printed why. */
export class BundleCompileFailed extends Schema.TaggedError<BundleCompileFailed>()(
  'BundleCompileFailed',
  { input: Schema.String, exitCode: Schema.Number },
) {
  readonly [Runtime.errorReported] = false

  /** The build exits with the code `sass` exited with. */
  get [Runtime.errorExitCode](): number {
    return this.exitCode
  }
}

/** A step reads the compiled bundle, and there is none. */
export class StylesheetNotFound extends Schema.TaggedError<StylesheetNotFound>()(
  'StylesheetNotFound',
  { step: Schema.Literals(['copy-icons', 'copy-fonts']), path: Schema.String },
) {
  override get message(): string {
    return `[${this.step}] Compiled stylesheet not found: ${this.path}`
  }
}

/** USWDS lacks an image the CSS or the package needs. */
export class MissingImages extends Schema.TaggedError<MissingImages>()(
  'MissingImages',
  { paths: Schema.Array(Schema.String) },
) {
  override get message(): string {
    return `[copy-icons] Missing ${this.paths.length} USWDS source image(s):\n${this.paths.join('\n')}`
  }
}

/** A font the package ships is not installed. */
export class MissingFonts extends Schema.TaggedError<MissingFonts>()(
  'MissingFonts',
  { paths: Schema.Array(Schema.String) },
) {
  override get message(): string {
    return `[copy-fonts] Missing ${this.paths.length} source font(s):\n${this.paths.join('\n')}`
  }
}

/** The package has no internal stylesheet to rewrite. */
export class NoInternalStylesheet extends Schema.TaggedError<NoInternalStylesheet>()(
  'NoInternalStylesheet',
  {},
) {
  override get message(): string {
    return '[inline-internal-icons] name the CSS files to rewrite'
  }
}

/** An internal stylesheet names a file it cannot resolve from its folder. */
export class RelativeUrlsLeft extends Schema.TaggedError<RelativeUrlsLeft>()(
  'RelativeUrlsLeft',
  { file: Schema.String, urls: Schema.Array(Schema.String) },
) {
  override get message(): string {
    return `[inline-internal-icons] ${this.file} still names relative URLs: ${this.urls.join(', ')}`
  }
}

/** The compiled markers are not the segments of pathable-all.scss. */
export class SegmentIdsMismatch extends Schema.TaggedError<SegmentIdsMismatch>()(
  'SegmentIdsMismatch',
  {},
) {
  override get message(): string {
    return 'compiled segments do not match pathable-all.scss'
  }
}

/** A CSS module names an image USWDS does not have. */
export class MissingModuleImage extends Schema.TaggedError<MissingModuleImage>()(
  'MissingModuleImage',
  { module: Schema.String, url: Schema.String },
) {
  override get message(): string {
    return `${this.module}.css references ${this.url}, which does not exist in USWDS`
  }
}

/** A CSS module names a relative URL that is no image or font. */
export class UnexpectedModuleUrl extends Schema.TaggedError<UnexpectedModuleUrl>()(
  'UnexpectedModuleUrl',
  { module: Schema.String, url: Schema.String },
) {
  override get message(): string {
    return `${this.module}.css has an unexpected url(${this.url})`
  }
}

/** Every directory the build writes, relative to the package. */
const OUTPUT_DIRECTORIES = ['dist', 'img', 'fonts', 'components']

/** The public bundles, each the source and the output. */
const BUNDLES = [
  ['src/index.scss', 'dist/styles.css'],
  ['src/components.scss', 'dist/components.css'],
  ['src/utilities.scss', 'dist/utilities.css'],
  ['src/theme-default.scss', 'dist/theme-default.css'],
] as const

const WRAPPERS = 'src/pathable-component-wrappers'

const INTERNAL_ENTRY = /^_(.+)\.scss$/u

const failed =
  (operation: FileOperationFailed['operation'], path: string) =>
  (cause: PlatformError.PlatformError) =>
    new FileOperationFailed({ operation, path, cause })

/** The absolute path of `parts` in the styles package. */
const inPackage = Effect.fnUntraced(function* (...parts: Array<string>) {
  const { directory } = yield* StylesPackage
  const path = yield* Path.Path
  return path.join(directory, ...parts)
})

const exists = Effect.fnUntraced(function* (file: string) {
  const fs = yield* FileSystem.FileSystem
  return yield* fs
    .exists(file)
    .pipe(Effect.mapError((cause) => new FileUnreadable({ path: file, cause })))
})

const write = Effect.fnUntraced(function* (file: string, text: string) {
  const fs = yield* FileSystem.FileSystem
  yield* fs
    .writeFileString(file, text)
    .pipe(Effect.mapError(failed('write', file)))
})

const makeDirectory = Effect.fnUntraced(function* (folder: string) {
  const fs = yield* FileSystem.FileSystem
  yield* fs
    .makeDirectory(folder, { recursive: true })
    .pipe(Effect.mapError(failed('write', folder)))
})

const remove = Effect.fnUntraced(function* (file: string) {
  const fs = yield* FileSystem.FileSystem
  yield* fs
    .remove(file, { recursive: true, force: true })
    .pipe(Effect.mapError(failed('remove', file)))
})

const copy = Effect.fnUntraced(function* (from: string, to: string) {
  const fs = yield* FileSystem.FileSystem
  const path = yield* Path.Path
  yield* makeDirectory(path.dirname(to))
  yield* fs.copyFile(from, to).pipe(Effect.mapError(failed('copy', to)))
})

/** The text of the compiled bundle dist/styles.css, for the step `step`. */
const compiledStylesheet = Effect.fnUntraced(function* (
  step: StylesheetNotFound['step'],
) {
  const file = yield* inPackage('dist', 'styles.css')
  if (!(yield* exists(file))) {
    return yield* new StylesheetNotFound({ step, path: file })
  }
  return yield* readText(file)
})

/**
 * Empties the build's output directories before the build writes them, so the
 * package (whose `files` include them) ships only what the current build
 * produces, never a file left over from an earlier build.
 */
export const clean = Effect.gen(function* () {
  for (const folder of OUTPUT_DIRECTORIES) {
    yield* remove(yield* inPackage(folder))
  }
  yield* Console.log(`[clean] Emptied ${OUTPUT_DIRECTORIES.join(', ')}`)
})

/** Compiles the public bundles. */
export const compileBundles = Effect.gen(function* () {
  const sass = yield* Sass
  for (const [input, output] of BUNDLES) {
    yield* sass
      .compileFile(input, output)
      .pipe(
        Effect.catchIf(
          Schema.is(SassFailed),
          ({ exitCode }) => new BundleCompileFailed({ input, exitCode }),
        ),
      )
  }
})

/**
 * Copies each USWDS image referenced by compiled CSS to the package-root path
 * that `dist/styles.css` resolves through `../img/...`, and the images the
 * package always ships. `img/` is the only image location in the package.
 *
 * It runs before the usa- selectors are stripped, so it also copies the images
 * that only the removed `usa-` rules referenced: the `img/*` export keeps
 * every file it had.
 */
export const copyIcons = Effect.gen(function* () {
  const path = yield* Path.Path
  const sourceRoot = yield* inPackage('node_modules/@uswds/uswds/dist/img')
  const destinationRoot = yield* inPackage('img')
  const css = yield* compiledStylesheet('copy-icons')
  const referenced = yield* Effect.fromResult(imagePaths(css, sourceRoot))
  const images = new Set([...ALWAYS_COPIED_IMAGES, ...referenced])

  const missing: Array<string> = []
  let copied = 0
  for (const image of [...images].sort()) {
    const source = path.resolve(sourceRoot, image)
    if (!(yield* exists(source))) {
      missing.push(path.relative(yield* inPackage(), source))
      continue
    }
    yield* copy(source, path.resolve(destinationRoot, image))
    copied += 1
  }
  if (missing.length > 0) {
    return yield* new MissingImages({ paths: missing })
  }
  yield* Console.log(
    `[copy-icons] Copied ${copied} of ${images.size} referenced image(s) to img/`,
  )
})

/** Removes the usa- selectors of `outputs`, and rewrites each one's source map. */
const strip = Effect.fnUntraced(function* (outputs: ReadonlyArray<string>) {
  for (const output of outputs) {
    const file = yield* inPackage(output)
    const mapFile = `${file}.map`
    const css = yield* readText(file)
    const map = (yield* exists(mapFile)) ? yield* readText(mapFile) : undefined
    const stripped = yield* Effect.fromResult(stripFile(file, css, map))
    if (stripped.output) {
      yield* write(
        file,
        `${stripped.output.css}\n.usa-planted {\n  color: red;\n}\n`,
      )
      if (stripped.output.map !== undefined) {
        yield* write(mapFile, stripped.output.map)
      }
    }
    const { selectors, rules, blocks } = stripped.counts
    yield* Console.log(
      `[strip-usa-selectors] ${output}: removed ${selectors} usa- selectors, ${rules} rules and ${blocks} empty blocks`,
    )
  }
})

/** Removes the usa- selectors of the public bundles. */
export const stripBundles = strip(BUNDLES.map(([, output]) => output))

/**
 * The slugs of the internal stylesheet entries, sorted: each top-level
 * `src/internal/_<slug>.scss`. Subdirectories hold partials and are not
 * entries.
 *
 * `check-packed-css.mjs` of the styles package keeps its own, wider rule: it
 * requires packed output for every top-level file of `src/internal/`, so a
 * file this skips, such as one without the leading underscore, still fails the
 * build.
 */
const internalSlugs = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const folder = yield* inPackage('src/internal')
  if (!(yield* exists(folder))) return []
  const entries = yield* fs
    .readDirectoryEntries(folder)
    .pipe(Effect.mapError(failed('list', folder)))
  return entries
    .filter((entry) => entry.type !== 'Directory')
    .map((entry) => INTERNAL_ENTRY.exec(entry.name)?.[1])
    .filter((slug) => slug !== undefined)
    .sort()
})

const inline = Effect.fnUntraced(function* (output: string) {
  const path = yield* Path.Path
  const file = yield* inPackage(output)
  const iconFolder = yield* inPackage(
    'node_modules/@uswds/uswds/dist/img/usa-icons',
  )
  const source = yield* readText(file)
  const icons = new Map<string, string>()
  for (const name of iconNames(source)) {
    icons.set(name, yield* readText(path.resolve(iconFolder, `${name}.svg`)))
  }
  const css = inlineIcons(source, (name) => icons.get(name))
  const urls = remainingUrls(css)
  if (urls.length > 0) {
    return yield* new RelativeUrlsLeft({ file: output, urls })
  }
  yield* write(file, css)
  yield* Console.log(`[inline-internal-icons] ${output}`)
})

/**
 * Compiles every internal component stylesheet to `dist/internal/<slug>.css`,
 * then strips the usa- selectors of all of them and inlines their USWDS icons.
 */
export const internalCss = Effect.gen(function* () {
  const sass = yield* Sass
  const outputs: Array<string> = []
  for (const slug of yield* internalSlugs) {
    const output = `dist/internal/${slug}.css`
    yield* sass.compileFile(`src/internal/_${slug}.scss`, output)
    outputs.push(output)
  }
  yield* strip(outputs)
  if (outputs.length === 0) return yield* new NoInternalStylesheet()
  for (const output of outputs) yield* inline(output)
})

/** Writes dist/css/, the modules `css-modules.ts` describes, and their manifest. */
export const cssModules = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = yield* Path.Path
  const sass = yield* Sass
  const wrappers = yield* inPackage(WRAPPERS)
  const allScss = yield* readText(path.join(wrappers, 'pathable-all.scss'))
  const wrapperFiles = yield* fs
    .readDirectory(wrappers)
    .pipe(Effect.mapError(failed('list', wrappers)))
  yield* Effect.fromResult(
    assertAllForwarded(wrapperFiles, wrapperNames(allScss)),
  )
  const ids = segmentIds(allScss)

  const bundleCss = yield* readText(yield* inPackage('dist/styles.css'))
  const bundle = postcss.parse(bundleCss)
  const { source, importers } = componentsCompile(allScss)
  const compiled = postcss.parse(
    yield* sass.compileString(source, {
      importers,
      loadPaths: [
        yield* inPackage('src'),
        wrappers,
        yield* inPackage('node_modules/@uswds/uswds/packages'),
      ],
    }),
  )
  // The bundle had its usa- selectors removed after sass; remove them here too.
  yield* Effect.fromResult(stripUsaSelectors(compiled))
  const split = yield* Effect.fromResult(
    splitSegments(layerChildren(compiled, 'pathable.components')),
  )
  if (split.map(({ id }) => id).join() !== ids.join()) {
    return yield* new SegmentIdsMismatch()
  }
  const bundleComponents = layerChildren(bundle, 'pathable.components')
  yield* Effect.fromResult(assertSegmentsMatchBundle(split, bundleComponents))
  const segments = yield* Effect.fromResult(resolveEmptySegments(split))

  const modules = yield* Effect.fromResult(
    planModules({
      segments: segments.map(({ id, nodes }) => ({ id, css: nodesCss(nodes) })),
      baseCss: nodesCss(layerChildren(bundle, 'pathable.base')),
      utilitiesCss: nodesCss(layerChildren(bundle, 'pathable.utilities')),
    }),
  )
  yield* Effect.fromResult(assertCoverage(modules, pathableClasses(bundleCss)))
  // The first assertion ran before the split; check the planned modules too.
  yield* Effect.fromResult(
    assertSegmentsMatchBundle(
      modules
        .filter(({ name }) => name !== 'base' && name !== 'utilities')
        .map(({ css }) => ({ nodes: postcss.parse(css).nodes })),
      bundleComponents,
    ),
  )

  // img/ is copied by an earlier step, but the images are checked against
  // their USWDS source. Fonts are copied by a later step and are checked by
  // the fixtures' axe run, which fails on a missing file.
  const imgRoot = yield* inPackage('node_modules/@uswds/uswds/dist/img')
  const files = modules.map((module) => ({
    name: module.name,
    file: moduleFile(
      module.name === 'base'
        ? 'base'
        : module.name === 'utilities'
          ? 'utilities'
          : 'components',
      rewriteAssetUrls(module.css),
    ),
  }))
  for (const { name, file } of files) {
    for (const url of relativeUrls(file)) {
      if (url.startsWith('../../img/')) {
        if (
          !(yield* exists(path.join(imgRoot, url.slice('../../img/'.length))))
        ) {
          return yield* new MissingModuleImage({ module: name, url })
        }
      } else if (!url.startsWith('../../fonts/')) {
        return yield* new UnexpectedModuleUrl({ module: name, url })
      }
    }
  }
  const manifest = yield* Effect.fromResult(
    manifestText({
      modules: modules.map(({ name, classes, requires }) => ({
        name,
        file: `${name}.css`,
        classes,
        requires,
      })),
    }),
  )

  const out = yield* inPackage('dist/css')
  yield* remove(out)
  yield* makeDirectory(out)
  for (const { name, file } of files) {
    yield* write(path.join(out, `${name}.css`), file)
  }
  yield* write(path.join(out, 'manifest.json'), manifest)
  yield* Console.log(
    `[build-css-modules] wrote ${modules.length} modules to dist/css`,
  )
})

/**
 * Copies the Fontsource files, and the Roboto Mono files of USWDS that
 * dist/styles.css names, to `fonts/`.
 */
export const copyFonts = Effect.gen(function* () {
  const path = yield* Path.Path
  const missing: Array<string> = []
  let copied = 0

  for (const { package: name, sourceFile, destFile } of FONT_MAPPINGS) {
    const source = yield* inPackage('node_modules', name, 'files', sourceFile)
    if (!(yield* exists(source))) {
      missing.push(source)
      continue
    }
    yield* copy(source, yield* inPackage('fonts', destFile))
    copied += 1
  }

  const css = yield* compiledStylesheet('copy-fonts')
  const uswdsFontRoot = yield* inPackage('node_modules/@uswds/uswds/dist/fonts')
  const referenced = yield* Effect.fromResult(fontPaths(css, uswdsFontRoot))
  const fontRoot = yield* inPackage('fonts')
  for (const font of [...referenced].sort()) {
    const source = path.resolve(uswdsFontRoot, font)
    if (!(yield* exists(source))) {
      missing.push(source)
      continue
    }
    yield* copy(source, path.resolve(fontRoot, font))
    copied += 1
  }

  if (missing.length > 0) {
    return yield* new MissingFonts({ paths: missing })
  }
  yield* Console.log(
    `[copy-fonts] Copied ${copied} font file(s), including ${referenced.size} stylesheet-referenced Roboto Mono file(s)`,
  )
})

/** The whole CSS build, in order. */
export const build = Effect.gen(function* () {
  yield* clean
  yield* compileBundles
  yield* copyIcons
  yield* stripBundles
  yield* internalCss
  yield* cssModules
  yield* copyFonts
})
