/**
 * Validates fixture files with html-validate, using fixtures/.htmlvalidate.json
 * (the recommended and a11y presets).
 *
 * The check is a pure function of the files it is given: `validateHtml` takes
 * `{ filePath, source }` for each fixture (the data workspace's check reads
 * them with `readFixtures`).
 *
 * The configuration is loaded explicitly, so it applies wherever the files
 * are and a missing configuration fails instead of validating with no rules.
 * Inline `html-validate-*` directive comments, which would turn rules off
 * inside a fixture, are rejected (fixture rule `fixtures-no-directives`).
 *
 * It is cheap, so CI runs it on every fixture.
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { HtmlValidate, StaticConfigLoader } from 'html-validate'

/** The fixtures' html-validate configuration. */
export const configPath = join(import.meta.dirname, '..', '.htmlvalidate.json')

const DIRECTIVE = /<!--\s*\[?\s*html-validate-/gu

/** A result, in html-validate's shape, for each inline directive comment. */
export function directiveResult(filePath, source) {
  const messages = [...source.matchAll(DIRECTIVE)].map((match) => {
    const before = source.slice(0, match.index).split('\n')
    return {
      ruleId: 'fixtures-no-directives',
      severity: 2,
      message:
        'Inline html-validate directives are not allowed in fixtures; fix the markup or ask a person',
      line: before.length,
      column: before.at(-1).length + 1,
      offset: match.index,
      size: match[0].length,
      selector: null,
    }
  })
  if (messages.length === 0) return undefined
  return {
    filePath,
    messages,
    errorCount: messages.length,
    warningCount: 0,
    source,
  }
}

/**
 * Validates `files` (`{ filePath, source }`). Returns `{ files, results }`:
 * the number of files and html-validate's results with problems.
 */
export async function validateHtml(files) {
  const config = JSON.parse(readFileSync(configPath, 'utf8'))
  const validator = new HtmlValidate(new StaticConfigLoader(config))
  const results = []
  for (const { filePath, source } of files) {
    const directives = directiveResult(filePath, source)
    if (directives) results.push(directives)
    const report = await validator.validateString(source, filePath)
    if (!report.valid) results.push(...report.results)
  }
  return { files: files.length, results }
}
