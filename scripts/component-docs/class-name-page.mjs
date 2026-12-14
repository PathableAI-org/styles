/**
 * Gathers what the React `className` page renders from: the React examples of
 * every covered folder, rendered through the generator's own rendering core, with each
 * example's JSX source. The page itself is rendered by renderTarget of
 * @pathableai/component-pages.
 */

import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import process from 'node:process'

import { groupByFolder } from '@pathableai/component-pages'
import {
  REACT_PACKAGE,
  parseReactExample,
  readFixtures,
} from '@pathableai/fixtures'

import {
  compileReactExample,
  findBuiltPackageEntry,
  importCompiledExample,
  registerCssHooks,
  render,
} from './react-render.mjs'

const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

/**
 * Renders the examples of the records to static markup. The compiled modules
 * are written under a cache folder in `packageDir` (outside node_modules, so
 * Node resolves `@pathableai/react` from `packageDir` by package
 * self-reference). Returns `{ errors, rendered }`, where `rendered` lists
 * `{ where, imports, html }` for each example that rendered.
 */
async function renderExamples(records, packageDir, cache) {
  const examples = records.flatMap(({ folder, examples: states }) =>
    [...states].map(([state, { source }]) => ({
      folder,
      file: `${state}.jsx`,
      source,
    })),
  )
  if (examples.length === 0) return { errors: [], rendered: [] }
  if (findBuiltPackageEntry(packageDir) === undefined) {
    return {
      errors: [
        `React examples exist, but ${REACT_PACKAGE} is not built where the fixtures package resolves it; run \`pnpm --filter @pathableai/react build\``,
      ],
      rendered: [],
    }
  }
  const base = resolve(cache ?? join(packageDir, '.cache', 'component-docs'))
  mkdirSync(base, { recursive: true })
  registerCssHooks()
  const dir = mkdtempSync(join(base, 'run-'))
  const errors = []
  const rendered = []
  try {
    for (const { folder, file, source } of examples) {
      const where = `${folder}/${file}`
      const compiled = compileReactExample(source)
      if (!compiled.code) {
        for (const error of compiled.errors) errors.push(`${where}: ${error}`)
        continue
      }
      try {
        const element = await importCompiledExample(
          dir,
          `${folder}--${file.replace(/\.jsx$/u, '')}.mjs`,
          compiled.code,
        )
        rendered.push({
          where,
          imports: [...new Set(parseReactExample(source).imports)],
          html: render(element),
        })
      } catch (error) {
        errors.push(`${where}: cannot render: ${error.message}`)
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
  return { errors, rendered }
}

/**
 * The `renderedExamples` input of the react target: `{ rendered }`, a Map of
 * folder (page slug) to `[{ where, html, source }]`, or `{ problems }` when an
 * example does not compile or render or the React package is not built. It
 * renders exactly the examples it read from `dir` (default: the reader's own
 * fixtures folder), and throws when a rendered example has no source among
 * them. `packageDir` is the package folder whose `@pathableai/react` the

 * examples import; `cache` is the folder that holds the compiled modules
 * while they render (default: `.cache/component-docs` in `packageDir`). It
 * must not be inside node_modules, so `@pathableai/react` resolves from it.
 */
export async function buildRenderedExamples(
  coverage,
  dir,
  packageDir = process.cwd(),
  cache,
) {
  const folders = [...coverage.keys()].sort(byText)
  const records = readFixtures(dir, { folders })
  const result = await renderExamples(records, packageDir, cache)
  if (result.errors.length > 0) return { problems: result.errors }
  const rendered = groupByFolder(result.rendered)
  const empty = folders.filter((folder) => !rendered.has(folder))
  if (empty.length > 0) {
    return {
      problems: empty.map((folder) => `${folder}: no React example rendered`),
    }
  }
  const read = new Map(records.map((record) => [record.folder, record]))
  for (const [folder, examples] of rendered) {
    for (const example of examples) {
      const state = example.where
        .slice(folder.length + 1)
        .replace(/\.jsx$/u, '')
      const source = read.get(folder)?.examples.get(state)?.source
      if (source === undefined) {
        throw new Error(`${example.where}: a rendered example has no source`)
      }
      example.source = source
    }
  }
  return { rendered }
}
