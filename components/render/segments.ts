/**
 * Splits a source component page into segments at its placeholders.
 *
 * Placeholders are HTML comments, each on its own line at the top level of
 * the page (not inside a list, quote or paragraph):
 *
 *   <!-- example: <state> -->   one fixture state
 *   <!-- examples -->           every state in the component's fixture folder
 *   <!-- css-files -->          the CSS module imports the page needs (styles
 *                                 page only; top level, not in a package block)
 *   <!-- variants -->           the Variants table, generated from the front
 *                                 matter (top level, not in a package block)
 *   <!-- accessibility -->      the Accessibility section, generated from the
 *                                 `accessibility` front matter (top level, not
 *                                 in a package block; the last block of the
 *                                 `## Guarantees` section)
 *   <!-- package: styles -->    content for one package only, up to
 *   <!-- package: react -->       the next <!-- /package -->
 *   <!-- /package -->
 *
 * The page is parsed as Markdown, so a placeholder inside a code block is
 * code, never a placeholder. Any other HTML comment is left alone.
 *
 * A segment is one of:
 *   { type: 'markdown', text }            source text between placeholders
 *   { type: 'example', state, line }
 *   { type: 'examples', line }
 *   { type: 'css-files', line }
 *   { type: 'variants', line }
 *   { type: 'accessibility', line }
 *   { type: 'package', name, segments, line }
 */

import { type MarkdownNode, markdownTree, positionOf } from '../markdown.ts'

const fromMarkdown = (text: string) =>
  markdownTree(text, { frontMatter: false })

export const PACKAGES = ['styles', 'react'] as const

/** A package a `<!-- package -->` block may name. */
export type PackageName = (typeof PACKAGES)[number]

const isPackageName = (name: unknown): name is PackageName =>
  PACKAGES.some((candidate) => candidate === name)

/** A segment of a placeholder that takes no argument, one for each `T`. */
type Marker<T extends string> = T extends string
  ? { type: T; line: number }
  : never

/** A segment of a page, as described above. */
export type Segment =
  | { type: 'markdown'; text: string }
  | { type: 'example'; state: string; line: number }
  | Marker<'examples' | 'css-files' | 'variants' | 'accessibility'>
  | PackageSegment

/** A `<!-- package -->` block. */
export interface PackageSegment {
  type: 'package'
  name: PackageName
  segments: Array<Segment>
  line: number
}

/** What a placeholder comment says. */
type Placeholder =
  | { type: 'example'; state: string }
  | { type: 'examples' | 'css-files' | 'variants' | 'accessibility' }
  | { type: 'open'; name: PackageName }
  | { type: 'close' }

/** Thrown when a page's placeholders are malformed or do not resolve. */
export class ComponentDocsError extends Error {
  readonly problems: Array<string>

  constructor(problems: Array<string>) {
    super(problems.join('\n'))
    this.problems = problems
  }
}

const COMMENT = /^<!--([\s\S]*?)-->$/u
const STATE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u

/**
 * Reads one HTML comment as a placeholder. Returns undefined for a comment
 * that is not a placeholder, or { error } for one that starts like a
 * placeholder but is malformed.
 */
export function readPlaceholder(
  value: string,
): (Placeholder & { error?: undefined }) | { error: string } | undefined {
  const comment = value.trim().match(COMMENT)
  if (!comment) return undefined
  const text = (comment[1] ?? '').trim()
  const [keyword] = text.split(/[\s:]/u)

  if (keyword === 'examples') {
    return text === 'examples'
      ? { type: 'examples' }
      : { error: `"<!-- examples -->" takes no argument; found "${value}"` }
  }
  if (keyword === 'css-files') {
    return text === 'css-files'
      ? { type: 'css-files' }
      : { error: `"<!-- css-files -->" takes no argument; found "${value}"` }
  }
  if (keyword === 'variants') {
    return text === 'variants'
      ? { type: 'variants' }
      : { error: `"<!-- variants -->" takes no argument; found "${value}"` }
  }
  if (keyword === 'accessibility') {
    return text === 'accessibility'
      ? { type: 'accessibility' }
      : {
          error: `"<!-- accessibility -->" takes no argument; found "${value}"`,
        }
  }
  if (keyword === 'example') {
    const state = text.match(/^example:\s*(\S+)$/u)?.[1]
    if (!state || !STATE.test(state)) {
      return {
        error: `expected "<!-- example: <state> -->" with a kebab-case state name; found "${value}"`,
      }
    }
    return { type: 'example', state }
  }
  if (keyword === 'package') {
    const name = text.match(/^package:\s*(\S+)$/u)?.[1]
    if (!isPackageName(name)) {
      return {
        error: `expected "<!-- package: styles -->" or "<!-- package: react -->"; found "${value}"`,
      }
    }
    return { type: 'open', name }
  }
  if (keyword === '/package') {
    return text === '/package'
      ? { type: 'close' }
      : { error: `expected "<!-- /package -->"; found "${value}"` }
  }
  return undefined
}

