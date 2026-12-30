/**
 * The one way code reads the component pages. The package's exports map offers
 * only this module, so a deep import into this folder does not resolve; how
 * and why is in README.md, "Reading pages from code".
 *
 * The renderers (render/) are pure: see README.md, "Rendering from code".
 * Everything is synchronous and reads no environment variable. A page record
 * (`Page`) is `{ file, slug, markdown, data, body }`: `markdown` is the page with line
 * endings normalised to "\n", `data` its front matter as a plain mapping and
 * `body` the Markdown after the front matter.
 */

import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'

import { Result } from 'effect'

import {
  type Page,
  parseFrontMatter,
  parseFrontMatterDocument,
  toPages,
} from './front-matter.ts'

export type { Problem } from './declaration.ts'
export type { Page }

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
} from './declaration.ts'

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
} from './implementations.ts'
export { renderBehaviour } from './render/behaviour.ts'
export {
  ENTRY_POINT_OUTPUT,
  INDEX_FILE,
  renderIndex,
} from './render/catalog-index.ts'
export {
  CLASS_INDEX_PLACEHOLDER,
  CLASS_NAME_PAGE,
  UTILITY_INDEX_PLACEHOLDER,
  authoredClasses,
  groupByFolder,
  pathableClasses,
  renderClassNamePage,
  renderedClasses,
} from './render/class-name-page.ts'
export {
  ENTRY_POINT_FRONT_MATTER,
  REPORT_ASSET_NAME,
  releaseLinks,
  renderEntryPoint,
} from './render/entry-point.ts'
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
} from './render/page.ts'
export {
  ComponentDocsError,
  codeBlocks,
  exampleSegments,
  findPlaceholders,
  segment,
  visibleMarkdown,
} from './render/segments.ts'
export { renderTarget } from './render/target.ts'
export { parseFrontMatter, parseFrontMatterDocument }
export { linkProblems } from './link-rules.ts'
export {
  BEHAVIOUR_EXTENSION,
  behaviourFileProblems,
  behaviourSpecificationPaths,
} from './behaviour-file.ts'
export {
  INTERACTIVE_SECTIONS,
  REQUIRED_SECTIONS,
  SETTINGS_SECTIONS,
  SETTINGS_VALUES_SECTION,
  TOKEN_SECTIONS,
  UTILITY_SECTIONS,
  frontMatterProblems,
  pageProblems,
} from './page-rules.ts'

const componentsRoot = import.meta.dirname
export const pagesDir = join(componentsRoot, 'pages')
const reactDir = join(componentsRoot, 'react')

/** The records of `entries` ([file, markdown]); one error names every malformed page. */
function pagesOf(
  entries: ReadonlyArray<readonly [string, string]>,
): Array<Page> {
  return Result.getOrThrowWith(
    toPages(entries),
    (message) => new Error(message),
  )
}

/** Every Markdown file directly in the pages folder `dir`, sorted by file name. */
export function readPages(dir: string = pagesDir): Array<Page> {
  const files = readdirSync(dir)
    .filter((file) => file.endsWith('.md'))
    .sort()
  return pagesOf(
    files.map((file) => [file, readFileSync(join(dir, file), 'utf8')] as const),
  )
}

/**
 * The pages as git `ref` has them in `repoRoot`'s components/pages/ folder,
 * with the error policy of readPages. Throws naming the ref when the ref has
 * no such folder.
 */
export function readPagesAt(ref: string, repoRoot: string): Array<Page> {
  const git = (...args: Array<string>) =>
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
  return pagesOf(
    paths
      .filter((path) => path.endsWith('.md'))
      .sort()
      .map((path) => [basename(path), git('show', `${ref}:${path}`)] as const),
  )
}

/** The text of the consumer entry point's source, entry-point.md. */
export function readEntryPoint(): string {
  return readFileSync(join(componentsRoot, 'entry-point.md'), 'utf8')
}

/** The React guidance sources, react/*.md, as `{ file name: text }`. */
export function readReactSources(): Record<string, string> {
  return Object.fromEntries(
    readdirSync(reactDir)
      .filter((file) => file.endsWith('.md'))
      .sort()
      .map((file) => [file, readFileSync(join(reactDir, file), 'utf8')]),
  )
}
