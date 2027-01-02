// The steps of the CSS build on test layers: what each writes, prints and
// fails with.

import { assert, describe, it } from '@effect/vitest'
import { Cause, Effect, Layer, Path, Result, Runtime } from 'effect'
import { TestConsole } from 'effect/testing'

import { FONT_MAPPINGS } from './assets.ts'
import {
  build,
  clean,
  compileBundles,
  copyFonts,
  copyIcons,
  cssModules,
  internalCss,
  stripBundles,
} from './build.ts'
import { report } from './cli.ts'
import { decodeManifest, manifestText } from './css-modules.ts'
import { memoryDisk } from './memory-files.ts'
import { Sass } from './sass.ts'
import { StylesPackage } from './styles-package.ts'

const root = (path: string) => `/styles/${path}`
const USWDS = 'node_modules/@uswds/uswds/dist'

const SEGMENTS = '/*! pathable-segment button */\n.pathable-button{color:red}\n'
const components = (rules: string) =>
  `@layer pathable.components {\n${rules}\n}`

const BUNDLE = [
  '@layer pathable.base, pathable.components, pathable.utilities;',
  '@layer pathable.base {:root{a:b}}',
  components('.pathable-button{color:red}'),
  '@layer pathable.utilities {.margin-0{margin:0}}',
].join('\n')

const BUNDLE_SOURCES = {
  'src/index.scss': `${BUNDLE}\n`,
  'src/components.scss': '.usa-a, .pathable-a { color: red }\n',
  'src/utilities.scss': '.margin-0 { margin: 0 }\n',
  'src/theme-default.scss': ':root { a: b }\n',
  'src/internal/_widget.scss':
    '.usa-widget, .pathable-widget { mask: url("../img/usa-icons/add.svg") }\n',
}

/** A styles package before its build. */
const sources: Record<string, string> = {
  [root('dist/stale.css')]: '',
  [root('components/stale.md')]: '',
  [root('src/internal/_widget.scss')]: '',
  [root('src/internal/widget/_part.scss')]: '',
  [root('src/pathable-component-wrappers/pathable-all.scss')]:
    "@forward 'pathable-button';\n",
  [root('src/pathable-component-wrappers/pathable-button.scss')]: '',
  [root(`${USWDS}/img/sprite.svg`)]: '<sprite/>',
  [root(`${USWDS}/img/hero.jpg`)]: 'hero',
  [root(`${USWDS}/img/usa-icons/add.svg`)]: '<svg/>\n',
  ...Object.fromEntries(
    FONT_MAPPINGS.map(({ package: name, sourceFile }) => [
      root(`node_modules/${name}/files/${sourceFile}`),
      sourceFile,
    ]),
  ),
}

/**
 * The result of `program` on a styles package with `files`, with what it
 * printed and what the package then holds.
 */
const run = <E>(
  program: Effect.Effect<
    void,
    E,
    | Layer.Success<ReturnType<typeof Sass.layerTest>>
    | StylesPackage
    | Path.Path
    | import('effect').FileSystem.FileSystem
  >,
  {
    files = sources,
    compiled = BUNDLE_SOURCES,
    segments = components(SEGMENTS),
    unreadable,
    unwritable,
  }: {
    files?: Record<string, string>
    compiled?: Record<string, string>
    segments?: string
    unreadable?: Array<string>
    unwritable?: Array<string>
  } = {},
) => {
  const disk = memoryDisk(files, {
    ...(unreadable && { unreadable }),
    ...(unwritable && { unwritable }),
  })
  return Effect.gen(function* () {
    const result = yield* Effect.result(program)
    if (Result.isFailure(result)) yield* report(Cause.fail(result.failure))
    return {
      error: Result.isFailure(result) ? result.failure : undefined,
      out: yield* TestConsole.logLines,
      err: yield* TestConsole.errorLines,
      files: disk.files,
    }
  }).pipe(
    Effect.provide(
      Sass.layerTest({ files: compiled, string: segments }).pipe(
        Layer.provideMerge(
          Layer.mergeAll(
            disk.layer,
            Path.layer,
            StylesPackage.layerTest('/styles'),
          ),
        ),
      ),
    ),
  )
}

