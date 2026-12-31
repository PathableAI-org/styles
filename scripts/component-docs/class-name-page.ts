/**
 * Gathers what the React `className` page renders from: the React examples of
 * every covered folder, rendered through the generator's own rendering core, with each
 * example's JSX source. The page itself is rendered by renderTarget of
 * @pathableai/component-pages.
 */

import { join, resolve } from 'node:path'
import process from 'node:process'

import { groupByFolder } from '@pathableai/component-pages'
import { REACT_PACKAGE, readFixtures } from '@pathableai/fixtures'

import { type RenderedReactExample, renderExamples } from './react-render.ts'

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

/**
 * Renders the examples of the records to static markup. The compiled modules
 * are written under the cache folder (outside node_modules, so Node resolves
 * `@pathableai/react` from it by package self-reference of `packageDir`), and
 * the built package is checked from there. Returns `{ errors, rendered }`,
 * where `rendered` lists `{ where, imports, html }` for each example that
 * rendered.
 */
async function renderRecords(
  records: ReturnType<typeof readFixtures>,
  packageDir: string,
  cache: string | undefined,
) {
  const examples = records.flatMap(({ folder, examples: states }) =>
    [...states].map(([state, { source }]) => ({
      folder,
      file: `${state}.jsx`,
      source,
    })),
  )
  const { errors, rendered } = await renderExamples(examples, {
    base: resolve(cache ?? join(packageDir, '.cache', 'component-docs')),
    notBuilt: `React examples exist, but ${REACT_PACKAGE} is not built where the calling package (${packageDir}) resolves it; run \`pnpm --filter @pathableai/react build\``,
  })
  return { errors, rendered }
}

/** A rendered example, with its source once that is found. */
type SourcedExample = RenderedReactExample & { source?: string }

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
  coverage: ReadonlyMap<string, unknown>,
  dir?: string,
  packageDir: string = process.cwd(),
  cache?: string,
): Promise<
  | { problems: Array<string>; rendered?: undefined }
  | {
      problems?: undefined
      rendered: Map<string, Array<SourcedExample>>
    }
> {
  const folders = [...coverage.keys()].sort(byText)
  const records = readFixtures(dir, { folders })
  const result = await renderRecords(records, packageDir, cache)
  if (result.errors.length > 0) return { problems: result.errors }
  const rendered = groupByFolder<SourcedExample>(result.rendered)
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
