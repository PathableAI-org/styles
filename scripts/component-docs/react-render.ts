/**
 * The React example rendering core: compile an example with the TypeScript
 * compiler, write and import the compiled module, and render its element to
 * static markup. The React className page renders through it, and so does the
 * harness's React parity check, which adds its own two-copy and ID rules.
 */

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import {
  REACT_PACKAGE,
  analyseReactExample,
  parseReactExample,
} from '@pathableai/fixtures'
import { Predicate, Schema } from 'effect'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'

import { registerCssHooks } from './css-imports.ts'
import { thrownMessage } from './thrown.ts'

export { recordedCssImports, registerCssHooks } from './css-imports.ts'

/** What is read of a package.json to find a package's entry. */
const decodeManifest = Schema.decodeUnknownSync(
  Schema.Struct({
    name: Schema.optional(Schema.Unknown),
    exports: Schema.optional(Schema.Unknown),
  }),
)

const readPackageManifest = (path: string) =>
  decodeManifest(JSON.parse(readFileSync(path, 'utf8')))

/** The member `key` of a conditions object. */
const member = (value: unknown, key: string): unknown =>
  Predicate.hasProperty(value, key) ? value[key] : undefined

/** The file a package's `exports["."]` names for `import`, or undefined. */
function importTarget(exportsField: unknown) {
  let target = member(exportsField, '.') ?? exportsField
  while (target && typeof target === 'object') {
    target = member(target, 'import') ?? member(target, 'default')
  }
  return typeof target === 'string' ? target : undefined
}

/**
 * The built entry of `@pathableai/react` as `moduleDir` would resolve it, or
 * undefined when the package is not found, names no entry or the file is
 * missing. A folder that is the package itself resolves it by package
 * self-reference; any other folder finds it in its `node_modules`.
 */
export function findBuiltPackageEntry(moduleDir: string): string | undefined {
  for (let dir = resolve(moduleDir); ; dir = dirname(dir)) {
    const own = join(dir, 'package.json')
    const manifest =
      existsSync(own) && readPackageManifest(own).name === REACT_PACKAGE
        ? own
        : join(dir, 'node_modules', REACT_PACKAGE, 'package.json')
    if (existsSync(manifest)) {
      const target = importTarget(readPackageManifest(manifest).exports)
      if (!target) return undefined
      const entry = resolve(dirname(manifest), target)
      return existsSync(entry) ? entry : undefined
    }
    if (dirname(dir) === dir) return undefined
  }
}

/**
 * Rewrites an example to a module whose default export is its JSX element:
 * the imports as written, then `export default (<expression>)`, compiled by
 * the TypeScript compiler. Returns `{ code }` or `{ errors }`.
 */
export function compileReactExample(
  source: string,
):
  | { code: string; errors?: undefined }
  | { code?: undefined; errors: Array<string> } {
  const { errors, file, statement } = analyseReactExample(source)
  if (errors.length > 0 || !statement) return { errors }
  const rewritten = `${source.slice(0, statement.getStart(file))}export default (${statement.expression.getText(file)})\n`
  const { outputText, diagnostics } = ts.transpileModule(rewritten, {
    reportDiagnostics: true,
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  })
  if (diagnostics?.length) {
    return {
      errors: diagnostics.map((diagnostic) =>
        ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
      ),
    }
  }
  return { code: outputText }
}

/**
 * Writes compiled example `code` to `<dir>/<fileName>` and imports it: the
 * element it exports as default. Its imports resolve from `dir`.
 */
export async function importCompiledExample(
  dir: string,
  fileName: string,
  code: string,
): Promise<ReactNode> {
  const path = join(dir, fileName)
  writeFileSync(path, code)
  const loaded = (await import(pathToFileURL(path).href)) as {
    default: ReactNode
  }
  return loaded.default
}

/** The value of an attribute in a start tag's text, or undefined. */
function attributeOf(tag: string, name: string) {
  const match = tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'u'))
  return match?.[1]
}

/**
 * React 19 hoists `<link rel="preload" as="image" href="X">` to the start of
 * the static markup for every `<img>` with a string `src`. The link is not part
 * of the component's markup, so it is dropped when the remaining markup holds
 * an `<img>` whose `src` is exactly X. A preload link with no such image stays,
 * so it still fails the comparison.
 */