/** Asserts the tag, exit code 1 and message of the failure of a run. */
const assertFailure = (
  { error, err }: { error: unknown; err: ReadonlyArray<unknown> },
  tag: string,
  message: string,
) => {
  assert.propertyVal(error, '_tag', tag)
  assert.strictEqual(Runtime.getErrorExitCode(error), 1)
  assert.deepStrictEqual(err, [message])
}

/** A package whose dist/styles.css is `css`. */
const compiledPackage = (css: string, more: Record<string, string> = {}) => ({
  ...sources,
  [root('dist/styles.css')]: css,
  ...more,
})

describe('the build', () => {
  it.effect('runs the steps in order and writes the package', () =>
    Effect.gen(function* () {
      const { error, out, files } = yield* run(build)
      assert.isUndefined(error)
      assert.deepStrictEqual(out, [
        '[clean] Emptied dist, img, fonts, components',
        '[copy-icons] Copied 2 of 2 referenced image(s) to img/',
        '[strip-usa-selectors] dist/styles.css: removed 0 usa- selectors, 0 rules and 0 empty blocks',
        '[strip-usa-selectors] dist/components.css: removed 1 usa- selectors, 0 rules and 0 empty blocks',
        '[strip-usa-selectors] dist/utilities.css: removed 0 usa- selectors, 0 rules and 0 empty blocks',
        '[strip-usa-selectors] dist/theme-default.css: removed 0 usa- selectors, 0 rules and 0 empty blocks',
        '[strip-usa-selectors] dist/internal/widget.css: removed 1 usa- selectors, 0 rules and 0 empty blocks',
        '[inline-internal-icons] dist/internal/widget.css',
        '[build-css-modules] wrote 3 modules to dist/css',
        '[copy-fonts] Copied 5 font file(s), including 0 stylesheet-referenced Roboto Mono file(s)',
      ])
      assert.isUndefined(files[root('dist/stale.css')])
      assert.isUndefined(files[root('components/stale.md')])
      assert.strictEqual(
        files[root('dist/components.css')],
        '.pathable-a { color: red }\n',
      )
      assert.strictEqual(
        files[root('dist/internal/widget.css')],
        '.pathable-widget { mask: url("data:image/svg+xml,%3Csvg%2F%3E") }\n',
      )
      assert.strictEqual(files[root('img/hero.jpg')], 'hero')
      assert.strictEqual(
        files[root('fonts/nunito/Nunito-Regular.woff2')],
        'nunito-latin-400-normal.woff2',
      )
      assert.include(files[root('dist/css/button.css')], '.pathable-button')
      const manifest = Result.getOrThrow(
        decodeManifest(files[root('dist/css/manifest.json')] ?? ''),
      )
      assert.deepStrictEqual(manifest.modules[1], {
        name: 'button',
        file: 'button.css',
        classes: ['pathable-button'],
        requires: ['base'],
      })
    }),
  )

  it.effect('stops at a failed bundle with the exit code of sass', () =>
    Effect.gen(function* () {
      const { error, out, err } = yield* run(build, { compiled: {} as never })
      assert.propertyVal(error, '_tag', 'BundleCompileFailed')
      assert.strictEqual(Runtime.getErrorExitCode(error), 65)
      assert.deepStrictEqual(out, [
        '[clean] Emptied dist, img, fonts, components',
      ])
      // sass prints its own errors.
      assert.deepStrictEqual(err, [])
    }),
  )
})

describe('clean', () => {
  it.effect('removes the four output folders and nothing else', () =>
    Effect.gen(function* () {
      const { files } = yield* run(clean, {
        files: {
          [root('dist/a')]: '',
          [root('img/a')]: '',
          [root('fonts/a')]: '',
          [root('components/a')]: '',
          [root('src/a')]: '',
        },
      })
      assert.deepStrictEqual(Object.keys(files), [root('src/a')])
    }),
  )

  it.effect('fails with the folder it cannot remove', () =>
    Effect.gen(function* () {
      const result = yield* run(clean, { unwritable: [root('img')] })
      assert.propertyVal(result.error, '_tag', 'FileOperationFailed')
      assert.include(String(result.err[0]), 'cannot remove /styles/img: ')
    }),
  )
})

