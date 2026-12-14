/**
 * The data workspace's check: every fixture read through `readFixtures`
 * (layout, file names, pairing and descriptions), the HTML check, and the
 * React example format and coverage.
 *
 *   node checks/check.mjs [folder …]      default: every component folder
 *
 * Folders may be separated by spaces or commas. The official-folder rule and
 * the imported names of an example need the component pages and the built
 * React package, which this workspace does not use; the harness checks them.
 */

import { pathToFileURL } from 'node:url'
import process from 'node:process'
import { parseArgs } from 'node:util'

import { readFixtures } from '../index.mjs'
import { validateHtml } from './html.mjs'
import { checkReactCoverage, checkReactExample } from './react-examples.mjs'

/** The problems of the example format, pairing and coverage in `records`. */
export function exampleProblems(records) {
  return records.flatMap(({ folder, fixtures, examples }) => {
    const htmlFiles = [...fixtures.keys()].map((state) => `${state}.html`)
    const exampleFiles = [...examples.keys()].map((state) => `${state}.jsx`)
    return [
      ...[...examples].flatMap(([state, { source }]) =>
        checkReactExample(folder, `${state}.jsx`, source, htmlFiles),
      ),
      ...checkReactCoverage(folder, htmlFiles, exampleFiles),
    ]
  })
}

/** Runs every check over the fixtures in `dir`; returns the report. */
export async function checkFixtures(dir, options) {
  const records = readFixtures(dir, options)
  const { files, results } = await validateHtml(
    records.flatMap(({ fixtures }) =>
      [...fixtures.values()].map(({ file, source }) => ({
        filePath: file,
        source,
      })),
    ),
  )
  return { records, files, results, problems: exampleProblems(records) }
}

async function main(argv) {
  const { positionals } = parseArgs({ args: argv, allowPositionals: true })
  const named = positionals
    .flatMap((arg) => arg.split(/[\s,]+/u))
    .filter(Boolean)
  const { formatterFactory } = await import('html-validate')
  const { records, files, results, problems } = await checkFixtures(
    undefined,
    named.length > 0 ? { folders: named } : undefined,
  )
  if (results.length > 0) {
    process.stderr.write(formatterFactory('stylish')(results))
    process.exitCode = 1
  }
  for (const problem of problems) {
    process.stderr.write(`[fixtures:check] ${problem}\n`)
    process.exitCode = 1
  }
  process.stdout.write(
    `[fixtures:check] ${files} fixture(s) in ${records.length} folder(s); ${results.length} html result(s) and ${problems.length} example problem(s)\n`,
  )
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`[fixtures:check] ${error.message}\n`)
    process.exitCode = 1
  })
}
