#!/usr/bin/env node
/**
 * Builds component pages from the source pages in components/.
 *
 *   node scripts/component-docs/cli.mjs styles           packages/styles/components/<slug>.md
 *   node scripts/component-docs/cli.mjs react            packages/react/agent-guidance/pathable-react/references/components/<slug>.md (build time, not committed)
 *                                                        and, beside references/, the generated entry point SKILL.md
 *   node scripts/component-docs/cli.mjs storybook        apps/storybook/generated/
 *
 * The react target then runs the props check (react-props.mjs): the pages'
 * React declarations against the built types of @pathableai/react.
 *
 * How to write a source page and its placeholders: components/README.md.
 */

import { pathToFileURL } from 'node:url'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import {
  componentsRoot,
  entryPointSource,
  readPages,
} from '../../packages/styles/scripts/component-pages.mjs'
import { CLASS_NAME_PAGE, buildClassNamePage } from './class-index.mjs'
import { checkReactProps } from './react-props.mjs'
import { readCoverage, repoRoot } from './sources.mjs'
import {
  OUTPUTS,
  reactEntryPointOutput,
  renderReactEntryPoint,
  renderTarget,
  writeFiles,
} from './write.mjs'
import { TARGETS } from './render.mjs'

export async function main(argv) {
  const [target, ...rest] = argv
  // There are no flags yet: anything after the target is an error.
  if (!TARGETS.includes(target) || rest.length > 0) {
    throw new Error(
      `usage: cli.mjs <${TARGETS.join('|')}>; received "${argv.join(' ')}"`,
    )
  }
  const { dir, pattern } = OUTPUTS[target]
  const pages = target === 'react' ? await readPages() : undefined
  const coverage = target === 'react' ? await readCoverage() : undefined
  const files = await renderTarget(target, { pages, coverage })
  const where = relative(repoRoot, dir)
  // The className page sits beside, not inside, the component pages folder.
  const classNamePage =
    target === 'react'
      ? await buildClassNamePage({ pages, coverage })
      : undefined
  const entryPoint =
    target === 'react'
      ? renderReactEntryPoint({
          pages,
          coverage,
          entryPoint: readFileSync(
            join(componentsRoot, entryPointSource),
            'utf8',
          ),
        })
      : undefined
  writeFiles(dir, files, pattern)
  if (entryPoint !== undefined) writeFileSync(reactEntryPointOutput, entryPoint)
  if (classNamePage !== undefined) {
    writeFileSync(join(dir, '..', CLASS_NAME_PAGE), classNamePage)
  }
  console.log(`[component-docs] Wrote ${files.size} file(s) to ${where}`)
  if (target === 'react') checkReactProps({ pages, coverage })
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(
      error.problems
        ? error.problems
            .map((problem) => `[component-docs] ${problem}`)
            .join('\n')
        : `[component-docs] ${error.message}`,
    )
    process.exitCode = 1
  })
}