describe('compileBundles', () => {
  it.effect('writes the four bundles', () =>
    Effect.gen(function* () {
      const { files } = yield* run(compileBundles, { files: {} })
      assert.deepStrictEqual(Object.keys(files), [
        root('dist/styles.css'),
        root('dist/components.css'),
        root('dist/utilities.css'),
        root('dist/theme-default.css'),
      ])
    }),
  )
})

describe('copyIcons', () => {
  it.effect('fails with no compiled stylesheet', () =>
    Effect.gen(function* () {
      assertFailure(
        yield* run(copyIcons),
        'StylesheetNotFound',
        '[copy-icons] Compiled stylesheet not found: /styles/dist/styles.css',
      )
    }),
  )

  it.effect('names each image USWDS lacks', () =>
    Effect.gen(function* () {
      assertFailure(
        yield* run(copyIcons, {
          files: compiledPackage(
            'a{b:url(../img/z.svg)}c{d:url(../img/b.svg)}',
          ),
        }),
        'MissingImages',
        `[copy-icons] Missing 2 USWDS source image(s):\n${USWDS}/img/b.svg\n${USWDS}/img/z.svg`,
      )
    }),
  )

  it.effect('fails on an unsafe image path', () =>
    Effect.gen(function* () {
      assertFailure(
        yield* run(copyIcons, {
          files: compiledPackage('a{b:url(../img/../x)}'),
        }),
        'UnsafeAssetPath',
        '[copy-icons] Unsafe stylesheet image path: ../img/../x',
      )
    }),
  )
})

describe('stripBundles', () => {
  it.effect('rewrites a bundle and its source map', () =>
    Effect.gen(function* () {
      const map =
        '{"version":3,"sources":["a.scss"],"names":[],"mappings":"AAAA","file":"styles.css"}'
      const css =
        '.usa-a, .pathable-a { color: red }\n/*# sourceMappingURL=styles.css.map */\n'
      const { files, error } = yield* run(stripBundles, {
        files: {
          [root('dist/styles.css')]: css,
          [root('dist/styles.css.map')]: map,
          [root('dist/components.css')]: '',
          [root('dist/utilities.css')]: '',
          [root('dist/theme-default.css')]: '',
        },
      })
      assert.isUndefined(error)
      assert.notInclude(files[root('dist/styles.css')], '.usa-a')
      assert.notStrictEqual(files[root('dist/styles.css.map')], map)
    }),
  )

  it.effect('fails when a specificity would change', () =>
    Effect.gen(function* () {
      const result = yield* run(stripBundles, {
        files: {
          [root('dist/styles.css')]: '.a:is(.usa-b.usa-c, .d) { e: f }',
        },
      })
      assertFailure(
        result,
        'SpecificityChanged',
        'removing usa- selectors changes the specificity of .a:is(.usa-b.usa-c, .d) to that of .a:is(.d)',
      )
    }),
  )
})

describe('internalCss', () => {
  it.effect('fails with no internal stylesheet', () =>
    Effect.gen(function* () {
      assertFailure(
        yield* run(internalCss, { files: {} }),
        'NoInternalStylesheet',
        '[inline-internal-icons] name the CSS files to rewrite',
      )
    }),
  )

  it.effect('fails with exit code 1 when an entry does not compile', () =>
    Effect.gen(function* () {
      assertFailure(
        yield* run(internalCss, { compiled: {} as never }),
        'SassFailed',
        'sass exited with code 65 compiling src/internal/_widget.scss',
      )
    }),
  )

  it.effect('fails on a relative URL that is left', () =>
    Effect.gen(function* () {
      assertFailure(
        yield* run(internalCss, {
          compiled: {
            ...BUNDLE_SOURCES,
            'src/internal/_widget.scss': 'a{b:url(../img/other.svg)}',
          },
        }),
        'RelativeUrlsLeft',
        '[inline-internal-icons] dist/internal/widget.css still names relative URLs: ../img/other.svg',
      )
    }),
  )

  it.effect('fails with the icon it cannot read', () =>
    Effect.gen(function* () {
      const { error } = yield* run(internalCss, {
        unreadable: [root(`${USWDS}/img/usa-icons/add.svg`)],
      })
      assert.propertyVal(error, '_tag', 'FileUnreadable')
    }),
  )
})

