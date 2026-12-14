/**
 * React parity check: every React example renders the markup of its HTML
 * fixture.
 *
 *   node harness/react-parity.mjs [folder …]    default: every component folder
 *
 * Each `fixtures/<folder>/<state>.jsx` is parsed by the same TypeScript parse
 * as the format rules (react-examples.mjs), compiled with the TypeScript
 * compiler and imported as a consumer would: `@pathableai/react` resolves
 * through the built package's `exports`, from the fixtures package. The
 * example is rendered to static markup and compared with the fixture
 * (compare.mjs), once, and twice in one tree, where IDs must stay unique and
 * every ID, label and ARIA reference must resolve inside its own copy. IDs the
 * example writes itself as string-literal `id` attributes are the consumer's
 * choice: the two copies are compiled with them (and the literal references to
 * them) suffixed `-a` and `-b`; IDs a component renders stay checked.
 *
 * React's static render hoists a `<link rel="preload" as="image">` to the
 * start of the markup for every `<img>` with a string `src`. That link is
 * dropped when the markup holds an `<img>` with exactly that `src`; one with
 * no matching image stays and fails the comparison.
 *
 * CSS the built package imports is recorded, not loaded: see
 * recordedCssImports(). With no React examples the check passes; with
 * examples and no built package it fails naming the build.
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
import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'

import {
  REACT_PACKAGE,
  analyseReactExample,
  parseReactExample,
  readFixtures,
} from '@pathableai/fixtures'
import { Fragment, createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'

import {
  FRAGMENT_ATTRIBUTES,
  ID_REFERENCE_ATTRIBUTES,
  compareToFixture,
  uniquifyIds,
} from './compare.mjs'
import { recordedCssImports, registerCssHooks } from './css-imports.mjs'
import {
  fixturesFromArgv,
  fixturesRoot,
  foldersFromArgv,
  packageRoot,
} from './fixtures-root.mjs'

const BUILD_COMMAND = 'pnpm --filter @pathableai/react build'

export { recordedCssImports }

/** The file a package's `exports["."]` names for `import`, or undefined. */
function importTarget(exportsField) {
  let target = exportsField?.['.'] ?? exportsField
  while (target && typeof target === 'object') {
    target = target.import ?? target.default
  }
  return typeof target === 'string' ? target : undefined
}

/**
 * The built entry of `@pathableai/react` as `moduleDir` would resolve it, or
 * undefined when the package is not found, names no entry or the file is
 * missing.
 */
