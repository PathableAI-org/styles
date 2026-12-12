/**
 * The link rule: every relative link in a page resolves to another page, every
 * `#anchor` to a heading in its target, and no link leaves the pages folder.
 * External links are not checked. README.md, "Checking pages", lists it.
 *
 * remark-validate-links decides whether a file and a heading exist; it checks
 * an `#anchor` in another file only under unified-engine's file set, so the
 * pages run as in-memory files in a virtual folder. The folder does not exist
 * on disk, so a link resolves only to a page of the set, never to a stray
 * file. The rule that a link leaves the folder reads the remark-parse tree.
 *
 * A page whose front matter has problems has no link problems reported (it
 * still counts as a link target). A problem is `{ file, message }`.
 */

import remarkFrontmatter from 'remark-frontmatter'
import remarkParse from 'remark-parse'
import remarkValidateLinks from 'remark-validate-links'
import { unified } from 'unified'
import { engine } from 'unified-engine'

import { frontMatterProblems } from './page-rules.mjs'

const virtualDir = '/component-pages-virtual'

const processor = () => unified().use(remarkParse).use(remarkFrontmatter)

/** The link and definition nodes of a tree, with their line. */
function urlNodes(node, found = []) {
  if (
    node.type === 'link' ||
    node.type === 'definition' ||
    node.type === 'image'
  )
    found.push(node)
  for (const child of node.children ?? []) urlNodes(child, found)
  return found
}

/** Whether `url`, resolved from `page`, points outside the folder. */
function leavesFolder(url, page) {
  if (url.startsWith('//') || url.startsWith('#')) return false
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return false
  const { pathname } = new URL(url, `file://${virtualDir}/${page.file}`)
  return !pathname.startsWith(`${virtualDir}/`)
}

function leavingProblems(page) {
  const tree = processor().parse(page.markdown)
  return urlNodes(tree)
    .filter((node) => leavesFolder(node.url, page))
    .map((node) => ({
      file: page.file,
      message: `line ${node.position.start.line}: link \`${node.url}\` leaves the pages folder`,
    }))
}

/** Every link problem of `pages` (page records), as `{ file, message }`. */
export async function linkProblems(pages) {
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
  const context = await new Promise((resolve, reject) => {
    engine(
      {
        processor: processor(),
        files,
        cwd: virtualDir,
        plugins: [
          [
            remarkValidateLinks,
            {
              repository: false,
              root: virtualDir,
              // A path outside the folder is the leave-folder rule's problem.
              skipPathPatterns: [new RegExp(`^(?!${virtualDir}/)`)],
            },
          ],
        ],
        detectConfig: false,
        detectIgnore: false,
        out: false,
        output: false,
        quiet: true,
        silent: true,
        streamError: { write() {} },
        reporter: () => '',
      },
      (error, _code, result) => (error ? reject(error) : resolve(result)),
    )
  })
  const problems = []
  for (const page of pages) {
    if (!checked.has(page.file)) continue
    const file = context.files.find((candidate) => candidate.path === page.file)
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
