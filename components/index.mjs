/**
 * The one way code reads the component pages. The package's exports map offers
 * only this module, so a deep import into this folder does not resolve; how
 * and why is in README.md, "Reading pages from code".
 *
 * The renderers (render/) are pure: see README.md, "Rendering from code".
 * Everything is synchronous and reads no environment variable. A page record
 * is `{ file, slug, markdown, data, body }`: `markdown` is the page with line
 * endings normalised to "\n", `data` its front matter as a plain mapping and
 * `body` the Markdown after the front matter.
 */

import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'

import remarkFrontmatter from 'remark-frontmatter'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { parse, parseDocument } from 'yaml'

export {
  FAMILIES,
  FAMILY_IDS,
  REGION_WIDTHS,
  accessibilityProblems,
  areaId,
  declarationProblems,
  distinctGroup,
  fieldsProblems,
  guaranteesProblems,
  isStylesBinding,
  isText,
  isUswdsKind,
  isValue,
  isVariant,
  reactProblems,
  regionList,
  regionWidths,
  variantProblems,
} from './declaration.mjs'

export {
  ENTRY_POINT_OUTPUT,
  INDEX_FILE,
  renderIndex,
} from './render/catalog-index.mjs'
export {
  CLASS_INDEX_PLACEHOLDER,
  CLASS_NAME_PAGE,
  UTILITY_INDEX_PLACEHOLDER,
  authoredClasses,
  groupByFolder,
  pathableClasses,
  renderClassNamePage,
  renderedClasses,
} from './render/class-name-page.mjs'
export {
  ENTRY_POINT_FRONT_MATTER,
  REPORT_ASSET_NAME,
  releaseLinks,
  renderEntryPoint,
} from './render/entry-point.mjs'
export {
  TARGETS,
  fence,
  reactDeclarationProblems,
  render,
  rewritePageLinks,
  rewriteReactLinks,
  shownStates,
  stateTitle,
  storyName,
  storyNames,
  storybookDocsPath,
  storybookOnly,
  storybookTitle,
} from './render/page.mjs'
export {
  ComponentDocsError,
  codeBlocks,
  exampleSegments,
  findPlaceholders,
  segment,
  visibleMarkdown,
} from './render/segments.mjs'
export { renderTarget } from './render/target.mjs'

const componentsRoot = import.meta.dirname
const pagesDir = join(componentsRoot, 'pages')
const reactDir = join(componentsRoot, 'react')

const parser = unified().use(remarkParse).use(remarkFrontmatter, ['yaml'])

const MISSING = 'front matter is missing or not closed by a "---" line'
const NOT_A_MAPPING = 'front matter is not a YAML mapping'

const normalise = (markdown) => markdown.replace(/\r\n?/gu, '\n')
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
function frontMatterOrProblem(markdown) {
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

/** Builds the records of `entries` ([file, markdown]); one error names every malformed page. */
function toPages(entries) {
  const problems = []
  const pages = []
  for (const [file, text] of entries) {
    const markdown = normalise(text)
    const { data, body, problem } = frontMatterOrProblem(markdown)
    if (problem) problems.push(`${file}: ${problem}`)
    else pages.push({ file, slug: basename(file, '.md'), markdown, data, body })
  }
  if (problems.length > 0) {
    throw new Error(
      `Cannot read the front matter of ${problems.length} component page${problems.length === 1 ? '' : 's'}:\n${problems.map((line) => `  ${line}`).join('\n')}`,
    )
  }
  return pages
}

/** Every Markdown file directly in the pages folder `dir`, sorted by file name. */
export function readPages(dir = pagesDir) {
  const files = readdirSync(dir)
    .filter((file) => file.endsWith('.md'))
    .sort()
  return toPages(
    files.map((file) => [file, readFileSync(join(dir, file), 'utf8')]),
  )
}

/**
 * The pages as git `ref` has them in `repoRoot`'s components/pages/ folder,
 * with the error policy of readPages. Throws naming the ref when the ref has
 * no such folder.
 */
export function readPagesAt(ref, repoRoot) {
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: repoRoot,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    })
  const paths = git('ls-tree', '--name-only', ref, 'components/pages/')
    .split('\n')
    .filter(Boolean)
  if (paths.length === 0) {
    throw new Error(`${ref} has no components/pages/ folder to read`)
  }
  return toPages(
    paths
      .filter((path) => path.endsWith('.md'))
      .sort()
      .map((path) => [basename(path), git('show', `${ref}:${path}`)]),
  )
}

/** The text of the consumer entry point's source, entry-point.md. */
export function readEntryPoint() {
  return readFileSync(join(componentsRoot, 'entry-point.md'), 'utf8')
}

/** The React guidance sources, react/*.md, as `{ file name: text }`. */
export function readReactSources() {
  return Object.fromEntries(
    readdirSync(reactDir)
      .filter((file) => file.endsWith('.md'))
      .sort()
      .map((file) => [file, readFileSync(join(reactDir, file), 'utf8')]),
  )
}
