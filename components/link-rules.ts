/**
 * The link rule: every relative link in a page resolves to another page, every
 * `#anchor` to a heading in its target, and no link leaves the pages folder.
 * External links are not checked. README.md, "Checking pages", lists it.
 *
 * remark-validate-links decides whether a file and a heading exist; it checks
 * an `#anchor` in another file only under unified-engine's file set, so the
 * pages run as in-memory files in a virtual folder. The folder does not exist
 * on disk, so a link resolves only to a page of the set, never to a stray
 * file. The rule that a link leaves the folder reads the page's Markdown tree.
 *
 * A page whose front matter has problems has no link problems reported (it
 * still counts as a link target). A problem is `{ file, message }`.
 */

import { Writable } from 'node:stream'

import remarkFrontmatter from 'remark-frontmatter'
import remarkParse from 'remark-parse'
import remarkValidateLinks from 'remark-validate-links'
import { type PluggableList, unified } from 'unified'
import { type Callback, engine } from 'unified-engine'

import type { Problem } from './declaration.ts'
import type { Page } from './front-matter.ts'
import { type MarkdownNode, markdownTree, positionOf } from './markdown.ts'
import { frontMatterProblems } from './page-rules.ts'

const virtualDir = '/component-pages-virtual'

// unified-engine runs a processor, not a parsed tree, so this check cannot use
// the shared parser in markdown.ts. Keep these plugins the same as that one's.
const processor = () => unified().use(remarkParse).use(remarkFrontmatter)

type UrlNode = Extract<MarkdownNode, { type: 'link' | 'definition' | 'image' }>

/** The link, definition and image nodes of a tree. */
function urlNodes(node: MarkdownNode, found: Array<UrlNode> = []) {
  if (
    node.type === 'link' ||
    node.type === 'definition' ||
    node.type === 'image'
  )
    found.push(node)
  if ('children' in node) {
    for (const child of node.children) urlNodes(child, found)
  }
  return found
}

/** Whether `url`, resolved from `page`, points outside the folder. */
function leavesFolder(url: string, page: Page) {
  if (url.startsWith('//') || url.startsWith('#')) return false
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return false
  const { pathname } = new URL(url, `file://${virtualDir}/${page.file}`)
  return !pathname.startsWith(`${virtualDir}/`)
}

function leavingProblems(page: Page): Array<Problem> {
  return urlNodes(markdownTree(page.markdown))
    .filter((node) => leavesFolder(node.url, page))
    .map((node) => ({
      file: page.file,
      message: `line ${positionOf(node).start.line}: link \`${node.url}\` leaves the pages folder`,
    }))
}

/** Every link problem of `pages` (page records), as `{ file, message }`. */
export async function linkProblems(
  pages: ReadonlyArray<Page>,
): Promise<Array<Problem>> {
  const checked = new Set(
    pages
      .filter((page) => frontMatterProblems(page).length === 0)
      .map((page) => page.file),
  )
  // unified-engine needs VFile instances; a processor's own result is one.
  const files = pages.map((page) => {
    const file = processor()
      .use(function () {
        this.compiler = () => ''
      })
      .processSync(page.markdown)
    file.value = page.markdown
    file.path = `${virtualDir}/${page.file}`
    file.cwd = virtualDir
    return file
  })
  const plugins: PluggableList = [
    [
      remarkValidateLinks,
      {
        repository: false,
        root: virtualDir,
        // A path outside the folder is the leave-folder rule's problem.
        skipPathPatterns: [new RegExp(`^(?!${virtualDir}/)`)],
      },
    ],
  ]
  const context = await new Promise<Parameters<Callback>[2]>(
    (resolve, reject) => {
      engine(
        {
          processor: processor(),
          files,
          cwd: virtualDir,
          plugins,
          detectConfig: false,
          detectIgnore: false,
          out: false,
          output: false,
          quiet: true,
          silent: true,
          streamError: new Writable({
            write: (_chunk, _encoding, done) => done(),
          }),
          reporter: () => '',
        },
        (error, _code, result) => (error ? reject(error) : resolve(result)),
      )
    },
  )
  const problems: Array<Problem> = []
  for (const page of pages) {
    if (!checked.has(page.file)) continue
    const file = context?.files.find(
      (candidate) => candidate.path === page.file,
    )
    if (!file) throw new Error(`linkProblems: no result for page ${page.file}`)
    for (const message of file.messages) {
      problems.push({
        file: page.file,
        message: `line ${message.line}: ${message.reason}`,
      })
    }
    problems.push(...leavingProblems(page))
  }
  return problems
}
