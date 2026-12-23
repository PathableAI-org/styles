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

import {
  frontMatterOrProblem,
  normalise,
  parseFrontMatter,
  parseFrontMatterDocument,
} from './front-matter.mjs'

export {
  FAMILIES,
  FAMILY_IDS,
  IMPLEMENTATION_BEHAVIOURS,
  IMPLEMENTATION_PACKAGES,
  IMPLEMENTATION_VISIBILITIES,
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
  clientOnlyStates,
  implementationOf,
  interactivePackages,
  isComponentPage,
  isInteractiveAnywhere,
  isInteractiveIn,
  isInternalOnly,
  isPublicIn,
  isReactOnly,
  isStaticPublic,
  needsReactExamples,
  notesReactBehaviour,
  showsReactBehaviour,
} from './implementations.mjs'
export { renderBehaviour } from './render/behaviour.mjs'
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
  internalOnly,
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
export { parseFrontMatter, parseFrontMatterDocument }
export { linkProblems } from './link-rules.mjs'
export {
  BEHAVIOUR_EXTENSION,
  behaviourFileProblems,
  behaviourSpecificationPaths,
} from './behaviour-file.mjs'
export {
  INTERACTIVE_SECTIONS,
  REQUIRED_SECTIONS,
  SETTINGS_SECTIONS,
  SETTINGS_VALUES_SECTION,
  TOKEN_SECTIONS,
  UTILITY_SECTIONS,
  frontMatterProblems,
  pageProblems,
} from './page-rules.mjs'

const componentsRoot = import.meta.dirname
export const pagesDir = join(componentsRoot, 'pages')
const reactDir = join(componentsRoot, 'react')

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
