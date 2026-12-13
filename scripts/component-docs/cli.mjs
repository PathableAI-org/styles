#!/usr/bin/env node
/**
 * Gathers the sources of the component pages (components/, fixtures/, the
 * React examples), has @pathableai/component-pages render them and writes the
 * output. It renders nothing itself.
 *
 *   pnpm --filter @pathableai/component-docs run generate styles
 *       packages/styles/components/<slug>.md, SKILL.md, index.md
 *   pnpm --filter @pathableai/component-docs run generate react
 *       packages/react/agent-guidance/pathable-react/references/components/<slug>.md (build time, not committed)
 *       and, beside references/, the generated entry point SKILL.md
 *   pnpm --filter @pathableai/component-docs run generate storybook
 *       apps/storybook/generated/
 *
 * The react target then runs the props check (react-props.mjs): the pages'
 * React declarations against the built types of @pathableai/react.
 *
 * How to write a source page and its placeholders: components/README.md.
 */

import { pathToFileURL } from 'node:url'
import { relative } from 'node:path'

import {
  TARGETS,
  readEntryPoint,
  readPages,
  renderTarget,
} from '@pathableai/component-pages'

import { checkReactProps } from './react-props.mjs'
import { readCoverage, repoRoot } from './sources.mjs'
import { OUTPUTS, gatherTarget, writeFiles } from './write.mjs'

export async function main(argv) {
  const [target, ...rest] = argv
  // There are no flags yet: anything after the target is an error.
  if (!TARGETS.includes(target) || rest.length > 0) {
    throw new Error(
      `usage: cli.mjs <${TARGETS.join('|')}>; received "${argv.join(' ')}"`,
    )
  }
  const { dir, pattern } = OUTPUTS[target]
  const pages = target === 'react' ? readPages() : undefined
  const coverage = target === 'react' ? await readCoverage() : undefined
  // The react target's file map also holds the className page and the entry
  // point, beside references/ (keys that start with "../").
  const inputs = await gatherTarget(target, {
    pages,
    coverage,
    ...(target === 'react' && {
      entryPoint: readEntryPoint(),
      classNamePage: true,
    }),
  })
  const files = renderTarget(target, inputs)
  const where = relative(repoRoot, dir)
  writeFiles(dir, files, pattern)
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
