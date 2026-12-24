/**
 * React parity check: every React example renders the markup of its HTML
 * fixture.
 *
 *   node harness/react-parity.mjs [folder …]    default: every component folder
 *   node harness/react-parity.mjs --pre-hydration [folder …]
 *                       the pre-hydration mode (react-pre-hydration.mjs)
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
 * them, including an `id` property of an object literal in a JSX attribute's
 * expression) suffixed `-a` and `-b`; IDs a component renders stay checked.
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

import { join, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { REACT_PACKAGE, readFixtures } from '@pathableai/fixtures'
import {
  findBuiltPackageEntry,
  recordedCssImports,
  render,
  renderExamples as renderExamplesCore,
} from '@pathableai/component-docs/react-render'
import { Fragment, createElement } from 'react'
import ts from 'typescript'

import {
  FRAGMENT_ATTRIBUTES,
  ID_REFERENCE_ATTRIBUTES,
  compareToFixture,
  uniquifyIds,
} from './compare.mjs'
import {
  fixturesFromArgv,
  foldersFromArgv,
  packageRoot,
} from './fixtures-root.mjs'

const BUILD_COMMAND = 'pnpm --filter @pathableai/react build'

export { findBuiltPackageEntry, recordedCssImports }

/**
 * Props that name the IDs of the example's own elements by value, such as an
 * accordion's `defaultExpanded` (a string, or a list of strings), compared
 * lower-case like the attribute names.
 */
const STATE_ID_ATTRIBUTES = ['defaultexpanded', 'expanded']

/** The HTML name of a JSX attribute: `htmlFor` is `for`, others lower-case. */
function htmlAttributeName(name) {
  return name === 'htmlFor' ? 'for' : name.toLowerCase()
}

/**
 * The example source with every ID it writes itself (a string-literal `id`
 * attribute) suffixed `-<suffix>`, and every token equal to one of them in a
 * string-literal ID-reference attribute, and a `#<own id>` fragment in a
 * fragment attribute such as `href`, and in a state prop that names its own
 * IDs (a string literal or a list of string literals). A string-literal value
 * of an object-literal property named `id`, anywhere inside the expression of a
 * JSX attribute (such as `sections={[{ id: 'apply' }]}`), is suffixed too when
 * it equals an own ID. References to other IDs stay as written, so a dangling
 * reference still fails.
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
  const objectIds = []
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
    } else if (
      ts.isJsxAttribute(node) &&
      node.initializer &&
      ts.isJsxExpression(node.initializer) &&
      node.initializer.expression &&
      ts.isArrayLiteralExpression(node.initializer.expression) &&
      STATE_ID_ATTRIBUTES.includes(htmlAttributeName(node.name.getText(file)))
    ) {
      for (const element of node.initializer.expression.elements) {
        if (ts.isStringLiteral(element)) {
          attributes.push({
            name: node.name.getText(file),
            literal: element,
          })
        }
      }
    } else if (
      ts.isPropertyAssignment(node) &&
      (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name)) &&
      node.name.text === 'id' &&
      ts.isStringLiteral(node.initializer) &&
      ts.findAncestor(node, ts.isJsxAttribute)
    ) {
      objectIds.push(node.initializer)
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  const own = new Set(
    attributes.filter((a) => a.name === 'id').map((a) => a.literal.text),
  )
  const edits = []
  const replace = (literal, value) => {
    const start = literal.getStart(file)
    const quote = source[start]
    edits.push({
      start,
      end: literal.getEnd(),
      text: `${quote}${value}${quote}`,
    })
  }
  for (const literal of objectIds) {
    if (own.has(literal.text)) replace(literal, `${literal.text}-${suffix}`)
  }
  for (const { name, literal } of attributes) {
    let value
    if (name === 'id') {
      value = `${literal.text}-${suffix}`
    } else if (
      ID_REFERENCE_ATTRIBUTES.includes(htmlAttributeName(name)) ||
      STATE_ID_ATTRIBUTES.includes(htmlAttributeName(name))
    ) {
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
    replace(literal, value)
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
  { records, root, moduleDir, packageBuilt, visit } = {},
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

  const { built, checked, errors, rendered } = await renderExamplesCore(
    examples,
    {
      base:
        moduleDir ??
        join(packageRoot, 'node_modules', '.cache', 'react-parity'),
      packageBuilt,
      notBuilt: `React examples exist, but ${REACT_PACKAGE} is not built where the fixtures package resolves it; run \`${BUILD_COMMAND}\``,
      visit: ({ source, load, ...example }) =>
        visit?.({
          ...example,
          loadCopy: (suffix) => load(suffixExampleIds(source, suffix), suffix),
        }),
    },
  )
  return {
    checked,
    errors,
    cssImports: built ? recordedCssImports() : [],
    rendered,
  }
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
  { root, moduleDir, packageBuilt } = {},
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
  if (argv.includes('--pre-hydration')) {
    const { checkPreHydrationParity } =
      await import('./react-pre-hydration.mjs')
    const rest = argv.filter((arg) => arg !== '--pre-hydration')
    const { checked, errors } = await checkPreHydrationParity(
      foldersFromArgv(rest),
      { root: fixturesFromArgv(rest) },
    )
    for (const error of errors)
      process.stderr.write(`[fixtures:react-parity] ${error}\n`)
    process.stdout.write(
      `[fixtures:react-parity] ${checked} example(s) rendered before hydration; ${errors.length} problem(s)\n`,
    )
    if (errors.length > 0) process.exitCode = 1
    return
  }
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