describe('cssModules', () => {
  const failing = (
    css: string,
    segments: string,
    more: Record<string, string> = {},
  ) => run(cssModules, { files: compiledPackage(css, more), segments })

  /** A bundle and segments whose one component rule is `rule`. */
  const withRule = (rule: string) =>
    failing(
      components(rule),
      components(`/*! pathable-segment button */\n${rule}`),
    )

  it.effect('fails on a wrapper that is not forwarded', () =>
    Effect.gen(function* () {
      assertFailure(
        yield* failing(BUNDLE, '', {
          [root('src/pathable-component-wrappers/pathable-card.scss')]: '',
        }),
        'NotForwarded',
        'pathable-all.scss does not forward: card',
      )
    }),
  )

  it.effect('fails on rules before the first marker', () =>
    Effect.gen(function* () {
      assertFailure(
        yield* failing(BUNDLE, components('.a{b:c}')),
        'RulesBeforeMarker',
        'components layer has rules before the first marker',
      )
    }),
  )

  it.effect('fails when the markers are not the segments', () =>
    Effect.gen(function* () {
      assertFailure(
        yield* failing(
          BUNDLE,
          components('/*! pathable-segment card */\n.a{b:c}'),
        ),
        'SegmentIdsMismatch',
        'compiled segments do not match pathable-all.scss',
      )
    }),
  )

  it.effect('fails when the segments differ from the bundle', () =>
    Effect.gen(function* () {
      assertFailure(
        yield* failing(components(''), components(SEGMENTS)),
        'SegmentsDiffer',
        'segments hold 1 rules; dist/styles.css holds 0 in pathable.components',
      )
    }),
  )

  it.effect('fails on a missing USWDS image', () =>
    Effect.gen(function* () {
      assertFailure(
        yield* withRule('.pathable-button{b:url(../img/none.svg)}'),
        'MissingModuleImage',
        'button.css references ../../img/none.svg, which does not exist in USWDS',
      )
    }),
  )

  it.effect('fails on a URL that is no image or font', () =>
    Effect.gen(function* () {
      assertFailure(
        yield* withRule('.pathable-button{b:url(x.svg)}'),
        'UnexpectedModuleUrl',
        'button.css has an unexpected url(x.svg)',
      )
    }),
  )
})

describe('copyFonts', () => {
  it.effect('fails with no compiled stylesheet', () =>
    Effect.gen(function* () {
      assertFailure(
        yield* run(copyFonts),
        'StylesheetNotFound',
        '[copy-fonts] Compiled stylesheet not found: /styles/dist/styles.css',
      )
    }),
  )

  it.effect('names each missing font', () =>
    Effect.gen(function* () {
      assertFailure(
        yield* run(copyFonts, {
          files: compiledPackage('a{src:url(../fonts/roboto-mono/a.woff2)}'),
        }),
        'MissingFonts',
        `[copy-fonts] Missing 1 source font(s):\n/styles/${USWDS}/fonts/roboto-mono/a.woff2`,
      )
    }),
  )
})

describe('the manifest', () => {
  const manifest = {
    modules: [{ name: 'a', file: 'a.css', classes: [], requires: ['base'] }],
  }

  it('is written as indented JSON that decodes', () => {
    const text = Result.getOrThrow(manifestText(manifest))
    assert.strictEqual(text, `${JSON.stringify(manifest, null, 2)}\n`)
    assert.deepStrictEqual(Result.getOrThrow(decodeManifest(text)), manifest)
  })

  it('rejects a wrong shape', () => {
    const rejected = (
      result: Result.Result<unknown, { readonly _tag: string }>,
    ) => {
      if (Result.isSuccess(result)) assert.fail('expected ManifestRejected')
      assert.strictEqual(result.failure._tag, 'ManifestRejected')
    }
    rejected(decodeManifest('{"modules":[{"name":"a"}]}'))
    rejected(manifestText({ modules: [{ name: 1 }] } as never))
  })
})