function withoutHoistedImagePreloads(html: string) {
  let rest = html
  const kept: Array<string> = []
  for (;;) {
    const link = rest.match(/^<link\s[^>]*>/u)
    if (!link) break
    rest = rest.slice(link[0].length)
    kept.push(link[0])
  }
  const images = [...rest.matchAll(/<img\s[^>]*>/gu)].map((match) =>
    attributeOf(match[0], 'src'),
  )
  const preserved = kept.filter(
    (tag) =>
      !(
        attributeOf(tag, 'rel') === 'preload' &&
        attributeOf(tag, 'as') === 'image' &&
        images.includes(attributeOf(tag, 'href'))
      ),
  )
  return preserved.join('') + rest
}

/** The static markup of a React element, without hoisted image preloads. */
export function render(element: ReactNode): string {
  return withoutHoistedImagePreloads(renderToStaticMarkup(element))
}

/** An example that rendered. */
export interface RenderedReactExample {
  where: string
  imports: Array<string>
  html: string
}

/**
 * Compiles, imports and renders React examples: the loop the className page
 * and the harness's parity check share. `examples` lists `{ folder, file,
 * source, ...more }`; compiled modules are written under a fresh `run-*`
 * folder in `base` (created), so their imports resolve from there. When
 * `packageBuilt` is not given, the package counts as built when
 * findBuiltPackageEntry(base) finds an entry; when it is not built the result
 * holds `notBuilt` as its only error. `visit({ where, folder, file, source, element,
 * load, ...more })` returns more errors for an example that rendered, or a
 * promise of them; `load(source, name)` compiles another source and imports it
 * as `<folder>--<example>-<name>.mjs`, throwing the compile errors. Returns
 * `{ built, checked, errors, rendered }`, where `rendered` lists `{ where, imports,
 * html }` for each example that rendered.
 */
export async function renderExamples<
  E extends {
    readonly folder: string
    readonly file: string
    readonly source: string
  },
>(
  examples: ReadonlyArray<E>,
  {
    base,
    packageBuilt,
    notBuilt,
    visit,
  }: {
    readonly base: string
    readonly packageBuilt?: boolean | undefined
    readonly notBuilt: string
    readonly visit?:
      | ((
          rendered: E & {
            where: string
            element: ReactNode
            load: (source: string, name: string) => Promise<ReactNode>
          },
        ) => ReadonlyArray<string> | Promise<ReadonlyArray<string>>)
      | undefined
  },
): Promise<{
  built: boolean
  checked: number
  errors: Array<string>
  rendered: Array<RenderedReactExample>
}> {
  if (examples.length === 0) {
    return { built: true, checked: 0, errors: [], rendered: [] }
  }
  mkdirSync(base, { recursive: true })
  const built =
    packageBuilt === undefined
      ? findBuiltPackageEntry(base) !== undefined
      : packageBuilt
  if (!built) return { built, checked: 0, errors: [notBuilt], rendered: [] }

  registerCssHooks()
  const dir = mkdtempSync(join(base, 'run-'))
  const errors: Array<string> = []
  const rendered: Array<RenderedReactExample> = []
  let checked = 0
  try {
    for (const example of examples) {
      const { folder, file, source } = example
      const where = `${folder}/${file}`
      const name = `${folder}--${file.replace(/\.jsx$/u, '')}`
      const compiled = compileReactExample(source)
      if (!compiled.code) {
        for (const error of compiled.errors ?? [])
          errors.push(`${where}: ${error}`)
        continue
      }
      let element: ReactNode
      try {
        element = await importCompiledExample(dir, `${name}.mjs`, compiled.code)
      } catch (error) {
        errors.push(`${where}: cannot render: ${thrownMessage(error)}`)
        continue
      }
      checked += 1
      let html: string
      try {
        html = render(element)
      } catch (error) {
        errors.push(`${where}: cannot render: ${thrownMessage(error)}`)
        continue
      }
      rendered.push({
        where,
        imports: [...new Set(parseReactExample(source).imports)],
        html,
      })
      const load = async (otherSource: string, suffix: string) => {
        const copy = compileReactExample(otherSource)
        if (!copy.code) throw new Error(copy.errors?.join('; '))
        return importCompiledExample(dir, `${name}-${suffix}.mjs`, copy.code)
      }
      errors.push(
        ...((await visit?.({
          ...example,
          where,
          element,
          load,
        })) ?? []),
      )
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
  return { built, checked, errors, rendered }
}