/** Every node of the tree with its parent, depth first. */
function* walk(
  node: MarkdownNode,
  parent?: MarkdownNode,
): Generator<{ node: MarkdownNode; parent: MarkdownNode | undefined }> {
  yield { node, parent }
  if ('children' in node) {
    for (const child of node.children) yield* walk(child, node)
  }
}

/**
 * The span a placeholder occupies: from the start of its line through the end
 * of its line, plus the blank lines after it, so removing it leaves no gap.
 */
function lineSpan(markdown: string, start: number, end: number) {
  const from = markdown.lastIndexOf('\n', start - 1) + 1
  let to = markdown.indexOf('\n', end)
  to = to === -1 ? markdown.length : to + 1
  const rest = markdown.slice(to).match(/^(?:[ \t]*\n)*/u)?.[0] ?? ''
  return { from, to: to + rest.length }
}

/** Finds every placeholder in the page, in document order. */
export function findPlaceholders(markdown: string): {
  placeholders: Array<Placeholder & { line: number; from: number; to: number }>
  problems: Array<string>
} {
  const placeholders: Array<
    Placeholder & { line: number; from: number; to: number }
  > = []
  const problems: Array<string> = []

  for (const { node, parent } of walk(fromMarkdown(markdown))) {
    if (node.type !== 'html') continue
    const placeholder = readPlaceholder(node.value)
    if (!placeholder) continue
    const { start, end } = positionOf(node)
    const { line } = start
    if (placeholder.error !== undefined) {
      problems.push(`line ${line}: ${placeholder.error}`)
      continue
    }
    if (parent?.type !== 'root') {
      problems.push(
        `line ${line}: a placeholder must be on its own line at the top level of the page, not inside a ${parent?.type}`,
      )
      continue
    }
    placeholders.push({
      ...placeholder,
      line,
      ...lineSpan(markdown, start.offset, end.offset),
    })
  }
  return { placeholders, problems }
}

/**
 * Splits the page into segments. Throws ComponentDocsError when a package
 * block is not closed, is closed without being opened, or is nested.
 */
export function segment(markdown: string): Array<Segment> {
  const { placeholders, problems } = findPlaceholders(markdown)
  const root: Array<Segment> = []
  let current = root
  let open: PackageSegment | undefined
  let cursor = 0

  const text = (until: number) => {
    if (until > cursor) {
      current.push({ type: 'markdown', text: markdown.slice(cursor, until) })
    }
  }

  for (const placeholder of placeholders) {
    text(placeholder.from)
    cursor = placeholder.to
    const { line } = placeholder

    if (placeholder.type === 'open') {
      if (open) {
        problems.push(
          `line ${line}: "<!-- package: ${placeholder.name} -->" opens inside the package block opened on line ${open.line}; close that block first with "<!-- /package -->"`,
        )
        continue
      }
      open = { type: 'package', name: placeholder.name, segments: [], line }
      root.push(open)
      current = open.segments
    } else if (placeholder.type === 'close') {
      if (!open) {
        problems.push(
          `line ${line}: "<!-- /package -->" closes no open package block`,
        )
        continue
      }
      open = undefined
      current = root
    } else {
      const { type } = placeholder
      if (
        (type === 'css-files' ||
          type === 'variants' ||
          type === 'accessibility') &&
        open
      ) {
        problems.push(
          `line ${line}: put <!-- ${type} --> at the top level, outside package blocks`,
        )
        continue
      }
      current.push(
        placeholder.type === 'example'
          ? { type: placeholder.type, state: placeholder.state, line }
          : { type: placeholder.type, line },
      )
    }
  }
  text(markdown.length)

  if (open) {
    problems.push(
      `line ${open.line}: "<!-- package: ${open.name} -->" is never closed with "<!-- /package -->"`,
    )
  }
  if (problems.length > 0) throw new ComponentDocsError(problems)
  return root
}

/**
 * The example and examples placeholders a target shows: those outside
 * package blocks and those in the target's own blocks.
 */
export function exampleSegments(
  segments: ReadonlyArray<Segment>,
  target: string,
): Array<Extract<Segment, { type: 'example' | 'examples' }>> {
  return segments.flatMap((item) => {
    if (item.type === 'package') {
      return item.name === target ? exampleSegments(item.segments, target) : []
    }
    return item.type === 'example' || item.type === 'examples' ? [item] : []
  })
}

/**
 * The contents of every fenced or indented code block in `language`, read by
 * the Markdown parser, so a fence of any length (three or more backticks or
 * tildes) is recognised as the generator writes it.
 */
export function codeBlocks(markdown: string, language: string): Array<string> {
  const blocks: Array<string> = []
  for (const { node } of walk(fromMarkdown(markdown))) {
    if (node.type === 'code' && node.lang === language) blocks.push(node.value)
  }
  return blocks
}

/**
 * The source Markdown a target shows, before placeholders are expanded: the
 * text outside package blocks and the text in the target's own blocks.
 */
export function visibleMarkdown(
  segments: ReadonlyArray<Segment>,
  target: string,
): string {
  return segments
    .flatMap((item) => {
      if (item.type === 'markdown') return [item.text]
      if (item.type === 'package' && item.name === target) {
        return [visibleMarkdown(item.segments, target)]
      }
      return []
    })
    .join('\n')
}
