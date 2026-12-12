/**
 * Splitting a page into its front matter and body. index.mjs re-exports the
 * public parts; page-rules.mjs reads the same parser.
 */

import remarkFrontmatter from 'remark-frontmatter'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { parse, parseDocument } from 'yaml'

const parser = unified().use(remarkParse).use(remarkFrontmatter, ['yaml'])

const MISSING = 'front matter is missing or not closed by a "---" line'
const NOT_A_MAPPING = 'front matter is not a YAML mapping'

export const normalise = (markdown) => markdown.replace(/\r\n?/gu, '\n')
const isMapping = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

/** The YAML text and the body of a page, or null when it has no front matter. */
function splitFrontMatter(markdown) {
  const normalised = normalise(markdown)
  const node = parser.parse(normalised).children[0]
  if (node?.type !== 'yaml') return null
  return {
    yaml: node.value,
    body: normalised.slice(node.position.end.offset).replace(/^\n/u, ''),
  }
}

/** `{ data, body }` or `{ problem }`, never throwing. */
export function frontMatterOrProblem(markdown) {
  const split = splitFrontMatter(markdown)
  if (!split) return { problem: MISSING }
  let data
  try {
    data = parse(split.yaml)
  } catch (error) {
    return { problem: `front matter is not valid YAML: ${error.message}` }
  }
  return isMapping(data)
    ? { data, body: split.body }
    : { problem: NOT_A_MAPPING }
}

/** Splits a page into its front matter (a mapping) and body; throws when it cannot. */
export function parseFrontMatter(markdown) {
  const { data, body, problem } = frontMatterOrProblem(markdown)
  if (problem) throw new Error(problem)
  return { data, body }
}

/** The front matter as a YAML document, which keeps comments; throws without front matter. */
export function parseFrontMatterDocument(markdown) {
  const split = splitFrontMatter(markdown)
  if (!split) throw new Error(MISSING)
  return parseDocument(split.yaml)
}