export function findBuiltPackageEntry(moduleDir) {
  for (let dir = resolve(moduleDir); ; dir = dirname(dir)) {
    const manifest = join(dir, 'node_modules', REACT_PACKAGE, 'package.json')
    if (existsSync(manifest)) {
      const target = importTarget(
        JSON.parse(readFileSync(manifest, 'utf8')).exports,
      )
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
export function compileReactExample(source) {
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

/** The value of an attribute in a start tag's text, or undefined. */
function attributeOf(tag, name) {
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
function withoutHoistedImagePreloads(html) {
  let rest = html
  const kept = []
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

function render(element) {
  return withoutHoistedImagePreloads(renderToStaticMarkup(element))
}

/** The HTML name of a JSX attribute: `htmlFor` is `for`, others lower-case. */
function htmlAttributeName(name) {
  return name === 'htmlFor' ? 'for' : name.toLowerCase()
}

/**
 * The example source with every ID it writes itself (a string-literal `id`
 * attribute) suffixed `-<suffix>`, and every token equal to one of them in a
 * string-literal ID-reference attribute, and a `#<own id>` fragment in a
 * fragment attribute such as `href`. References to other IDs stay as
 * written, so a dangling reference still fails.
 */
export function suffixExampleIds(source, suffix) {
  const file = ts.createSourceFile(
    'example.tsx',
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  )
  const attributes = []
  const visit = (node) => {
    if (
      ts.isJsxAttribute(node) &&
      node.initializer &&
      ts.isStringLiteral(node.initializer)
    ) {
      attributes.push({
        name: node.name.getText(file),
        literal: node.initializer,
      })
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  const own = new Set(
    attributes.filter((a) => a.name === 'id').map((a) => a.literal.text),
  )
  const edits = []
  for (const { name, literal } of attributes) {
    let value
    if (name === 'id') {
      value = `${literal.text}-${suffix}`
    } else if (ID_REFERENCE_ATTRIBUTES.includes(htmlAttributeName(name))) {
      value = literal.text
        .split(/\s+/u)
        .map((token) => (own.has(token) ? `${token}-${suffix}` : token))
        .join(' ')
    } else if (
      FRAGMENT_ATTRIBUTES.includes(htmlAttributeName(name)) &&
      literal.text.startsWith('#') &&
      own.has(literal.text.slice(1))
    ) {
      value = `${literal.text}-${suffix}`
    } else {
      continue
    }
    const start = literal.getStart(file)
    const quote = source[start]
    edits.push({
      start,
      end: literal.getEnd(),
      text: `${quote}${value}${quote}`,
    })
  }
  let result = source
  for (const { start, end, text } of edits.sort((x, y) => y.start - x.start)) {
    result = result.slice(0, start) + text + result.slice(end)
  }
  return result
}

/** Parity errors for one compiled example, or an empty list. */
async function compareExample(where, element, fixtureHtml, loadCopy) {
  const errors = []
  try {
    compareToFixture(render(element), fixtureHtml)
  } catch (error) {
    errors.push(`${where}: ${error.message}`)
  }
  try {
    const [a, b] = await Promise.all([loadCopy('a'), loadCopy('b')])
    compareToFixture(
      // Whitespace separates the two copies on both sides, as between two
      // examples on a page, so an inline root's text stays comparable.
      render(createElement(Fragment, null, a, ' ', b)),
      `${uniquifyIds(fixtureHtml, 'a')}\n${uniquifyIds(fixtureHtml, 'b')}`,
    )
  } catch (error) {
    errors.push(`${where} (rendered twice in one tree): ${error.message}`)
  }
  return errors
}

/**
 * Compiles and renders the React examples of the folders. Options are those of
 * checkReactParity, plus:
 * - `records`: the records to render, as `readFixtures` returns them. When
 *   given, exactly these are rendered (narrowed to `folders` when that is
 *   given) and nothing is read from `root`; when not, the folders are read
 *   from `root` with `readFixtures`;
 * - `visit({ where, folder, file, fixture, element, loadCopy })`: more errors for an
 *   example that rendered, or a promise of them (a render failure is always
 *   recorded as `<where>: cannot render: …`). `loadCopy(suffix)` returns the
 *   example's copy with its own IDs suffixed `-<suffix>`.
 * Returns `{ checked, errors, cssImports, rendered }`, where `rendered` lists
 * `{ where, imports, html }` for each example that rendered.
 */
export async function renderReactExamples(
  folders,
  { records, root = fixturesRoot, moduleDir, packageBuilt, visit } = {},
) {
  const read = records ?? readFixtures(root, { folders })
  const wanted = folders && new Set(folders)
  const examples = read
    .filter(({ folder }) => !wanted || wanted.has(folder))
    .flatMap(({ folder, fixtures, examples: states }) =>
      [...states].map(([state, { source }]) => ({
        folder,
        file: `${state}.jsx`,
        source,
        fixture: fixtures.get(state).source,
      })),
    )
  if (examples.length === 0) {
    return { checked: 0, errors: [], cssImports: [], rendered: [] }
  }

  const base =
    moduleDir ?? join(packageRoot, 'node_modules', '.cache', 'react-parity')
  mkdirSync(base, { recursive: true })
  const built =
    packageBuilt === undefined
      ? findBuiltPackageEntry(base) !== undefined
      : packageBuilt
  if (!built) {
    return {
      checked: 0,
      errors: [
        `React examples exist, but ${REACT_PACKAGE} is not built where the fixtures package resolves it; run \`${BUILD_COMMAND}\``,
      ],
      cssImports: [],
      rendered: [],
    }
  }

  registerCssHooks()
  const dir = mkdtempSync(join(base, 'run-'))
  const errors = []
  const rendered = []
  let checked = 0
  try {
    for (const { folder, file, source, fixture } of examples) {
      const where = `${folder}/${file}`
      const compiled = compileReactExample(source)
      if (!compiled.code) {
        for (const error of compiled.errors) errors.push(`${where}: ${error}`)
        continue
      }
      const path = join(dir, `${folder}--${file.replace(/\.jsx$/u, '')}.mjs`)
      writeFileSync(path, compiled.code)
      let element
      try {
        element = (await import(pathToFileURL(path).href)).default
      } catch (error) {
        errors.push(`${where}: cannot render: ${error.message}`)
        continue
      }
      checked += 1
      let html
      try {
        html = render(element)
      } catch (error) {
        errors.push(`${where}: cannot render: ${error.message}`)
        continue
      }
      rendered.push({
        where,
        imports: [...new Set(parseReactExample(source).imports)],
        html,
      })
      const loadCopy = async (suffix) => {
        const copy = compileReactExample(suffixExampleIds(source, suffix))
        if (!copy.code) throw new Error(copy.errors.join('; '))
        const copyPath = join(
          dir,
          `${folder}--${file.replace(/\.jsx$/u, '')}-${suffix}.mjs`,
        )
        writeFileSync(copyPath, copy.code)
        return (await import(pathToFileURL(copyPath).href)).default
      }
      errors.push(
        ...((await visit?.({
          where,
          folder,
          file,
          fixture,
          element,
          loadCopy,
        })) ?? []),
      )
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
  return { checked, errors, cssImports: recordedCssImports(), rendered }
}

/**
 * Checks the React examples of the folders. Options are those of
 * renderReactExamples without the hooks:
 * - `root`: where the folders are read from;
 * - `moduleDir`: where compiled examples are written and imported from, so
 *   their imports resolve from there (default: a cache folder inside the
 *   fixtures package);
 * - `packageBuilt`: whether to treat `@pathableai/react` as built, which only
 *   decides the not-built failure; examples always import whatever Node
 *   resolves from `moduleDir` (default: whether findBuiltPackageEntry()
 *   finds a built entry from `moduleDir`).
 * Returns `{ checked, errors, cssImports, rendered }`, where `rendered` lists
 * `{ where, imports, html }` for each example that rendered.
 */
export function checkReactParity(
  folders,
  { root = fixturesRoot, moduleDir, packageBuilt } = {},
) {
  return renderReactExamples(folders, {
    root,
    moduleDir,
    packageBuilt,
    visit: ({ where, fixture, element, loadCopy }) =>
      compareExample(where, element, fixture, loadCopy),
  })
}

async function main(argv) {
  const named = foldersFromArgv(argv)
  const {
    checked,
    errors,
    cssImports: css,
  } = await checkReactParity(named, {
    root: fixturesFromArgv(argv),
  })
  for (const error of errors)
    process.stderr.write(`[fixtures:react-parity] ${error}\n`)
  if (checked === 0 && errors.length === 0) {
    process.stdout.write(
      '[fixtures:react-parity] no React examples; nothing to check\n',
    )
    return
  }
  for (const url of css)
    process.stdout.write(`[fixtures:react-parity] css import: ${url}\n`)
  process.stdout.write(
    `[fixtures:react-parity] ${checked} example(s) rendered; ${errors.length} problem(s)\n`,
  )
  if (errors.length > 0) process.exitCode = 1
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`[fixtures:react-parity] ${error.message}\n`)
    process.exitCode = 1
  })
}
