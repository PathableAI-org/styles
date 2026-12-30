/**
 * The shared `Markdown` service as plain synchronous functions, for the
 * exports of this package. A tagged failure is returned as a `Result`.
 */

import {
  type FrontMatterError,
  type FrontMatterMissing,
  Markdown,
  type MarkdownDocument,
  type MarkdownTree,
  type MarkdownYamlDocument,
  type ParseTreeOptions,
} from '@pathableai/tooling/markdown'
import { Effect, type Result } from 'effect'

export type { MarkdownTree }

/** A node of a Markdown syntax tree, the root included. */
export type MarkdownNode = MarkdownTree | MarkdownTree['children'][number]

let acquired: (typeof Markdown)['Service'] | undefined

// Built on first use, so that importing the package runs no effect.
const service = () =>
  (acquired ??= Effect.runSync(
    Effect.gen(function* () {
      return yield* Markdown
    }).pipe(Effect.provide(Markdown.layer)),
  ))

/** The syntax tree of `text` as given; positions index `text`. */
export const markdownTree = (
  text: string,
  options?: ParseTreeOptions,
): MarkdownTree => Effect.runSync(service().parseTree(text, options))

/** The front matter mapping and body of `text`, or why it has none. */
export const markdownDocument = (
  text: string,
): Result.Result<MarkdownDocument, FrontMatterError> =>
  Effect.runSync(Effect.result(service().parse(text)))

/** The front matter of `text` as a YAML document, or that it has none. */
export const yamlDocument = (
  text: string,
): Result.Result<MarkdownYamlDocument, FrontMatterMissing> =>
  Effect.runSync(Effect.result(service().parseDocument(text)))

/** Where `node` is in its text. Every parsed node has a position. */
export function positionOf(node: MarkdownNode) {
  const { start, end } = node.position ?? {}
  if (start?.offset === undefined || end?.offset === undefined) {
    throw new TypeError(`the Markdown ${node.type} node has no position`)
  }
  return {
    start: { line: start.line, offset: start.offset },
    end: { line: end.line, offset: end.offset },
  }
}
