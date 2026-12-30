import { NodeFileSystem } from '@effect/platform-node'
import { assert, describe, it, layer } from '@effect/vitest'
import { Effect, FileSystem, Schema } from 'effect'
import { isScalar } from 'yaml'
import { Markdown } from './markdown.ts'

const page = '---\ntitle: Button\norder: 2\n---\n\n# Button\n'
const Front = Schema.Struct({ title: Schema.String, order: Schema.Number })

const files = {
  'pages/button.md': page,
  'pages/broken.md': '---\ntitle: [\n---\n',
}

describe('Markdown', () => {
  layer(Markdown.layerTest(files))('with the test layer', (it) => {
    it.effect('splits front matter from the body', () =>
      Effect.gen(function* () {
        const markdown = yield* Markdown
        const document = yield* markdown.parse(page)
        assert.deepStrictEqual(document, {
          frontMatter: { title: 'Button', order: 2 },
          body: '\n# Button\n',
        })
      }),
    )

    it.effect('reads CRLF text as LF', () =>
      Effect.gen(function* () {
        const markdown = yield* Markdown
        const document = yield* markdown.parse(
          '---\r\ntitle: Button\r\n---\r\nText\r\n',
        )
        assert.deepStrictEqual(document, {
          frontMatter: { title: 'Button' },
          body: 'Text\n',
        })
      }),
    )

    it.effect('ignores a leading byte order mark', () =>
      Effect.gen(function* () {
        const markdown = yield* Markdown
        const withMark = yield* markdown.parse(`\u{FEFF}${page}`)
        assert.deepStrictEqual(withMark, yield* markdown.parse(page))
      }),
    )

    it.effect.each([
      ['no front matter', '# Button\n', 'FrontMatterMissing'],
      ['unclosed front matter', '---\ntitle: a\n', 'FrontMatterMissing'],
      ['invalid YAML', '---\ntitle: [\n---\n', 'FrontMatterInvalidYaml'],
      ['a sequence', '---\n- a\n---\n', 'FrontMatterNotMapping'],
      ['a scalar', '---\njust text\n---\n', 'FrontMatterNotMapping'],
      ['empty front matter', '---\n---\n', 'FrontMatterNotMapping'],
    ] as const)('fails on %s', ([, text, tag]) =>
      Effect.gen(function* () {
        const markdown = yield* Markdown
        const error = yield* Effect.flip(markdown.parse(text))
        assert.strictEqual(error._tag, tag)
      }),
    )

    it.effect('decodes front matter with the given schema', () =>
      Effect.gen(function* () {
        const markdown = yield* Markdown
        const document = yield* markdown.decodeFrontMatter(page, Front)
        assert.deepStrictEqual(document.frontMatter, {
          title: 'Button',
          order: 2,
        })
        assert.strictEqual(document.body, '\n# Button\n')
      }),
    )

    it.effect('fails when front matter does not match the schema', () =>
      Effect.gen(function* () {
        const markdown = yield* Markdown
        const error = yield* Effect.flip(
          markdown.decodeFrontMatter('---\ntitle: 1\norder: 2\n---\n', Front),
        )
        assert.strictEqual(error._tag, 'FrontMatterDecodeError')
      }),
    )

    it.effect('reads and parses a file', () =>
      Effect.gen(function* () {
        const markdown = yield* Markdown
        const document = yield* markdown.read('pages/button.md')
        assert.strictEqual(document.frontMatter['title'], 'Button')
      }),
    )

    it.effect('fails with the path when a file cannot be read', () =>
      Effect.gen(function* () {
        const markdown = yield* Markdown
        const error = yield* Effect.flip(markdown.read('pages/absent.md'))
        assert.strictEqual(error._tag, 'MarkdownReadError')
        if (error._tag === 'MarkdownReadError') {
          assert.strictEqual(error.path, 'pages/absent.md')
        }
      }),
    )

    it.effect('reports the parse failure of a file it read', () =>
      Effect.gen(function* () {
        const markdown = yield* Markdown
        const error = yield* Effect.flip(markdown.read('pages/broken.md'))
        assert.strictEqual(error._tag, 'FrontMatterInvalidYaml')
      }),
    )

    it.effect.each([
      ['LF', '---\ntitle: a\n---\n\n# Button\n'],
      ['CRLF', '---\r\ntitle: a\r\n---\r\n\r\n# Button\r\n'],
    ] as const)('parses a tree whose positions index %s text', ([, text]) =>
      Effect.gen(function* () {
        const markdown = yield* Markdown
        const tree = yield* markdown.parseTree(text)
        assert.deepStrictEqual(
          tree.children.map((node) =>
            text.slice(node.position?.start.offset, node.position?.end.offset),
          ),
          [text.slice(0, text.lastIndexOf('---') + 3), '# Button'],
        )
        assert.deepStrictEqual(
          tree.children.map((node) => node.type),
          ['yaml', 'heading'],
        )
      }),
    )

    it.effect('parses front matter as Markdown when it is turned off', () =>
      Effect.gen(function* () {
        const markdown = yield* Markdown
        const tree = yield* markdown.parseTree(page, { frontMatter: false })
        assert.deepStrictEqual(
          tree.children.map((node) => node.type),
          ['thematicBreak', 'heading', 'heading'],
        )
      }),
    )

    it.effect('keeps the comments of a front matter document', () =>
      Effect.gen(function* () {
        const markdown = yield* Markdown
        const { document, body } = yield* markdown.parseDocument(
          '---\ntitle: Button # shown\n---\nText\n',
        )
        const title = document.get('title', true)
        assert.isTrue(isScalar(title))
        assert.strictEqual(isScalar(title) && title.comment, ' shown')
        assert.strictEqual(body, 'Text\n')
      }),
    )

    it.effect('fails when there is no front matter document', () =>
      Effect.gen(function* () {
        const markdown = yield* Markdown
        const error = yield* Effect.flip(markdown.parseDocument('# Button\n'))
        assert.strictEqual(error._tag, 'FrontMatterMissing')
      }),
    )
  })

  it.effect('reads real files with the live layer', () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      const directory = yield* fs.makeTempDirectoryScoped()
      const path = `${directory}/page.md`
      yield* fs.writeFileString(path, page)
      const document = yield* Markdown.use((markdown) =>
        markdown.read(path),
      ).pipe(Effect.provide(Markdown.layer))
      assert.deepStrictEqual(document.frontMatter, {
        title: 'Button',
        order: 2,
      })
    }).pipe(Effect.provide(NodeFileSystem.layer)),
  )
})
