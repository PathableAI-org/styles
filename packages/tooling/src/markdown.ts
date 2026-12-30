/** Markdown documents, and the YAML front-matter mapping that opens one. */

import { NodeFileSystem } from '@effect/platform-node'
import {
  Context,
  Effect,
  FileSystem,
  Layer,
  PlatformError,
  Predicate,
  Schema,
} from 'effect'
import remarkFrontmatter from 'remark-frontmatter'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import {
  type Document,
  parseDocument as parseYamlDocument,
  parse as parseYaml,
} from 'yaml'

/** There is no front matter, or no `---` line closes it. */
export class FrontMatterMissing extends Schema.TaggedError<FrontMatterMissing>()(
  'FrontMatterMissing',
  {},
) {}

export class FrontMatterInvalidYaml extends Schema.TaggedError<FrontMatterInvalidYaml>()(
  'FrontMatterInvalidYaml',
  { cause: Schema.Defect() },
) {}

export class FrontMatterNotMapping extends Schema.TaggedError<FrontMatterNotMapping>()(
  'FrontMatterNotMapping',
  {},
) {}

/** The front matter does not match the caller's schema. */
export class FrontMatterDecodeError extends Schema.TaggedError<FrontMatterDecodeError>()(
  'FrontMatterDecodeError',
  { cause: Schema.Defect() },
) {}

export class MarkdownReadError extends Schema.TaggedError<MarkdownReadError>()(
  'MarkdownReadError',
  { path: Schema.String, cause: Schema.Defect() },
) {}

export type FrontMatterError =
  FrontMatterMissing | FrontMatterInvalidYaml | FrontMatterNotMapping

export interface MarkdownDocument<FrontMatter = Record<PropertyKey, unknown>> {
  readonly frontMatter: FrontMatter
  readonly body: string
}

const parser = unified().use(remarkParse).use(remarkFrontmatter, ['yaml'])
const plainParser = unified().use(remarkParse)

/** A Markdown syntax tree: the mdast root node. */
export type MarkdownTree = ReturnType<typeof parser.parse>

/** How `parseTree` reads a text. */
export interface ParseTreeOptions {
  /** Whether front matter is its own `yaml` node. Defaults to `true`. */
  readonly frontMatter?: boolean
}

/** A Markdown text split into its front matter document and its body. */
export interface MarkdownYamlDocument {
  /** The front matter as a `yaml` document, which keeps comments. */
  readonly document: Document
  readonly body: string
}

const parseTree = (text: string, options: ParseTreeOptions = {}) =>
  Effect.sync((): MarkdownTree =>
    ((options.frontMatter ?? true) ? parser : plainParser).parse(text),
  )

/** The YAML text of the front matter and the body, with LF line endings. */
const split = Effect.fnUntraced(function* (text: string) {
  // The parser drops a byte order mark, which would shift its offsets.
  const normalised = text.replace(/^\u{FEFF}/u, '').replace(/\r\n?/gu, '\n')
  const node = parser.parse(normalised).children[0]
  const end = node?.position?.end.offset
  if (node?.type !== 'yaml' || end === undefined) {
    return yield* new FrontMatterMissing()
  }
  return { yaml: node.value, body: normalised.slice(end).replace(/^\n/u, '') }
})

const parse = Effect.fn('Markdown.parse')(function* (text: string) {
  const { yaml, body } = yield* split(text)
  const frontMatter: unknown = yield* Effect.try({
    try: (): unknown => parseYaml(yaml),
    catch: (cause) => new FrontMatterInvalidYaml({ cause }),
  })
  if (!Predicate.isObject(frontMatter)) {
    return yield* new FrontMatterNotMapping()
  }
  return { frontMatter, body } satisfies MarkdownDocument
})

const parseDocument = Effect.fn('Markdown.parseDocument')(function* (
  text: string,
) {
  const { yaml, body } = yield* split(text)
  return {
    document: parseYamlDocument(yaml),
    body,
  } satisfies MarkdownYamlDocument
})

const decodeFrontMatter = Effect.fn('Markdown.decodeFrontMatter')(function* <A>(
  text: string,
  schema: Schema.Decoder<A>,
) {
  const { frontMatter, body } = yield* parse(text)
  const decoded = yield* Schema.decodeUnknownEffect(schema)(frontMatter).pipe(
    Effect.mapError((cause) => new FrontMatterDecodeError({ cause })),
  )
  return { frontMatter: decoded, body } satisfies MarkdownDocument<A>
})

export class Markdown extends Context.Service<
  Markdown,
  {
    readonly parse: (
      text: string,
    ) => Effect.Effect<MarkdownDocument, FrontMatterError>
    readonly decodeFrontMatter: <A>(
      text: string,
      schema: Schema.Decoder<A>,
    ) => Effect.Effect<
      MarkdownDocument<A>,
      FrontMatterError | FrontMatterDecodeError
    >
    /**
     * The syntax tree of the text as given: line endings are not normalised,
     * and positions index `text`, except that a leading byte order mark is
     * not counted.
     */
    readonly parseTree: (
      text: string,
      options?: ParseTreeOptions,
    ) => Effect.Effect<MarkdownTree>
    /**
     * Splits the text as `parse` does, without requiring valid YAML or a
     * mapping: YAML errors are in the document's `errors`.
     */
    readonly parseDocument: (
      text: string,
    ) => Effect.Effect<MarkdownYamlDocument, FrontMatterMissing>
    /** Reads a file and parses it. */
    readonly read: (
      path: string,
    ) => Effect.Effect<MarkdownDocument, FrontMatterError | MarkdownReadError>
  }
>()('@pathableai/tooling/Markdown') {
  /** Reads files through whichever `FileSystem` the caller provides. */
  static readonly layerNoDeps = Layer.effect(
    Markdown,
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const read = Effect.fn('Markdown.read')(function* (path: string) {
        const text = yield* fs
          .readFileString(path)
          .pipe(
            Effect.mapError((cause) => new MarkdownReadError({ path, cause })),
          )
        return yield* parse(text)
      })
      return Markdown.of({
        parse,
        decodeFrontMatter,
        parseTree,
        parseDocument,
        read,
      })
    }),
  )

  /** Reads files from disk. */
  static readonly layer = Markdown.layerNoDeps.pipe(
    Layer.provide(NodeFileSystem.layer),
  )

  /** Reads only the given path-to-text entries, never the disk. */
  static readonly layerTest = (files: Readonly<Record<string, string>>) =>
    Markdown.layerNoDeps.pipe(
      Layer.provide(
        FileSystem.layerNoop({
          readFileString: (path) => {
            const text = Object.hasOwn(files, path) ? files[path] : undefined
            return text === undefined
              ? Effect.fail(
                  PlatformError.systemError({
                    _tag: 'NotFound',
                    module: 'FileSystem',
                    method: 'readFileString',
                    pathOrDescriptor: path,
                  }),
                )
              : Effect.succeed(text)
          },
        }),
      ),
    )
}
