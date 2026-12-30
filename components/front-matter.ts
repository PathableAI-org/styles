/**
 * Splitting a page into its front matter and body. index.ts re-exports the
 * public parts; page-rules.ts reads the same parser.
 */

import { basename } from 'node:path'

import type { FrontMatterError } from '@pathableai/tooling/markdown'
import { Result } from 'effect'
import type { Document } from 'yaml'

import { markdownDocument, yamlDocument } from './markdown.ts'

const MISSING = 'front matter is missing or not closed by a "---" line'
const NOT_A_MAPPING = 'front matter is not a YAML mapping'

/** A component page, as the reader returns it. */
export interface Page {
  file: string
  slug: string
  /** The page with line endings normalised to "\n". */
  markdown: string
  /** The front matter, a plain mapping. */
  data: Record<string, unknown>
  /** The Markdown after the front matter. */
  body: string
}

/** A page split into its front matter (a mapping) and body. */
export interface FrontMatter {
  data: Record<string, unknown>
  body: string
}

export const normalise = (markdown: string): string =>
  markdown.replace(/\r\n?/gu, '\n')

const problemOf = (error: FrontMatterError): string => {
  switch (error._tag) {
    case 'FrontMatterMissing':
      return MISSING
    case 'FrontMatterNotMapping':
      return NOT_A_MAPPING
    case 'FrontMatterInvalidYaml': {
      const { cause } = error
      return `front matter is not valid YAML: ${cause instanceof Error ? cause.message : String(cause)}`
    }
  }
}

/** `{ data, body }` or `{ problem }`, never throwing. */
export function frontMatterOrProblem(
  markdown: string,
):
  | (FrontMatter & { problem?: undefined })
  | { problem: string; data?: undefined; body?: undefined } {
  return Result.match(markdownDocument(markdown), {
    onSuccess: ({ frontMatter, body }) => ({ data: frontMatter, body }),
    onFailure: (error) => ({ problem: problemOf(error) }),
  })
}

/**
 * The page records of `entries` ([file name, text]), in their order. The
 * failure is one message that names every page whose front matter cannot be
 * read.
 */
export function toPages(
  entries: ReadonlyArray<readonly [string, string]>,
): Result.Result<Array<Page>, string> {
  const problems: Array<string> = []
  const pages: Array<Page> = []
  for (const [file, text] of entries) {
    const markdown = normalise(text)
    const { data, body, problem } = frontMatterOrProblem(markdown)
    if (problem !== undefined) problems.push(`${file}: ${problem}`)
    else pages.push({ file, slug: basename(file, '.md'), markdown, data, body })
  }
  return problems.length > 0
    ? Result.fail(
        `Cannot read the front matter of ${problems.length} component page${problems.length === 1 ? '' : 's'}:\n${problems.map((line) => `  ${line}`).join('\n')}`,
      )
    : Result.succeed(pages)
}

/** Splits a page into its front matter (a mapping) and body; throws when it cannot. */
export function parseFrontMatter(markdown: string): FrontMatter {
  const { data, body, problem } = frontMatterOrProblem(markdown)
  if (problem !== undefined) throw new Error(problem)
  return { data, body }
}

/** The front matter as a YAML document, which keeps comments; throws without front matter. */
export function parseFrontMatterDocument(markdown: string): Document {
  return Result.match(yamlDocument(markdown), {
    onSuccess: ({ document }) => document,
    onFailure: (error) => {
      throw new Error(problemOf(error))
    },
  })
}
