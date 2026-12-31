import { assert, describe, expect, it } from '@effect/vitest'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { Effect } from 'effect'
import { stringify } from 'yaml'

import {
  ComponentDocsError,
  fence,
  findPlaceholders,
  internalOnly,
  readEntryPoint,
  readPages,
  render,
  renderBehaviour,
  renderClassNamePage,
  renderEntryPoint,
  renderIndex,
  renderTarget as renderFiles,
  rewritePageLinks,
  rewriteReactLinks,
  type Page,
  segment,
  stateTitle,
  storyName,
  storyNames,
  storybookDocsPath,
  storybookOnly,
} from '@pathableai/component-pages'
import { layer as cliLayer, main as cliMain } from './cli.ts'
import { coverageOf, examplesOf } from './sources.ts'
import {
  behaviourOfPage,
  cssFilesFor,
  gatherTarget,
  reactRuleProblems,
  renderTarget,
  writeFiles,
} from './write.ts'

/** The value, asserted to be there. */
function defined<T>(value: T | null | undefined): T {
  assert.exists(value)
  return value
}

/** The CLI's typed failure on `argv`; the test fails when it succeeds. */
const cliFailure = (argv: ReadonlyArray<string>) =>
  cliMain(argv).pipe(Effect.provide(cliLayer), Effect.flip)

type PageSources = Parameters<typeof render>[2]

/** A Storybook render of a page that has a stories file. */
const withStories = (
  source: Parameters<typeof render>[0],
  target: 'storybook',
  sources: PageSources,
) => {
  const { mdx, stories } = render(source, target, sources)
  return { mdx, stories: defined(stories) }
}

/** One variant value, loose on purpose: tests write malformed bindings. */
interface Value {
  value: string
  description: string
  styles: string
  react?: unknown
}

interface Axis {
  axis: string
  default: string
  values: [Value, Value]
}

const STATIC_PUBLIC = {
  styles: { behaviour: 'static', visibility: 'public' },
  react: { behaviour: 'static', visibility: 'public' },
}

const frontMatter = '---\nname: Widget\nslug: widget\n---\n\n'
const page = (body: string): Page => ({
  slug: 'widget',
  file: 'widget.md',
  markdown: `${frontMatter}${body}`,
  body,
  data: { name: 'Widget' },
})

/** The front matter block of `data`, as the page's Markdown starts. */
const matterOf = (data: unknown) => `---\n${stringify(data)}---\n\n`

/** A page whose Markdown front matter is `data`, as readPages() makes one. */
const pageWith = (body: string, data: Record<string, unknown>): Page => ({
  ...page(body),
  markdown: `${matterOf(data)}${body}`,
  data,
})

/** `data` without `implementations`: no target ships it. */
const withoutImplementations = ({
  implementations: _declared,
  ...data
}: Record<string, unknown>) => data

/** `data` without the React declarations: the front matter of the styles page. */
const withoutReact = ({
  react: _declared,
  ...data
}: Record<string, unknown>): Record<string, unknown> => ({
  ...data,
  ...(data['variants'] !== undefined && {
    variants: (
      data['variants'] as Array<{ values: Array<Record<string, unknown>> }>
    ).map((axis) => ({
      ...axis,
      values: axis.values.map(({ react: _bound, ...entry }) => entry),
    })),
  }),
})

const fixtures = new Map([
  [
    'loud',
    { description: 'The loud one.', html: '<p class="w w--loud">Hi</p>\n' },
  ],
  ['quiet', { description: undefined, html: '<p class="w">Hi</p>\n' }],
])
const examples = new Map([
  ['loud', "import { W } from 'w'\n\n;<W loud>Hi</W>\n"],
  ['quiet', "import { W } from 'w'\n\n;<W>Hi</W>\n"],
])
/** An example as readers see it: without the `;` Prettier opens it with. */
const shown = (source: string) => source.replace('\n;<', '\n<')
const guarantees =
  '### React guarantees\n\nShared guarantees.\n\n- **One**: a.\n'
const stylesPage =
  '## Styles page\n\nSee `@pathableai/styles/components/{{slug}}.md`.\n'
const stylesOnly = { fixtures, examples: undefined }
const covered = {
  fixtures,
  examples,
  covered: new Set(['widget']),
  guarantees,
  stylesPage,
}

/** The problems a render reports, or [] when it succeeds. */
function problems(fn: () => unknown): ReadonlyArray<string> {
  try {
    fn()
    return []
  } catch (error) {
    if (!(error instanceof ComponentDocsError)) throw error
    return error.problems
  }
}

describe('component docs: unconverted pages', () => {
  it('renders a page with no placeholder to itself, byte for byte', () => {
    const source = page('# Widget\n\n```html\n<p class="w">Hi</p>\n```\n\n\n')
    assert.strictEqual(render(source, 'styles', stylesOnly), source.markdown)
  })

  it('renders every source page without placeholders to itself', () => {
    for (const source of readPages()) {
      if (findPlaceholders(source.markdown).placeholders.length > 0) continue
      assert.strictEqual(
        render(source, 'styles', stylesOnly),
        source.markdown,
        source.file,
      )
    }
  })
})

describe('component docs: placeholders', () => {
  const body =
    '# Widget\n\nIntro.\n\n<!-- example: loud -->\n\n## States\n\n<!-- examples -->\n\n## End\n'

  it('puts the fixture in an html block for the styles package', () => {
    assert.strictEqual(
      render(page(body), 'styles', stylesOnly),
      `${frontMatter}# Widget\n\nIntro.\n\n\`\`\`html\n<p class="w w--loud">Hi</p>\n\`\`\`\n\n## States\n\n### Loud\n\nThe loud one.\n\n\`\`\`html\n<p class="w w--loud">Hi</p>\n\`\`\`\n\n### Quiet\n\n\`\`\`html\n<p class="w">Hi</p>\n\`\`\`\n\n## End\n`,
    )
  })

  it("puts every .jsx example in a jsx block without Prettier's opening `;`, with no HTML example", () => {
    const output = render(
      page(`${body}\n## Guarantees\n\nOne.\n`),
      'react',
      covered,
    )
    for (const source of examples.values()) {
      assert.ok(
        output.includes(`\`\`\`jsx\n${shown(source).trimEnd()}\n\`\`\``),
      )
    }
    assert.ok(!output.includes(';<'))
    assert.ok(!output.includes('```html'))
    assert.ok(!output.includes('<p class'))
  })

  it('leaves a placeholder inside a code block untouched', () => {
    const inCode =
      '# Widget\n\n<!-- example: quiet -->\n\n```md\n<!-- example: missing -->\n<!-- examples -->\n```\n'
    const output = render(page(inCode), 'styles', stylesOnly)
    assert.ok(
      output.includes(
        '```md\n<!-- example: missing -->\n<!-- examples -->\n```',
      ),
    )
  })

  it('leaves other HTML comments alone', () => {
    const source = page('# Widget\n\n<!-- a note for authors -->\n')
    assert.strictEqual(render(source, 'styles', stylesOnly), source.markdown)
  })

  it('fails on a placeholder naming a missing fixture', () => {
    expect(
      problems(() =>
        render(
          page('# Widget\n\n<!-- example: gone -->\n'),
          'styles',
          stylesOnly,
        ),
      ),
    ).toStrictEqual([
      'line 8: "<!-- example: gone -->" names no fixture: fixtures/widget/gone.html does not exist',
    ])
  })

  it("fails when a covered folder lacks one state's .jsx", () => {
    const partial = { ...covered, examples: new Map([['loud', 'x']]) }
    const source = page('# Widget\n\n<!-- example: loud -->\n\n## Guarantees\n')
    expect(
      problems(() =>
        render(source, 'react', {
          ...partial,
          problems: reactRuleProblems(
            source,
            partial.fixtures,
            partial.examples,
          ),
        }),
      ),
    ).toStrictEqual([
      'fixtures/widget/quiet.html: no quiet.jsx React example; a folder with any React example needs one for every fixture',
    ])
  })

  it('fails on <!-- examples --> with no fixtures', () => {
    const none = { fixtures: new Map(), examples: undefined }
    assert.strictEqual(
      problems(() => render(page('<!-- examples -->\n'), 'styles', none))
        .length,
      1,
    )
  })

  it('fails on a placeholder that is not on its own top-level line', () => {
    assert.match(
      problems(() => segment('Text <!-- example: loud --> more.\n'))[0] ?? '',
      /not inside a paragraph/u,
    )
    assert.match(
      problems(() => segment('- item\n\n  <!-- examples -->\n'))[0] ?? '',
      /not inside a listItem/u,
    )
  })

  it('fails on a malformed placeholder', () => {
    assert.strictEqual(
      problems(() => segment('<!-- example: Loud State -->\n')).length,
      1,
    )
    assert.strictEqual(
      problems(() => segment('<!-- examples all -->\n')).length,
      1,
    )
    assert.strictEqual(
      problems(() => segment('<!-- package: vue -->\n')).length,
      1,
    )
  })
})

describe('component docs: package blocks', () => {
  const body =
    '# Widget\n\nShared.\n\n<!-- package: styles -->\n\nStyles only.\n\n<!-- /package -->\n\n<!-- package: react -->\n\nReact only.\n\n<!-- /package -->\n\n## Guarantees\n\nAfter.\n'

  it('keeps a block for its own package and drops the other', () => {
    assert.strictEqual(
      render(page(body), 'styles', stylesOnly),
      `${frontMatter}# Widget\n\nShared.\n\nStyles only.\n\n## Guarantees\n\nAfter.\n`,
    )
    assert.strictEqual(
      render(page(body), 'react', {
        ...covered,
        guarantees: 'G.',
        stylesPage: '',
      }),
      `${frontMatter}# Widget\n\nShared.\n\nReact only.\n\n## Guarantees\n\nAfter.\n\nG.\n`,
    )
  })

  it('fails on a block that is never closed', () => {
    expect(
      problems(() => segment('<!-- package: react -->\n\nA\n')),
    ).toStrictEqual([
      'line 1: "<!-- package: react -->" is never closed with "<!-- /package -->"',
    ])
  })

  it('fails on a close with no open block', () => {
    expect(problems(() => segment('A\n\n<!-- /package -->\n'))).toStrictEqual([
      'line 3: "<!-- /package -->" closes no open package block',
    ])
  })

  it('fails on nested blocks', () => {
    const nested =
      '<!-- package: react -->\n\n<!-- package: styles -->\n\n<!-- /package -->\n'
    assert.match(problems(() => segment(nested))[0] ?? '', /opens inside/u)
  })
})

describe('component docs: Storybook', () => {
  const body =
    '# Widget\n\n<!-- example: loud -->\n\n<!-- package: react -->\n\nR.\n\n<!-- /package -->\n'

  it('writes one hidden story per fixture with its verbatim HTML and no React when the folder has no React examples', () => {
    const { stories } = withStories(page(body), 'storybook', stylesOnly)
    assert.ok(!stories.includes('Fixtures/'))
    assert.ok(stories.includes('title: "Component examples/widget"'))
    assert.ok(stories.includes("tags: ['!autodocs', '!dev']"))
    assert.ok(stories.includes('export const Loud = {'))
    assert.ok(stories.includes('export const Quiet = {'))
    assert.ok(!stories.includes('react'))
  })

  it("adds each state's React example, without Prettier's opening `;`, after its HTML when the folder has React examples", () => {
    const { stories } = withStories(page(body), 'storybook', covered)
    for (const [state, source] of examples) {
      const name = state === 'loud' ? 'Loud' : 'Quiet'
      const html = JSON.stringify(defined(fixtures.get(state)).html)
      assert.ok(
        stories.includes(
          `export const ${name} = {\n  render: () => ${html},\n  parameters: {\n    componentDocs: {\n      html: ${html},\n      react: ${JSON.stringify(shown(source))},\n    },`,
        ),
      )
    }
  })

  it('fails naming the missing example when a state has no React example', () => {
    const partial = { ...covered, examples: new Map([['loud', 'x']]) }
    expect(
      problems(() =>
        render(page(body), 'storybook', {
          ...partial,
          problems: reactRuleProblems(
            page(body),
            partial.fixtures,
            partial.examples,
          ),
        }),
      ),
    ).toStrictEqual([
      'fixtures/widget/quiet.html: no quiet.jsx React example; a folder with any React example needs one for every fixture',
    ])
  })

  it('renders each story in a fullscreen layout with a 1.25rem gutter', () => {
    const { stories } = withStories(page(body), 'storybook', covered)
    assert.ok(stories.includes("parameters: { layout: 'fullscreen' }"))
    assert.ok(stories.includes('<div style="padding: 1.25rem">'))
    const html = [...stories.matchAll(/ {6}html: (".*"),\n/gu)].map(
      (m) => JSON.parse(defined(m[1])) as string,
    )
    assert.ok(html.length > 0)
    for (const markup of html) assert.ok(!markup.includes('padding: 1.25rem'))
  })

  it('leaves stories and page without React content when the folder has no React examples', () => {
    const { mdx, stories } = withStories(page(body), 'storybook', stylesOnly)
    assert.ok(!stories.includes('react'))
    assert.ok(!mdx.includes('<PackageNote'))
    assert.ok(!mdx.includes('R.'))
  })

  // Expected output captured from the renderer at base commit 0fb5804.
  it('renders a page without React examples byte for byte as the base renderer did', () => {
    const { mdx, stories } = withStories(page(body), 'storybook', {
      ...stylesOnly,
      storybookBlocks: '../.storybook/component-docs-blocks',
    })
    assert.strictEqual(
      mdx,
      [
        '{/* Generated by scripts/component-docs from components/widget.md. Do not edit. */}',
        '',
        "import { Canvas, Markdown, Meta } from '@storybook/addon-docs/blocks'",
        "import { CodeTabs, PackageNote } from '../.storybook/component-docs-blocks'",
        "import * as Stories from './widget.stories'",
        '',
        '<Meta title="Component pages/Widget" />',
        '',
        '<Markdown>{"# Widget"}</Markdown>',
        '',
        '<Canvas of={Stories.Loud} sourceState="none" />',
        '',
        '<CodeTabs of={Stories.Loud} />',
        '',
      ].join('\n'),
    )
    assert.strictEqual(
      stories,
      [
        '// Generated by scripts/component-docs from fixtures/widget/. Do not edit.',
        '',
        'export default {',
        '  title: "Component examples/widget",',
        "  tags: ['!autodocs', '!dev'],",
        "  parameters: { layout: 'fullscreen' },",
        '  decorators: [',
        '    (story) => `<div style="padding: 1.25rem">${story()}</div>`,',
        '  ],',
        '}',
        '',
        'export const Loud = {',
        '  render: () => "<p class=\\"w w--loud\\">Hi</p>\\n",',
        '  parameters: {',
        '    componentDocs: {',
        '      html: "<p class=\\"w w--loud\\">Hi</p>\\n",',
        '    },',
        '  },',
        '}',
        '',
        'export const Quiet = {',
        '  render: () => "<p class=\\"w\\">Hi</p>\\n",',
        '  parameters: {',
        '    componentDocs: {',
        '      html: "<p class=\\"w\\">Hi</p>\\n",',
        '    },',
        '  },',
        '}',
        '',
      ].join('\n'),
    )
  })

  it('resolves placeholders inside a React block only when the folder has React examples', () => {
    const inReact = (inner: string) =>
      `# Widget\n\n<!-- package: react -->\n\n${inner}\n\n<!-- /package -->\n`
    const { mdx } = render(
      page(inReact('<!-- example: loud -->')),
      'storybook',
      covered,
    )
    assert.match(
      mdx,
      /<PackageNote name="react">\n\n<Canvas of=\{Stories\.Loud\} sourceState="none" \/>\n\n<CodeTabs of=\{Stories\.Loud\} \/>\n\n<\/PackageNote>/u,
    )
    assert.ok(
      render(
        page(inReact('<!-- examples -->')),
        'storybook',
        covered,
      ).mdx.includes('<CodeTabs of={Stories.Quiet} />'),
    )
    const missing = page(inReact('<!-- example: missing -->'))
    assert.match(
      problems(() => render(missing, 'storybook', covered)).join('\n'),
      /names no fixture/u,
    )
    assert.doesNotThrow(() => render(missing, 'storybook', stylesOnly))
  })

  it('turns an example into a preview and code tabs, and marks package blocks', () => {
    const { mdx } = render(page(body), 'storybook', stylesOnly)
    assert.ok(mdx.includes('<Meta title="Component pages/Widget" />'))
    assert.ok(mdx.includes('<Canvas of={Stories.Loud} sourceState="none" />'))
    assert.ok(mdx.includes('<CodeTabs of={Stories.Loud} />'))
    assert.ok(!mdx.includes('slug: widget\n---'))
  })

  it('shows React-only content, labelled, only on a page with React examples', () => {
    const { mdx } = render(page(body), 'storybook', covered)
    assert.ok(mdx.includes('<CodeTabs of={Stories.Loud} />'))
    assert.ok(
      mdx.includes('<PackageNote name="react">\n\n<Markdown>{"R."}</Markdown>'),
    )
  })
})

describe('component docs: Storybook sections', () => {
  it('puts each kind of page in its own section', () => {
    const body = '<!-- example: loud -->\n'
    const titleOf = (kind: string) =>
      render(
        { ...page(body), data: { name: 'Widget', kind } },
        'storybook',
        stylesOnly,
      ).mdx.match(/<Meta title="([^"]*)"/u)?.[1]
    assert.strictEqual(titleOf('token'), 'Design tokens/Widget')
    assert.strictEqual(titleOf('utility'), 'Utilities/Widget')
    assert.strictEqual(titleOf('static'), 'Component pages/Widget')
    assert.strictEqual(titleOf('settings'), 'Settings/Widget')
  })
})

describe('component docs: settings pages', () => {
  const settings = {
    slug: 'settings-widget',
    file: 'settings-widget.md',
    markdown:
      '---\nname: Widget\nslug: settings-widget\nkind: settings\n---\n\n# Widget\n\nSee [Overview](settings.md).\n',
    body: '# Widget\n\nSee [Overview](settings.md).\n',
    data: { name: 'Widget', kind: 'settings' },
  }
  const overview = {
    ...settings,
    slug: 'settings',
    file: 'settings.md',
    data: { name: 'Overview', kind: 'settings' },
  }
  const noSources = { fixtures: new Map() }

  it('renders an MDX page with no stories file, imports or previews', () => {
    const { mdx, stories } = render(settings, 'storybook', noSources)
    assert.strictEqual(stories, undefined)
    assert.ok(mdx.includes('<Meta title="Settings/Widget" />'))
    assert.ok(!mdx.includes('Canvas'))
    assert.ok(!mdx.includes('Stories'))
    assert.ok(!mdx.includes('component-docs-blocks'))
    assert.ok(mdx.includes('<Markdown>'))
  })

  it('rewrites a link to another settings page to its docs route', () => {
    const titles = new Map([['settings', 'Settings/Overview']])
    const { mdx } = render(settings, 'storybook', { ...noSources, titles })
    assert.ok(mdx.includes('/docs/settings-overview--docs'))
  })

  it('is for the Storybook only: the styles and React targets skip it', async () => {
    assert.ok(storybookOnly(settings))
    assert.ok(!storybookOnly(page('Text.\n')))
    const options = { pages: [settings, overview], coverage: new Map() }
    expect([...(await renderTarget('styles', options)).keys()]).toStrictEqual(
      [],
    )
    expect([...(await renderTarget('react', options)).keys()]).toStrictEqual([])
    const storybook = await renderTarget('storybook', options)
    expect([...storybook.keys()].sort()).toStrictEqual([
      'settings-widget.mdx',
      'settings.mdx',
    ])
    assert.ok(
      defined(storybook.get('settings-widget.mdx')).includes(
        '/docs/settings-overview--docs',
      ),
    )
  })
})

describe('component docs: links between pages in Storybook', () => {
  const titles = new Map([
    ['utilities-border', 'Utilities/Border'],
    ['tokens-color-state-tokens', 'Design tokens/Color state tokens'],
    ['button', 'Component pages/Button'],
  ])

  it('turns a title into the docs id Storybook gives it', () => {
    assert.strictEqual(
      storybookDocsPath('Utilities/Border'),
      '/docs/utilities-border--docs',
    )
    assert.strictEqual(
      storybookDocsPath('Design tokens/Color state tokens'),
      '/docs/design-tokens-color-state-tokens--docs',
    )
  })

  it('rewrites relative page links, with or without an anchor', () => {
    const text =
      '[a](utilities-border.md), [b](./button.md#variants), [c](tokens-color-state-tokens.md#x-y)'
    assert.strictEqual(
      rewritePageLinks(text, titles),
      '[a](/docs/utilities-border--docs), [b](/docs/component-pages-button--docs#variants), [c](/docs/design-tokens-color-state-tokens--docs#x-y)',
    )
  })

  it('leaves other links, unknown pages and fenced code alone', () => {
    const text = [
      '[x](https://example.com/a.md) [y](missing.md) [z](#top)',
      '',
      '```md',
      '[a](utilities-border.md)',
      '```',
    ].join('\n')
    assert.strictEqual(rewritePageLinks(text, titles), text)
  })

  it('rewrites in the Storybook page only, and keeps .md for the styles page', () => {
    const body =
      '<!-- example: loud -->\n\nSee [Border](utilities-border.md#widths).\n'
    const withTitles = { ...stylesOnly, titles }
    const { mdx } = render(page(body), 'storybook', withTitles)
    assert.ok(mdx.includes('(/docs/utilities-border--docs#widths)'))
    assert.ok(!mdx.includes('utilities-border.md'))
    const markdown = render(page(body), 'styles', withTitles)
    assert.ok(markdown.includes('(utilities-border.md#widths)'))
  })
})

describe('component docs: helpers', () => {
  it('names states and stories from file names', () => {
    assert.strictEqual(stateTitle('no-actions'), 'No actions')
    assert.strictEqual(storyName('no-actions'), 'NoActions')
  })

  it('uses a fence longer than any backtick run in the code', () => {
    assert.strictEqual(fence('md', 'a ``` b\n'), '````md\na ``` b\n````')
  })

  it('writes files and removes stale ones', () => {
    const dir = mkdtempSync(join(tmpdir(), 'component-docs-'))
    try {
      writeFileSync(join(dir, 'old.md'), 'old')
      writeFileSync(join(dir, 'keep.txt'), 'not ours')
      writeFiles(dir, new Map([['a.md', 'A\n']]), /\.md$/u)
      assert.strictEqual(readFileSync(join(dir, 'a.md'), 'utf8'), 'A\n')
      assert.strictEqual(
        readFileSync(join(dir, 'keep.txt'), 'utf8'),
        'not ours',
      )
      assert.throws(() => readFileSync(join(dir, 'old.md')))
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('component docs: pre-push review fixes', () => {
  it('lets a styles block show a state the React page does not', () => {
    const body =
      '# Widget\n\n<!-- package: styles -->\n\n<!-- example: quiet -->\n\n<!-- /package -->\n\n<!-- example: loud -->\n\n## Guarantees\n'
    const react = render(page(body), 'react', covered)
    assert.ok(react.includes('<W loud>'))
    assert.ok(!react.includes('<W>Hi'))
    assert.ok(render(page(body), 'styles', covered).includes('w">Hi'))
  })

  it('makes no React page from a page without placeholders', () => {
    assert.match(
      problems(() =>
        render(page('# Widget\n\n```html\n<p>Hi</p>\n```\n'), 'react', covered),
      )[0] ?? '',
      /must take its examples from the fixtures/u,
    )
  })

  it('cites source line numbers in Storybook problems', () => {
    assert.match(
      problems(() =>
        render(
          page('# Widget\n\n<!-- example: gone -->\n'),
          'storybook',
          covered,
        ),
      )[0] ?? '',
      /^line 8:/u,
    )
  })

  it('gives a state that starts with a digit a valid story name', () => {
    assert.strictEqual(storyName('2-up'), 'State2Up')
  })
})

describe('component docs: one live preview per story', () => {
  it('previews a state shown twice only once', () => {
    const { mdx } = render(
      page('# Widget\n\n<!-- example: loud -->\n\n<!-- examples -->\n'),
      'storybook',
      covered,
    )
    assert.strictEqual(mdx.match(/<Canvas of=\{Stories\.Loud\}/gu)?.length, 1)
    assert.strictEqual(
      mdx.match(/<CodeTabs of=\{Stories\.Loud\} \/>/gu)?.length,
      2,
    )
  })
})

describe('component docs: story export names', () => {
  it('fails on two states that give the same story name, naming both', () => {
    expect(
      problems(() => storyNames('widget', ['foo-1', 'foo1'])),
    ).toStrictEqual([
      'fixtures/widget/foo-1.html and foo1.html both give the story name "Foo1"; rename one',
    ])
    assert.strictEqual(
      problems(() => storyNames('widget', ['2-up', 'state-2-up'])).length,
      1,
    )
  })

  it('fails on a state that gives an invalid identifier', () => {
    assert.match(
      problems(() => storyNames('widget', ['two.up']))[0] ?? '',
      /"Two\.up", which is not a valid identifier/u,
    )
  })

  it('fails the Storybook render before writing anything', () => {
    const clashing = {
      ...stylesOnly,
      fixtures: new Map([
        ['foo-1', { html: '<p>A</p>\n' }],
        ['foo1', { html: '<p>B</p>\n' }],
      ]),
    }
    assert.match(
      problems(() => render(page('# Widget\n'), 'storybook', clashing))[0] ??
        '',
      /both give the story name "Foo1"/u,
    )
  })
})

describe('component docs: variants placeholder', () => {
  const variants: [Axis] = [
    {
      axis: 'tone',
      default: 'plain',
      values: [
        {
          value: 'plain',
          description: 'Most places.',
          styles: 'none',
          react: { prop: 'tone', value: 'plain' },
        },
        {
          value: 'loud',
          description: 'Shouting | and more.',
          styles: 'w--loud',
          react: { prop: 'tone', value: 'loud' },
        },
      ],
    },
  ]
  const declaration = {
    export: 'Widget',
    props: [{ name: 'label', description: 'The label | text.' }],
  }
  const staticPage = (
    body: string,
    overrides: unknown = variants,
    react: unknown = declaration,
  ) =>
    pageWith(body, {
      name: 'Widget',
      kind: 'component',
      implementations: STATIC_PUBLIC,
      variants: overrides,
      react,
    })
  const body =
    '# Widget\n\n## Variants\n\n<!-- variants -->\n\n<!-- css-files -->\n\n## End\n'
  const table =
    '| Axis | Value | Class | What it is for |\n| --- | --- | --- | --- |\n| tone | `plain` | none | Most places. |\n| tone | `loud` | `w--loud` | Shouting \\| and more. |'
  const reactTable =
    '| Axis | Value | Class | React | What it is for |\n| --- | --- | --- | --- | --- |\n| tone | `plain` | none | `tone="plain"` | Most places. |\n| tone | `loud` | `w--loud` | `tone="loud"` | Shouting \\| and more. |'
  const propsSection =
    "## Props\n\n`Widget` from `@pathableai/react`.\n\n| Prop | Values | Description |\n| --- | --- | --- |\n| `label` | — | The label \\| text. |\n| `tone` | `'plain'`, `'loud'` (default `'plain'`) | The `tone` variant; see Variants. |"
  const withValues = (values: Array<unknown>) => [{ ...variants[0], values }]

  it('renders the table on the styles, react and storybook targets', () => {
    const sources = {
      ...covered,
      guarantees: 'G.',
      stylesPage: '',
      cssFiles: [],
    }
    const expected = `${matterOf(withoutImplementations(withoutReact(staticPage(body).data)))}# Widget\n\n## Variants\n\n${table}\n\n`
    assert.ok(
      render(staticPage(body), 'styles', {
        ...stylesOnly,
        cssFiles: ['base.css'],
      }).startsWith(expected),
    )
    assert.strictEqual(
      render(staticPage(`${body}\n## Guarantees\n`), 'react', sources),
      `${matterOf(withoutImplementations(staticPage(body).data))}# Widget\n\n${propsSection}\n\n## Variants\n\n${reactTable}\n\n## End\n\n## Guarantees\n\nG.\n`,
    )
    const { mdx } = render(staticPage(body), 'storybook', stylesOnly)
    assert.match(mdx, /\| tone \| `plain` \| none \| Most places\. \|/u)
    assert.notMatch(mdx, /<!-- variants -->/u)
  })

  it('fails a value with no description', () => {
    const values = withValues([{ value: 'plain', styles: 'none' }])
    for (const target of ['styles', 'react', 'storybook'] as const) {
      assert.match(
        problems(() =>
          render(staticPage(body, values), target, {
            ...covered,
            cssFiles: ['base.css'],
          }),
        ).join('\n'),
        /widget: variant "tone=plain": no description/u,
      )
    }
  })

  it('fails a value with no styles binding', () => {
    const values = withValues([{ value: 'loud', description: 'Shouting.' }])
    assert.match(
      problems(() =>
        render(staticPage(body, values), 'styles', {
          ...stylesOnly,
          cssFiles: ['base.css'],
        }),
      ).join('\n'),
      /variant "tone=loud": no styles binding/u,
    )
  })

  it('fails a value that is a bare string', () => {
    assert.match(
      problems(() =>
        render(
          staticPage(body, withValues(['plain'])),
          'storybook',
          stylesOnly,
        ),
      ).join('\n'),
      /variant "tone=plain": each value must be an object with "value", "description" and "styles"/u,
    )
  })

  it('is required once on a static page with variants', () => {
    for (const text of ['# Widget\n', `${body}\n<!-- variants -->\n`]) {
      assert.match(
        problems(() => render(staticPage(text), 'storybook', stylesOnly)).join(
          '\n',
        ),
        /needs exactly one "<!-- variants -->"/u,
      )
    }
  })

  it('fails an axis with no values list', () => {
    const axes = [{ axis: 'tone', default: 'plain' }]
    assert.match(
      problems(() =>
        render(staticPage(body, axes), 'storybook', stylesOnly),
      ).join('\n'),
      /widget: variant axis "tone" has no "values" list/u,
    )
  })

  it('must sit in the Variants section', () => {
    const elsewhere = body.replace('## Variants', '## Other')
    assert.match(
      problems(() =>
        render(staticPage(elsewhere), 'storybook', stylesOnly),
      ).join('\n'),
      /line \d+: "<!-- variants -->" must be in the "## Variants" section/u,
    )
  })

  it('is only for static pages', () => {
    assert.match(
      problems(() =>
        render(
          { ...staticPage(body), data: { name: 'Widget' } },
          'storybook',
          stylesOnly,
        ),
      ).join('\n'),
      /only for static pages/u,
    )
  })

  it('is an error inside a package block, and takes no argument', () => {
    assert.match(
      problems(() =>
        segment(
          '<!-- package: styles -->\n\n<!-- variants -->\n\n<!-- /package -->\n',
        ),
      ).join('\n'),
      /top level, outside package blocks/u,
    )
    assert.match(
      problems(() => segment('<!-- variants: all -->\n')).join('\n'),
      /takes no argument/u,
    )
  })
})

describe('component docs: react declarations', () => {
  const variants: [Axis] = [
    {
      axis: 'tone',
      default: 'plain',
      values: [
        {
          value: 'plain',
          description: 'Most places.',
          styles: 'none',
          react: { prop: 'tone', value: 'plain' },
        },
        {
          value: 'loud',
          description: 'Shouting.',
          styles: 'w--loud',
          react: { prop: 'tone', value: 'loud' },
        },
      ],
    },
  ]
  const declaration = {
    export: 'Widget',
    props: [{ name: 'label', description: 'The label.' }],
  }
  const body = '# Widget\n\n## Variants\n\n<!-- variants -->\n\n## Guarantees\n'
  const renderReact = (data: Record<string, unknown>, text = body) =>
    render(
      pageWith(text, {
        name: 'Widget',
        kind: 'component',
        implementations: STATIC_PUBLIC,
        variants,
        react: declaration,
        ...data,
      }),
      'react',
      covered,
    )
  const failure = (data: Record<string, unknown>, text?: string) =>
    problems(() => renderReact(data, text)).join('\n')
  const withBinding = (react: unknown, which = 1) => [
    {
      ...variants[0],
      values: variants[0].values.map((entry, index) =>
        index === which ? { ...entry, react } : entry,
      ),
    },
  ]

  it('puts Props before Variants, outside code, and fails with no Variants', () => {
    const fenced =
      '# Widget\n\n```md\n## Variants\n```\n\n## Variants\n\n<!-- variants -->\n\n## Guarantees\n'
    const output = renderReact({}, fenced)
    assert.ok(output.indexOf('## Props') > output.indexOf('```\n\n'))
    assert.ok(output.indexOf('## Props') < output.lastIndexOf('## Variants'))
    assert.match(
      failure(
        { variants: [] },
        '# Widget\n\n<!-- examples -->\n\n## Guarantees\n',
      ),
      /no "## Variants" heading/u,
    )
  })

  it('fails a covered page with no react field or a malformed one', () => {
    assert.match(failure({ react: undefined }), /widget: .*needs a "react"/u)
    for (const react of [null, 'Widget', ['Widget']]) {
      assert.match(failure({ react }), /"react" must be an object/u)
    }
    assert.match(
      failure({ react: { export: '', props: [] } }),
      /react\.export must be/u,
    )
    assert.match(
      failure({ react: { export: 'a b', props: [] } }),
      /react\.export must be/u,
    )
    assert.match(
      failure({ react: { export: 'Widget' } }),
      /react\.props must be a list/u,
    )
    expect(
      problems(() =>
        renderReact({
          react: { export: 'Widget', props: [] },
        }),
      ),
    ).toStrictEqual([])
  })

  it('fails a prop with no name or description, and a duplicate', () => {
    const props = (list: unknown) => ({
      react: { export: 'Widget', props: list },
    })
    assert.match(
      failure(props([{ description: 'x' }])),
      /needs a non-empty "name"/u,
    )
    assert.match(
      failure(props([{ name: 'a' }])),
      /prop "a" has no description/u,
    )
    assert.match(
      failure(
        props([
          { name: 'a', description: 'x' },
          { name: 'a', description: 'y' },
        ]),
      ),
      /prop "a" is declared twice/u,
    )
  })

  it('fails a declared prop that is also a variant prop', () => {
    assert.match(
      failure({
        react: {
          export: 'Widget',
          props: [{ name: 'tone', description: 'x' }],
        },
      }),
      /variant "tone=plain" binds the React prop "tone", which react\.props also declares/u,
    )
  })

  it('fails a variant value with a missing or malformed binding', () => {
    for (const react of [
      undefined,
      { prop: 'tone' },
      { prop: 'tone', value: 1 },
    ]) {
      assert.match(
        failure({ variants: withBinding(react) }),
        /variant "tone=loud" needs a react binding/u,
      )
    }
  })

  it('fails values of one axis bound to different props or the same value', () => {
    assert.match(
      failure({ variants: withBinding({ prop: 'size', value: 'loud' }) }),
      /variant "tone=loud" binds the React prop "size", but the axis's other values bind "tone"/u,
    )
    assert.match(
      failure({ variants: withBinding({ prop: 'tone', value: 'plain' }) }),
      /variant "tone=loud" binds the React value "plain", which "tone=plain" binds too/u,
    )
  })

  it('renders each additional export after the main export, without variant rows', () => {
    const extra = {
      export: 'WidgetGroup',
      classes: ['pathable-widget-group'],
      props: [{ name: 'items', description: 'The items.' }],
    }
    const output = renderReact({
      react: { ...declaration, 'additional-exports': [extra] },
    })
    const props = output.slice(output.indexOf('## Props'))
    assert.match(
      props,
      /`Widget` from `@pathableai\/react`\.[\s\S]*\| `tone` [\s\S]*`WidgetGroup` from `@pathableai\/react`\.\n\n\| Prop \| Values \| Description \|\n\| --- \| --- \| --- \|\n\| `items` \| — \| The items\. \|/u,
    )
    assert.strictEqual(props.split('| `tone` ').length, 2)
  })

  it('fails a malformed additional export, a duplicate prop or a repeated export name', () => {
    const additional = (list: unknown) => ({
      react: { ...declaration, 'additional-exports': list },
    })
    assert.match(
      failure(additional('WidgetGroup')),
      /react\.additional-exports must be a list/u,
    )
    assert.match(
      failure(additional(['WidgetGroup'])),
      /react\.additional-exports\[0\] must be an object/u,
    )
    assert.match(
      failure(
        additional([{ export: 'a b', classes: ['pathable-x'], props: [] }]),
      ),
      /react\.additional-exports\[0\]\.export must be/u,
    )
    assert.match(
      failure(additional([{ export: 'WidgetGroup', classes: ['pathable-x'] }])),
      /react\.additional-exports\[0\]\.props must be a list/u,
    )
    assert.match(
      failure(
        additional([
          {
            export: 'WidgetGroup',
            classes: ['pathable-x'],
            props: [{ name: 'a' }],
          },
        ]),
      ),
      /react\.additional-exports\[0\] prop "a" has no description/u,
    )
    assert.match(
      failure(
        additional([
          {
            export: 'WidgetGroup',
            classes: ['pathable-x'],
            props: [
              { name: 'a', description: 'x' },
              { name: 'a', description: 'y' },
            ],
          },
        ]),
      ),
      /react\.additional-exports\[0\] prop "a" is declared twice/u,
    )
    for (const classes of [undefined, [], ['x'], 'pathable-x']) {
      assert.match(
        failure(additional([{ export: 'WidgetGroup', classes, props: [] }])),
        /react\.additional-exports\[0\]\.classes must be a non-empty list/u,
      )
    }
    assert.match(
      failure(
        additional([{ export: 'Widget', classes: ['pathable-x'], props: [] }]),
      ),
      /the export "Widget" is declared twice on the page/u,
    )
    expect(
      problems(() =>
        renderReact(
          additional([
            { export: 'WidgetGroup', classes: ['pathable-x'], props: [] },
          ]),
        ),
      ),
    ).toStrictEqual([])
  })

  it('leaves the styles and storybook tables without the React column', () => {
    const source = pageWith(`${body}\n<!-- css-files -->\n`, {
      name: 'Widget',
      kind: 'component',
      implementations: STATIC_PUBLIC,
      variants,
      react: declaration,
    })
    const styles = render(source, 'styles', {
      ...stylesOnly,
      cssFiles: ['base.css'],
    })
    assert.ok(!styles.includes('| React |'))
    assert.ok(!styles.includes('## Props'))
    const { mdx } = render(source, 'storybook', stylesOnly)
    assert.ok(!mdx.includes('React |'))
  })
})

describe('component docs: the styles page drops the react declarations', () => {
  const data = {
    name: 'Widget',
    kind: 'component',
    implementations: STATIC_PUBLIC,
    variants: [
      {
        axis: 'tone',
        default: 'plain',
        values: [
          {
            value: 'plain',
            description: 'Most places.',
            styles: 'none',
            react: { prop: 'tone', value: 'plain' },
          },
          {
            value: 'loud',
            description: 'Shouting.',
            styles: 'w--loud',
            react: { prop: 'tone', value: 'loud' },
          },
        ],
      },
    ],
    react: { export: 'Widget', props: [{ name: 'label', description: 'L.' }] },
  }
  const text = `---
name: Widget
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
# A comment stays.
react:
  export: Widget
  props:
    - name: label
      description: L.
variants:
  - axis: tone
    default: plain
    values:
      - value: plain
        description: Most places.
        styles: none
        react:
          prop: tone
          value: plain
      - value: loud
        description: Shouting.
        styles: w--loud
        react:
          prop: tone
          value: loud
---
`
  const plainText = `---
name: Widget
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
# A comment stays.
variants:
  - axis: tone
    default: plain
    values:
      - value: plain
        description: Most places.
        styles: none
      - value: loud
        description: Shouting.
        styles: w--loud
---
`
  const source = (
    body: string,
    markdown = text,
    extra: Record<string, unknown> = {},
  ) => ({
    slug: 'widget',
    file: 'widget.md',
    markdown: `${markdown}${body}`,
    data: { ...data, ...extra },
  })
  const withFiles = { ...stylesOnly, cssFiles: ['base.css'] }

  it('reports a problem at its line in the page as written', () => {
    const body =
      '# Widget\n\n<!-- example: gone -->\n\n## Variants\n\n<!-- variants -->\n\n<!-- css-files -->\n'
    const line = text.split('\n').length - 1 + 3
    expect(
      problems(() => render(source(body), 'styles', withFiles)),
    ).toStrictEqual([
      `line ${line}: "<!-- example: gone -->" names no fixture: fixtures/widget/gone.html does not exist`,
    ])
  })

  it('keeps the rest byte for byte, with a placeholder and without', () => {
    const plain = 'No placeholder.\n\n\n'
    const utility = (markdown: string) =>
      markdown.replace(
        /kind: component\nimplementations:\n(?: {2}.*\n)+/u,
        'kind: utility\n',
      )
    assert.strictEqual(
      render(
        source(plain, utility(text), { kind: 'utility' }),
        'styles',
        stylesOnly,
      ),
      `${utility(plainText)}${plain}`,
    )
    const body =
      '# Widget\n\n## Variants\n\n<!-- variants -->\n\n<!-- css-files -->\n'
    const stripped = render(source(body), 'styles', withFiles)
    const expected = render(
      {
        ...source(body, plainText),
        data: withoutReact(data),
      },
      'styles',
      withFiles,
    )
    assert.strictEqual(stripped, expected)
    assert.ok(!stripped.includes('react'))
  })

  it('leaves a page without react unchanged and the react page whole', () => {
    const none = {
      ...source(
        'Body.\n',
        plainText.replace(
          /kind: component\nimplementations:\n(?: {2}.*\n)+/u,
          'kind: utility\n',
        ),
      ),
      data: { ...withoutImplementations(withoutReact(data)), kind: 'utility' },
    }
    assert.strictEqual(render(none, 'styles', stylesOnly), none.markdown)
    const body = '# Widget\n\n## Variants\n\n<!-- variants -->\n'
    const react = render(source(`${body}\n## Guarantees\n`), 'react', {
      ...covered,
      guarantees: 'G.\n',
    })
    // Every target drops `implementations` and keeps the rest of the front matter.
    assert.ok(
      react.startsWith(text.replace(/implementations:\n(?: {2}.*\n)+/u, '')),
    )
  })

  it('fails a flow-style or list-first react key', () => {
    const flow = text.replace(
      /react:\n {10}prop: tone\n {10}value: plain/u,
      'react: { prop: tone, value: plain }',
    )
    const first = text.replace(
      '      - value: loud\n        description: Shouting.\n        styles: w--loud\n        react:\n          prop: tone\n          value: loud',
      '      - react:\n          prop: tone\n          value: loud\n        value: loud\n        description: Shouting.\n        styles: w--loud',
    )
    for (const markdown of [flow, first]) {
      assert.notStrictEqual(markdown, text)
      assert.match(
        problems(() =>
          render(
            source(
              '## Variants\n\n<!-- variants -->\n\n<!-- css-files -->\n',
              markdown,
            ),
            'styles',
            withFiles,
          ),
        ).join('\n'),
        /write "react" and "implementations" in block form/u,
      )
    }
  })
})

describe('component docs: css-files placeholder', () => {
  const data = {
    name: 'Widget',
    kind: 'component',
    implementations: STATIC_PUBLIC,
    react: { export: 'Widget', props: [] },
  }
  const staticPage = (body: string) => pageWith(body, data)
  const body = '# Widget\n\nIntro.\n\n<!-- css-files -->\n\n## End\n'
  const cssFiles = ['base.css', 'tag.css', 'utilities.css']

  it('lists one @import per file on the styles page', () => {
    assert.strictEqual(
      render(staticPage(body), 'styles', { ...stylesOnly, cssFiles }),
      `${matterOf(withoutImplementations(withoutReact(data)))}# Widget\n\nIntro.\n\nTo load only the CSS this component needs instead of the whole bundle, import these files in this order:\n\n\`\`\`css\n@import '@pathableai/styles/css/base.css';\n@import '@pathableai/styles/css/tag.css';\n@import '@pathableai/styles/css/utilities.css';\n\`\`\`\n\n## End\n`,
    )
  })

  it('renders nothing for it on the react page', () => {
    assert.strictEqual(
      render(
        staticPage(`${body}\n## Variants\n\nHand.\n\n## Guarantees\n`),
        'react',
        { ...covered, guarantees: 'G.', stylesPage: '', cssFiles },
      ),
      `${matterOf(withoutImplementations(data))}# Widget\n\nIntro.\n\n## End\n\n## Props\n\n\`Widget\` from \`@pathableai/react\`.\n\n| Prop | Values | Description |\n| --- | --- | --- |\n\n## Variants\n\nHand.\n\n## Guarantees\n\nG.\n`,
    )
  })

  it('renders nothing for it in Storybook', () => {
    const { mdx } = render(staticPage(body), 'storybook', {
      ...stylesOnly,
      cssFiles,
    })
    assert.notMatch(mdx, /css-files|@import/u)
  })

  it('does not treat it as an example', () => {
    const { stories } = withStories(staticPage(body), 'storybook', stylesOnly)
    assert.notMatch(stories, /CssFiles/u)
  })

  it('requires exactly one on a static page', () => {
    const none = problems(() =>
      render(staticPage('# Widget\n\n<!-- example: loud -->\n'), 'styles', {
        ...stylesOnly,
        cssFiles,
      }),
    )
    assert.match(none.join('\n'), /exactly one .*found 0/u)
    const two = problems(() =>
      render(
        staticPage('<!-- css-files -->\n\n<!-- css-files -->\n'),
        'styles',
        { ...stylesOnly, cssFiles },
      ),
    )
    assert.match(two.join('\n'), /exactly one .*found 2/u)
  })

  it('is not allowed on a page of another kind', () => {
    assert.match(
      problems(() =>
        render(page(body), 'styles', { ...stylesOnly, cssFiles }),
      ).join('\n'),
      /only for static/u,
    )
  })

  it('needs css files from the sources', () => {
    for (const empty of [undefined, []]) {
      assert.match(
        problems(() =>
          render(staticPage(body), 'styles', {
            ...stylesOnly,
            cssFiles: empty,
          }),
        ).join('\n'),
        /no CSS module files/u,
      )
    }
  })

  it('is an error inside a package block', () => {
    const inside =
      '<!-- package: styles -->\n\n<!-- css-files -->\n\n<!-- /package -->\n'
    assert.match(
      problems(() => segment(inside)).join('\n'),
      /top level, outside package blocks/u,
    )
  })

  it('takes no argument', () => {
    assert.match(
      problems(() => segment('<!-- css-files: base -->\n')).join('\n'),
      /takes no argument/u,
    )
  })

  it('counts as a placeholder', () => {
    assert.strictEqual(findPlaceholders(body).placeholders.length, 1)
  })

  it('takes the union of the fixtures modules in manifest order', () => {
    const manifest = {
      modules: [
        { name: 'base', file: 'base.css', classes: [], requires: [] },
        {
          name: 'a',
          file: 'a.css',
          classes: ['pathable-a'],
          requires: ['base'],
        },
        {
          name: 'b',
          file: 'b.css',
          classes: ['pathable-b'],
          requires: ['base'],
        },
        { name: 'utilities', file: 'utilities.css', classes: [], requires: [] },
      ],
    }
    const pageFixtures = new Map([
      ['one', { html: '<p class="pathable-b">x</p>' }],
      ['two', { html: '<p class="pathable-a">x</p>' }],
    ])
    expect(cssFilesFor(pageFixtures, manifest)).toStrictEqual([
      'base.css',
      'a.css',
      'b.css',
      'utilities.css',
    ])
    expect(cssFilesFor(new Map(), manifest)).toStrictEqual([])
  })
})

describe('component docs: manifest loading', () => {
  it('does not read the manifest for pages that are not static', async () => {
    const files = await renderTarget('styles', {
      pages: [page('# Widget\n')],
      loadManifest: () => {
        throw new Error('the manifest must not be read')
      },
    })
    expect([...files.keys()]).toStrictEqual(['widget.md'])
  })
})

describe('component docs: consumer entry point', () => {
  const stylesFacts = { version: '1.2.3' }
  const reportLink =
    '[accessibility claims report for 1.2.3](https://github.com/PathableAI-org/styles/releases/download/%40pathableai%2Fstyles%401.2.3/accessibility-claims-report.json)'
  const source = [
    '# {{title}}',
    '',
    '<!-- package: styles -->',
    '',
    'Styles only.',
    '',
    '{{accessibility-report}}',
    '',
    '<!-- /package -->',
    '',
    '<!-- package: react -->',
    '',
    'React only.',
    '',
    '<!-- /package -->',
    '',
    'Both.',
    '',
  ].join('\n')

  it('keeps the styles blocks, drops the react blocks and adds front matter', () => {
    const out = renderEntryPoint(source, 'styles', stylesFacts)
    assert.ok(out.startsWith('---\nname: pathable-styles\ndescription: "'))
    assert.ok(
      out.includes(
        `\n---\n\n# PathAble Styles\n\nStyles only.\n\n${reportLink}\n\nBoth.\n`,
      ),
    )
    assert.ok(!out.includes('React only'))
    assert.ok(out.endsWith('Both.\n'))
    assert.ok(!out.endsWith('\n\n'))
  })

  it('titles each package and requires the title token once', () => {
    assert.ok(
      renderEntryPoint(
        `${source}\n{{react-versions}}\n\n{{react-component-pages}}\n`,
        'react',
        { peerDependencies: {} },
      ).includes('---\n\n# PathAble React\n'),
    )
    for (const text of [
      '# Title\n\n{{accessibility-report}}\n',
      '# {{title}}\n\n# {{title}}\n\n{{accessibility-report}}\n',
    ]) {
      const rendered = () => renderEntryPoint(text, 'styles', stylesFacts)
      assert.throws(rendered, ComponentDocsError)
      assert.throws(rendered, /\{\{title\}\}/u)
    }
  })

  it('links the report of the given version and requires the token exactly once', () => {
    const out = renderEntryPoint(source, 'styles', { version: '0.7.0' })
    assert.ok(
      out.includes(
        '(https://github.com/PathableAI-org/styles/releases/download/%40pathableai%2Fstyles%400.7.0/accessibility-claims-report.json)',
      ),
    )
    for (const text of [
      '# {{title}}\n',
      '# {{title}}\n\n{{accessibility-report}}\n\n{{accessibility-report}}\n',
    ]) {
      assert.throws(
        () => renderEntryPoint(text, 'styles', stylesFacts),
        /accessibility-report/u,
      )
    }
    assert.throws(() => renderEntryPoint(source, 'styles'), ComponentDocsError)
  })

  it('rejects an example or css-files placeholder', () => {
    for (const placeholder of [
      '<!-- example: loud -->',
      '<!-- examples -->',
      '<!-- css-files -->',
    ]) {
      assert.throws(
        () =>
          renderEntryPoint(`Text.\n\n${placeholder}\n`, 'styles', stylesFacts),
        ComponentDocsError,
      )
    }
  })

  it('has no entry point for an unknown target or the Storybook', () => {
    for (const target of ['storybook', 'nope']) {
      assert.throws(() => renderEntryPoint(source, target), ComponentDocsError)
    }
  })

  describe('the react target', () => {
    const facts = (peerDependencies: Record<string, string>) => ({
      peerDependencies,
    })
    const tokens =
      'Versions: {{react-versions}}.\n\n{{react-component-pages}}\n'
    const reactSource = (text: string) =>
      `# {{title}}\n\n<!-- package: react -->\n\n${text}\n<!-- /package -->\n`
    const render = (
      text: string,
      given: Parameters<typeof renderEntryPoint>[2],
    ) => renderEntryPoint(reactSource(text), 'react', given)
    const peers = { react: '^19.0.0', 'react-dom': '^19.0.0' }

    it('keeps the react blocks, drops the styles blocks, front matter has name and description only', () => {
      const out = renderEntryPoint(
        `${source}\n${tokens}`,
        'react',
        facts(peers),
      )
      assert.ok(out.includes('React only.'))
      assert.ok(out.includes('Both.'))
      assert.ok(!out.includes('Styles only'))
      const front = defined(/^---\n([\s\S]*?)\n---\n/u.exec(out)?.[1])
      expect(front.split('\n').map((line) => line.split(':')[0])).toStrictEqual(
        ['name', 'description'],
      )
      assert.ok(front.startsWith('name: pathable-react\n'))
    })

    /** The react target's file map for covered pages given as `{ slug, name, export }`. */
    interface CoveredPage {
      slug: string
      name?: string
      export: string
      summary?: string
    }
    const reactFiles = (componentPages: ReadonlyArray<CoveredPage>) =>
      renderFiles('react', {
        pages: componentPages.map(
          ({ slug, name = slug, export: exportName, summary }) => ({
            slug,
            file: `${slug}.md`,
            markdown: '',
            data: { name, summary, react: { export: exportName } },
          }),
        ),
        covered: new Set(componentPages.map(({ slug }) => slug)),
        entryPoint: reactSource(tokens),
        reactSources: { 'guarantees.md': '', 'styles-page.md': '' },
        peerDependencies: peers,
      })
    const indexOf = (componentPages: ReadonlyArray<CoveredPage>) =>
      defined(reactFiles(componentPages).get('../component-index.md'))
    const INDEX_HEAD =
      '# Component index\n\n[Back to SKILL.md](../SKILL.md)\n\n'

    it('names the page on each line of an export listed for more than one page', () => {
      assert.strictEqual(
        indexOf([
          { slug: 'text-input', export: 'TextInput', name: 'Text input' },
          { slug: 'alert', export: 'Alert', name: 'Alert' },
          {
            slug: 'input-prefix-suffix',
            export: 'TextInput',
            name: 'Input prefix/suffix',
          },
        ]),
        INDEX_HEAD +
          '- [`Alert`](components/alert.md)\n' +
          '- [`TextInput` (Input prefix/suffix)](components/input-prefix-suffix.md)\n' +
          '- [`TextInput` (Text input)](components/text-input.md)\n',
      )
    })

    it('keeps SKILL.md the same however many pages are covered', () => {
      const many = Array.from({ length: 200 }, (_, n) => ({
        slug: `widget-${n}`,
        export: `Widget${n}`,
      }))
      const skills = [[], many.slice(0, 1), many].map((componentPages) =>
        reactFiles(componentPages).get('../../SKILL.md'),
      )
      assert.strictEqual(skills[1], skills[0])
      assert.strictEqual(skills[2], skills[0])
      assert.ok(
        skills[0]?.includes('[Component index](references/component-index.md)'),
      )
      assert.ok(!skills[0]?.includes('references/components/'))
    })

    it('lists every covered page in the index, with its export and link', () => {
      const index = indexOf([
        { slug: 'button', export: 'Button' },
        { slug: 'text-input', export: 'TextInput' },
      ])
      assert.ok(index.includes('- [`Button`](components/button.md)\n'))
      assert.ok(index.includes('- [`TextInput`](components/text-input.md)\n'))
    })

    it('states the peer ranges, in key order, and follows a change', () => {
      assert.ok(
        render(tokens, facts(peers)).includes(
          'Versions: `react` `^19.0.0` and `react-dom` `^19.0.0`.',
        ),
      )
      assert.ok(
        render(tokens, facts({ ...peers, react: '^20.0.0' })).includes(
          '`react` `^20.0.0` and `react-dom` `^19.0.0`',
        ),
      )
      assert.ok(
        render(tokens, facts({ react: '^19.0.0' })).includes(
          'Versions: `react` `^19.0.0`.',
        ),
      )
    })

    it('lists the covered pages sorted by export, or says there is none', () => {
      const index = indexOf([
        { slug: 'text-input', export: 'TextInput', summary: 'A field.' },
        { slug: 'button', export: 'Button', summary: 'An action.' },
      ])
      assert.ok(
        index.includes(
          '- [`Button`](components/button.md)\n- [`TextInput`](components/text-input.md)\n',
        ),
      )
      assert.ok(!index.includes('An action.') && !index.includes('A field.'))
      assert.strictEqual(
        indexOf([]),
        `${INDEX_HEAD}No component has a page in this version.\n`,
      )
    })

    it('rejects a missing, repeated or unknown token, and missing facts', () => {
      for (const text of [
        'Versions: {{react-versions}}.\n',
        '{{react-component-pages}}\n',
        `${tokens}\n{{react-versions}}\n`,
        `${tokens}\n{{react-component-pages}}\n`,
        `${tokens}\n{{nope}}\n`,
      ]) {
        assert.throws(
          () => render(text, facts(peers)),
          ComponentDocsError,
          undefined,
          text,
        )
      }
      assert.throws(
        () => renderEntryPoint(reactSource(tokens), 'react'),
        ComponentDocsError,
      )
    })

    it('rejects a token left in the styles output', () => {
      assert.throws(
        () =>
          renderEntryPoint(
            '# {{title}}\n\n{{accessibility-report}}\n\nText {{react-versions}}\n',
            'styles',
            stylesFacts,
          ),
        ComponentDocsError,
      )
    })

    it('rejects the accessibility report token as unknown', () => {
      assert.throws(
        () => render(`${tokens}\n{{accessibility-report}}\n`, facts(peers)),
        /unknown token "\{\{accessibility-report\}\}"/u,
      )
    })
  })

  describe('the real source', () => {
    const real = readEntryPoint()

    it('renders styles with no token and the report link for the version', () => {
      const out = renderEntryPoint(real, 'styles', stylesFacts)
      assert.ok(!out.includes('{{'))
      assert.ok(out.includes(reportLink))
    })
  })
})

describe('component docs: React coverage and examples', () => {
  it('covers a folder with at least one .jsx and reads it verbatim', () => {
    const root = mkdtempSync(join(tmpdir(), 'fixtures-'))
    try {
      mkdirSync(join(root, 'a'))
      mkdirSync(join(root, 'b'))
      writeFileSync(join(root, 'a', 'one.html'), '<p>1</p>\n')
      writeFileSync(join(root, 'a', 'one.jsx'), '<A />\n')
      writeFileSync(join(root, 'b', 'one.html'), '<p>1</p>\n')
      expect([...coverageOf(root).keys()]).toStrictEqual(['a'])
      expect([...examplesOf('a', root)]).toStrictEqual([['one', '<A />\n']])
      assert.strictEqual(examplesOf('b', root).size, 0)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})

describe('component docs: shared React Guarantees block', () => {
  const body =
    '# Widget\n\n<!-- examples -->\n\n## Guarantees\n\n- Own.\n\n```md\n## Not a heading\n```\n\n## The consumer owns\n\nMine.\n'

  it('appears once at the end of the Guarantees section, on React only', () => {
    const react = render(page(body), 'react', covered)
    assert.strictEqual(react.split('### React guarantees').length, 2)
    assert.ok(
      react.includes(
        '```\n\n### React guarantees\n\nShared guarantees.\n\n- **One**: a.\n\n## The consumer owns',
      ),
    )
    assert.ok(react.indexOf('### React guarantees') > react.indexOf('- Own.'))
    assert.ok(
      !render(page(body), 'styles', covered).includes('React guarantees'),
    )
    const { mdx } = render(page(body), 'storybook', covered)
    assert.ok(!mdx.includes('React guarantees'))
  })

  it('fails when the page has no Guarantees section', () => {
    assert.match(
      problems(() =>
        render(page('# Widget\n\n<!-- examples -->\n'), 'react', covered),
      )[0] ?? '',
      /no "## Guarantees" section/u,
    )
  })
})

describe('component docs: styles page section', () => {
  it('names the styles page by its path in the styles package', () => {
    const react = render(
      page('# Widget\n\n<!-- examples -->\n\n## Guarantees\n'),
      'react',
      covered,
    )
    assert.ok(react.endsWith(`${stylesPage.replace('{{slug}}', 'widget')}`))
    assert.ok(react.includes('`@pathableai/styles/components/widget.md`'))
    assert.ok(!react.includes('{{slug}}'))
  })
})

describe('component docs: links on the React page', () => {
  const links = '[A](a.md#x), [B](./b.md), [C `x`](c.md#y)'

  it('keeps a link to a covered page and rewrites any other', () => {
    assert.strictEqual(
      rewriteReactLinks(links, new Set(['a'])),
      '[A](a.md#x), B (`@pathableai/styles/components/b.md`), C `x` (`@pathableai/styles/components/c.md#y`)',
    )
  })

  it('leaves fenced code and other links alone', () => {
    const text = '[x](https://e.com/a.md) [y](#top)\n\n```md\n[a](a.md)\n```'
    assert.strictEqual(rewriteReactLinks(text, new Set()), text)
  })

  it('rewrites links in a rendered React page only', () => {
    const body =
      '# Widget\n\nSee [Other](other.md#a).\n\n<!-- examples -->\n\n## Guarantees\n'
    assert.ok(
      render(page(body), 'react', covered).includes(
        'Other (`@pathableai/styles/components/other.md#a`)',
      ),
    )
    const linked = { ...covered, covered: new Set(['other']) }
    assert.ok(
      render(page(body), 'react', linked).includes('[Other](other.md#a)'),
    )
    assert.ok(
      render(page(body), 'styles', covered).includes('[Other](other.md#a)'),
    )
  })
})

describe('component docs: every official component has a React page', () => {
  const staticPage = {
    ...page('# Widget\n\n<!-- examples -->\n\n<!-- css-files -->\n'),
    data: { name: 'Widget', kind: 'component', implementations: STATIC_PUBLIC },
  }

  it('fails for an uncovered static page', async () => {
    const error = await renderTarget('react', {
      pages: [staticPage],
      coverage: new Map(),
    }).then(
      () => undefined,
      (cause: unknown) => cause,
    )
    assert.instanceOf(error, ComponentDocsError)
    assert.match(
      defined(error.problems[0]),
      /components\/widget\.md: widget\/: an official component folder needs a React example/u,
    )
  })

  it('does not apply to a page of another kind', async () => {
    const files = await renderTarget('react', {
      pages: [{ ...staticPage, data: { name: 'Widget', kind: 'utility' } }],
      coverage: new Map(),
    })
    assert.strictEqual(files.size, 0)
  })
})

describe('component docs: command line', () => {
  it.effect('rejects an argument after the target', () =>
    Effect.gen(function* () {
      const error = yield* cliFailure(['react', '--check'])
      assert.strictEqual(error._tag, 'UsageError')
      assert.match(error.message, /usage: cli\.mjs/u)
    }),
  )

  it.effect('rejects an unknown target', () =>
    Effect.gen(function* () {
      const error = yield* cliFailure(['nope'])
      assert.strictEqual(error._tag, 'UsageError')
      assert.match(error.message, /usage: cli\.mjs/u)
    }),
  )

  it.effect('rejects a missing --out', () =>
    Effect.gen(function* () {
      const error = yield* cliFailure(['styles'])
      assert.strictEqual(error._tag, 'UsageError')
      assert.match(error.message, /usage: cli\.mjs/u)
    }),
  )

  it.effect('rejects an extra positional after the target', () =>
    Effect.gen(function* () {
      const error = yield* cliFailure(['styles', 'extra', '--out', 'somewhere'])
      assert.strictEqual(error._tag, 'UsageError')
      assert.match(error.message, /usage: cli\.mjs/u)
    }),
  )
})

describe('component docs: accessibility placeholder', () => {
  const accessibility = {
    states: [{ id: 'on', fixture: 'loud', selector: 'p' }],
    families: {
      'text-contrast': { cases: ['loud', 'quiet'] },
      'colour-alone': {
        cases: ['loud', 'on'],
        cues: { loud: 'A | mark', on: 'A tick' },
        distinct: [['a', 'b']],
      },
      keyboard: { cases: ['loud'], 'focus-order': { loud: ['p'] } },
      reflow: { cases: ['loud'] },
      'target-size': { 'not-applicable': 'Nothing to press.' },
      'forced-colours': { 'not-applicable': 'No colour of its own.' },
    },
  }
  const data = { name: 'Widget', kind: 'utility', accessibility }
  const body =
    '# Widget\n\n## Guarantees\n\n- One.\n\n<!-- accessibility -->\n\n## The consumer owns\n\nStuff.\n'
  const source = (text = body, overrides = {}) =>
    pageWith(text, { ...data, ...overrides })
  const withFiles = { ...covered, cssFiles: ['base.css'] }
  const styles = { ...stylesOnly, cssFiles: ['base.css'] }
  const section = [
    '## Accessibility',
    'Each release of this package checks these claims on the examples on this page, in Chromium only, and is not published when one fails. The claims say nothing about Firefox, Safari or other browser engines. The accessibility report attached to each release lists the results. The claims cover the examples as shown; what the application adds around them is in The consumer owns.',
    [
      '| Claim | Criterion | Examples |',
      '| --- | --- | --- |',
      '| Text contrast | WCAG 2.2 1.4.3 | Loud, Quiet |',
      '| State not shown by colour alone | WCAG 2.2 1.4.1 | Loud, On |',
      '| Keyboard reach and focus order | WCAG 2.2 2.1.1, 2.4.3 | Loud |',
      '| Reflow | WCAG 2.2 1.4.10 | Loud |',
    ].join('\n'),
    'Each state is shown by more than colour:',
    '- Loud: A | mark\n- On: A tick',
    'Not claimed:',
    '- Target size (24 px): Nothing to press.\n- Forced colours: No colour of its own.',
  ].join('\n\n')

  it('renders the section after Guarantees on the styles page', () => {
    const out = render(source(body), 'styles', styles)
    assert.ok(out.includes(`- One.\n\n${section}\n\n## The consumer owns`))
    assert.notMatch(out, /accessibility:|<!-- accessibility/u)
    assert.notMatch(out, /selector|focus-order|distinct/u)
  })

  it('renders it in the Storybook page', () => {
    const { mdx } = render(source(body), 'storybook', styles)
    assert.ok(mdx.includes('## Accessibility'))
    assert.ok(mdx.includes('Each state is shown by more than colour:'))
    assert.notMatch(mdx, /<!-- accessibility/u)
  })

  it('renders nothing on the react page and drops the declaration', () => {
    const out = render(source(body), 'react', withFiles)
    assert.notMatch(out, /Accessibility|accessibility|Not claimed/u)
    assert.ok(out.startsWith('---\nname: Widget\nkind: utility\n---\n'))
  })

  it('names a malformed declaration on every target instead of crashing', () => {
    const targets = [
      ['styles', styles],
      ['react', withFiles],
      ['storybook', styles],
    ] as const
    const cases: ReadonlyArray<readonly [unknown, string]> = [
      [null, 'accessibility: must be a mapping with "families"'],
      [{ states: [] }, 'accessibility: missing "families"'],
      [
        { families: null },
        'accessibility: "families" must be a mapping of family ids',
      ],
      [
        { families: ['text-contrast'] },
        'accessibility: "families" must be a mapping of family ids',
      ],
    ]
    for (const [declaration, expected] of cases) {
      for (const [target, sources] of targets) {
        const found = problems(() =>
          render(source(body, { accessibility: declaration }), target, sources),
        )
        assert.ok(
          found.includes(expected),
          `${target} ${JSON.stringify(declaration)}: ${found.join('; ')}`,
        )
      }
    }
  })

  it('names a family entry of the wrong shape on every target instead of crashing', () => {
    const targets = [
      ['styles', styles],
      ['react', withFiles],
      ['storybook', styles],
    ] as const
    const cases: ReadonlyArray<readonly [unknown, string]> = [
      [
        { 'text-contrast': { cases: 'loud' } },
        'accessibility family "text-contrast": "cases" must be a non-empty list',
      ],
      [
        { 'target-size': { 'not-applicable': 5 } },
        'accessibility family "target-size": "not-applicable" needs a non-empty reason',
      ],
      [
        { reflow: { 'not-applicable': 5 } },
        'accessibility family "reflow": reflow cannot be marked not applicable: every fixture renders in a page that must not scroll sideways at 320 px, and two-dimensional content scrolls inside its own container, so no reason is accepted',
      ],
      [
        { 'text-contrast': { cases: [1] } },
        'accessibility family "text-contrast": case "1" is neither a fixture of widget nor a declared state',
      ],
      [
        { 'colour-alone': { cases: ['loud'], cues: { loud: 5 } } },
        'accessibility family "colour-alone": "cues" needs a non-empty cue for case "loud"',
      ],
      [
        { 'colour-alone': { cases: ['loud'], cues: { loud: 'Bold', x: 5 } } },
        'accessibility family "colour-alone": "cues" names "x", which is not a case',
      ],
    ]
    for (const [families, expected] of cases) {
      for (const [target, sources] of targets) {
        const found = problems(() =>
          render(
            source(body, { accessibility: { families } }),
            target,
            sources,
          ),
        )
        assert.ok(
          found.includes(expected),
          `${target} ${JSON.stringify(families)}: ${found.join('; ')}`,
        )
      }
    }
  })

  it('renders entries it can show without throwing', () => {
    const families = {
      'text-contrast': 'loud',
      'target-size': null,
      keyboard: { 'not-applicable': ' ' },
      'colour-alone': { cases: ['loud'], cues: { loud: ' ' } },
    }
    for (const [target, sources] of [
      ['styles', styles],
      ['react', withFiles],
    ] as const) {
      assert.doesNotThrow(() =>
        render(source(body, { accessibility: { families } }), target, sources),
      )
    }
  })

  it('lists only claimed families and omits empty lists', () => {
    const small = {
      families: { 'text-contrast': { cases: ['loud'] } },
    }
    const out = render(source(body, { accessibility: small }), 'styles', styles)
    assert.ok(out.includes('| Text contrast | WCAG 2.2 1.4.3 | Loud |'))
    assert.notMatch(out, /Not claimed|more than colour/u)
  })

  it('drops the accessibility key from the front matter of every target', () => {
    const text = `---
name: Widget
kind: utility
accessibility:
  families:
    text-contrast:
      cases:
        - loud
other: kept
---
`
    const pageData = {
      name: 'Widget',
      kind: 'utility',
      accessibility: { families: { 'text-contrast': { cases: ['loud'] } } },
      other: 'kept',
    }
    const both = {
      ...source(body),
      markdown: `${text}${body}`,
      data: pageData,
    }
    const kept = '---\nname: Widget\nkind: utility\nother: kept\n---\n'
    assert.ok(render(both, 'styles', styles).startsWith(kept))
    assert.ok(
      render(
        { ...both, markdown: `${text}${body}` },
        'react',
        withFiles,
      ).startsWith(kept),
    )
    const flow = text.replace(
      /accessibility:[\s\S]*other/u,
      'accessibility: {}\nother',
    )
    assert.match(
      problems(() =>
        render({ ...both, markdown: `${flow}${body}` }, 'styles', styles),
      ).join('\n'),
      /differs from the page data/u,
    )
  })

  it('needs exactly one placeholder on an enrolled page', () => {
    const none = '# Widget\n\n## Guarantees\n\n- One.\n'
    const two = body.replace(
      '\n## The consumer owns',
      '\n<!-- accessibility -->\n\n## The consumer owns',
    )
    for (const [text, found] of [
      [none, 0],
      [two, 2],
    ] as const) {
      for (const target of ['styles', 'react', 'storybook'] as const) {
        assert.match(
          problems(() =>
            render(
              source(text),
              target,
              target === 'react' ? withFiles : styles,
            ),
          ).join('\n'),
          new RegExp(
            `needs exactly one "<!-- accessibility -->"; found ${found}`,
            'u',
          ),
        )
      }
    }
  })

  it('refuses the placeholder on a page without the declaration', () => {
    const plain = { name: 'Widget', kind: 'utility' }
    for (const target of ['styles', 'react', 'storybook'] as const) {
      assert.match(
        problems(() =>
          render(
            pageWith(body, plain),
            target,
            target === 'react' ? withFiles : styles,
          ),
        ).join('\n'),
        /"<!-- accessibility -->" is only for pages with an "accessibility"/u,
      )
    }
  })

  it('must be the last block of the Guarantees section', () => {
    const early = body.replace(
      '- One.\n\n<!-- accessibility -->',
      '<!-- accessibility -->\n\n- One.',
    )
    const elsewhere = body.replace('## Guarantees', '## Other')
    for (const text of [early, elsewhere]) {
      assert.match(
        problems(() => render(source(text), 'styles', styles)).join('\n'),
        /must be the last block of the "## Guarantees" section/u,
      )
    }
    const atEnd =
      '# Widget\n\n## Guarantees\n\n- One.\n\n<!-- accessibility -->\n'
    assert.ok(render(source(atEnd), 'styles', styles).includes(section))
  })

  it('stays inside no package block and takes no argument', () => {
    const inside = body.replace(
      '<!-- accessibility -->',
      '<!-- package: styles -->\n\n<!-- accessibility -->\n\n<!-- /package -->',
    )
    assert.match(
      problems(() => segment(inside)).join('\n'),
      /put <!-- accessibility --> at the top level/u,
    )
    assert.match(
      problems(() => segment('<!-- accessibility: all -->\n')).join('\n'),
      /takes no argument/u,
    )
  })
})

describe('component docs: interactive pages', () => {
  const interactiveBody = [
    '# Tabs',
    '',
    'Tabs show one panel at a time.',
    '',
    '## When to use',
    '',
    'Text.',
    '',
    '## Guarantees',
    '',
    '<!-- behaviour -->',
    '',
    '## The consumer owns',
    '',
    'Text.',
    '',
  ].join('\n')
  const interactiveWith = (implementations: Record<string, string>) => ({
    ...pageWith(interactiveBody, {
      name: 'Tabs',
      slug: 'tabs',
      kind: 'component',
      summary: 'Tabs show one panel at a time.',
      implementations: Object.fromEntries(
        Object.entries(implementations).map(([name, visibility]) => [
          name,
          { behaviour: 'interactive', visibility },
        ]),
      ),
    }),
    slug: 'tabs',
    file: 'tabs.md',
  })
  const internal = interactiveWith({ styles: 'internal', react: 'internal' })

  // Sources that would make each target write `tabs` without the filter.
  const options = {
    pages: [internal, page('# Widget\n')],
    sources: new Map([['tabs', { fixtures, examples }]]),
    covered: new Set(['tabs']),
    reactSources: {
      'guarantees.md': guarantees,
      'styles-page.md': stylesPage,
    },
    storybookBlocks: '../.storybook/component-docs-blocks',
  }

  it('tells an all-internal page from any other', () => {
    assert.ok(internalOnly(internal))
    assert.ok(
      !internalOnly(interactiveWith({ styles: 'internal', react: 'public' })),
    )
    assert.ok(!internalOnly(page('Text.\n')))
  })

  for (const [target, expected] of [
    ['styles', ['widget.md']],
    ['react', []],
    ['storybook', []],
  ] as const) {
    it(`writes no ${target} file for an all-internal page`, () => {
      expect([...renderFiles(target, options).keys()]).toStrictEqual(expected)
    })
  }

  it('lists no all-internal page in the styles index', () => {
    const token = pageWith('# Colour\n', {
      name: 'Colour',
      slug: 'tokens-color',
      kind: 'token',
      summary: 'Colour tokens.',
    })
    const index = renderIndex([token, internal])
    assert.ok(index.includes('[Colour]'))
    assert.ok(!index.includes('Tabs'))
    assert.strictEqual(renderIndex([token]), index)
  })

  it('writes the styles index without the page when the entry point is rendered', async () => {
    const files = await renderTarget('styles', {
      pages: [internal],
      entryPoint: readEntryPoint(),
      packageDir: join(import.meta.dirname, '../../packages/styles'),
    })
    assert.ok(!files.has('tabs.md'))
    assert.ok(!defined(files.get('index.md')).includes('Tabs'))
  })
})

describe('component docs: React-only pages', () => {
  const REACT_ONLY = {
    styles: { behaviour: 'interactive', visibility: 'internal' },
    react: { behaviour: 'interactive', visibility: 'public' },
  }
  const variants: [Axis] = [
    {
      axis: 'tone',
      default: 'plain',
      values: [
        {
          value: 'plain',
          description: 'Most places.',
          styles: 'none',
          react: { prop: 'tone', value: 'plain' },
        },
        {
          value: 'loud',
          description: 'Shouting.',
          styles: 'pathable-internal-loud',
          react: { prop: 'tone', value: 'loud' },
        },
      ],
    },
  ]
  const declaration = {
    export: 'Widget',
    props: [{ name: 'label', description: 'The label.' }],
  }
  const behaviour = {
    name: 'Widget',
    scenarios: [
      {
        name: 'It opens',
        steps: [
          { keyword: 'Given', text: 'a closed widget' },
          { keyword: 'When', text: 'the user activates it' },
        ],
      },
    ],
    invariants: [
      {
        name: 'It stays labelled',
        steps: [{ keyword: 'Then', text: 'it has a name' }],
      },
    ],
    deviations: ['The reference closes on blur; this does not.'],
  }
  const withVariants =
    '# Widget\n\nIntro.\n\n<!-- example: loud -->\n\n## Variants\n\n<!-- variants -->\n\n## Guarantees\n\n<!-- behaviour -->\n\n## The consumer owns\n\nText.\n'
  const withoutVariants =
    '# Widget\n\nIntro.\n\n<!-- example: loud -->\n\n## Guarantees\n\n<!-- behaviour -->\n\n## The consumer owns\n\nText.\n'
  const reactOnly = (body = withVariants, overrides = {}) => ({
    ...pageWith(body, {
      name: 'Widget',
      slug: 'widget',
      kind: 'component',
      summary: 'A test widget.',
      implementations: REACT_ONLY,
      ...(body === withVariants ? { variants } : {}),
      react: declaration,
      ...overrides,
    }),
  })
  const sources = { ...covered, behaviour }
  const output = (page = reactOnly(), given: PageSources = sources) =>
    render(page, 'react', given)

  it('prints no Class column in the variants table of its React page', () => {
    assert.ok(
      output().includes(
        '| Axis | Value | React | What it is for |\n| --- | --- | --- | --- |\n| tone | `plain` | `tone="plain"` | Most places. |\n| tone | `loud` | `tone="loud"` | Shouting. |',
      ),
    )
    assert.ok(!output().includes('Class'))
    assert.ok(
      !defined(output().split('## Variants')[1]).includes(
        'pathable-internal-loud',
      ),
    )
  })

  it('still prints the Class column for a static page', () => {
    const staticPage = pageWith(
      '# Widget\n\n## Variants\n\n<!-- variants -->\n\n<!-- css-files -->\n\n## Guarantees\n\nG.\n',
      {
        name: 'Widget',
        kind: 'component',
        implementations: STATIC_PUBLIC,
        variants: [
          {
            ...variants[0],
            values: variants[0].values.map((entry) => ({
              ...entry,
              styles: entry.styles === 'none' ? 'none' : 'w--loud',
            })),
          },
        ],
        react: declaration,
      },
    )
    assert.ok(
      render(staticPage, 'react', {
        ...covered,
        cssFiles: ['css/w.css'],
        guarantees: 'G.',
        stylesPage: '',
      }).includes('| Axis | Value | Class | React | What it is for |'),
    )
  })

  it('adds no styles-page block to a React-only page, and still adds it to another page', () => {
    assert.ok(stylesPage.includes('{{slug}}'))
    assert.ok(!output().includes('Styles page'))
    assert.ok(!output().includes('components/widget.md'))
    const staticPage = pageWith(
      '# Widget\n\n<!-- example: loud -->\n\n## Variants\n\nNone.\n\n## Guarantees\n\nG.\n',
      {
        name: 'Widget',
        slug: 'widget',
        kind: 'component',
        implementations: STATIC_PUBLIC,
        react: declaration,
      },
    )
    assert.ok(
      render(staticPage, 'react', covered).endsWith(
        stylesPage.replaceAll('{{slug}}', 'widget').trim() + '\n',
      ),
    )
  })

  it('keeps the interactive guarantees only on a page interactive in React', () => {
    const shared =
      '### React guarantees\n\n- **One**: a.\n<!-- interactive -->\n- **Exception**: b.\n<!-- /interactive -->\n- **Two**: c.\n'
    const interactive = output(reactOnly(), { ...sources, guarantees: shared })
    assert.ok(
      interactive.includes('- **One**: a.\n- **Exception**: b.\n- **Two**: c.'),
    )
    assert.ok(!interactive.includes('<!-- interactive -->'))
    const staticPage = pageWith(
      '# Widget\n\n<!-- example: loud -->\n\n## Variants\n\nNone.\n\n## Guarantees\n\nG.\n',
      {
        name: 'Widget',
        slug: 'widget',
        kind: 'component',
        implementations: STATIC_PUBLIC,
        react: declaration,
      },
    )
    const plain = render(staticPage, 'react', {
      ...covered,
      guarantees: shared,
    })
    assert.ok(plain.includes('- **One**: a.\n- **Two**: c.'))
    assert.ok(!plain.includes('Exception'))
    assert.ok(!plain.includes('interactive -->'))
    assert.match(
      problems(() =>
        render(staticPage, 'react', {
          ...covered,
          guarantees:
            '- **One**: a.\n<!-- interactive -->\n- **Exception**: b.\n',
        }),
      ).join('\n'),
      /no matching line/u,
    )
  })

  it('puts Props before Variants, or before Guarantees when it has none', () => {
    const page = output()
    assert.ok(page.indexOf('## Props') > 0)
    assert.ok(page.indexOf('## Props') < page.indexOf('## Variants'))
    const plain = output(reactOnly(withoutVariants))
    assert.ok(plain.indexOf('## Props') > plain.indexOf('Intro.'))
    assert.ok(plain.indexOf('## Props') < plain.indexOf('## Guarantees'))
    assert.ok(!plain.includes('## Variants'))
  })

  it('replaces the behaviour marker with the generated Behaviour section', () => {
    const page = output()
    assert.ok(!page.includes('<!-- behaviour -->'))
    assert.ok(
      page.includes(
        [
          '### Behaviour',
          '',
          "The behaviour specification, `widget.feature`, states this behaviour; each package's implementation is verified against it.",
          '',
          '#### Scenarios',
          '',
          '- **It opens**',
          '  - Given a closed widget',
          '  - When the user activates it',
          '',
          '#### Invariants',
          '',
          '- **It stays labelled**',
          '  - Then it has a name',
          '',
          '#### Deviations from the references',
          '',
          '- The reference closes on blur; this does not.',
          '',
        ].join('\n'),
      ),
    )
  })

  it('escapes Markdown emphasis characters in a step text', () => {
    const rendered = renderBehaviour('widget', {
      scenarios: [
        {
          name: 'A `code` * name',
          steps: [
            { keyword: 'Then', text: 'the text "___-___-____" is visible' },
            { keyword: 'And', text: 'focus is not lost' },
          ],
        },
      ],
    })
    assert.ok(
      rendered.includes(
        String.raw`  - Then the text "\_\_\_-\_\_\_-\_\_\_\_" is visible`,
      ),
    )
    assert.ok(rendered.includes('- **A \\`code\\` \\* name**'))
    assert.ok(rendered.includes('  - And focus is not lost\n'))
  })

  it('writes the Deviations subsection only when there is a deviation', () => {
    assert.ok(
      !renderBehaviour('widget', { ...behaviour, deviations: [] }).includes(
        'Deviations',
      ),
    )
  })

  it('shows a renamed scenario in the Behaviour section', () => {
    const renamed = {
      ...behaviour,
      scenarios: [{ ...defined(behaviour.scenarios[0]), name: 'It expands' }],
    }
    const before = output()
    const after = output(reactOnly(), { ...sources, behaviour: renamed })
    assert.ok(before.includes('- **It opens**'))
    assert.ok(!after.includes('It opens'))
    assert.ok(after.includes('- **It expands**'))
  })

  it('throws when its React page is rendered with no behaviour specification', () => {
    const { behaviour: _read, ...without } = sources
    assert.match(
      problems(() => output(reactOnly(), without)).join('\n'),
      /needs its behaviour specification/u,
    )
  })

  it('writes no styles page and lists one index line naming no class', async () => {
    const token = {
      ...pageWith('# Colour\n', {
        name: 'Colour',
        slug: 'tokens-color',
        kind: 'token',
        summary: 'Colour tokens.',
      }),
      slug: 'tokens-color',
      file: 'tokens-color.md',
    }
    const files = await renderTarget('styles', {
      pages: [token, reactOnly()],
      entryPoint: readEntryPoint(),
      packageDir: join(import.meta.dirname, '../../packages/styles'),
    })
    assert.ok(!files.has('widget.md'))
    const index = defined(files.get('index.md'))
    const lines = index
      .split('\n')
      .filter((line) => line.startsWith('- Widget'))
    expect(lines).toStrictEqual([
      '- Widget (component): A test widget. It is available only through `@pathableai/react`.',
    ])
    assert.ok(!defined(lines[0]).includes('pathable-'))
    assert.ok(index.includes('## Available only through @pathableai/react'))
    assert.ok(
      !renderIndex([token]).includes(
        'Available only through @pathableai/react',
      ),
    )
  })

  it('leaves the page out of the React class index', () => {
    const text = renderClassNamePage({
      prose: '<!-- class-index -->\n\n<!-- utility-index -->\n',
      stylesPages: new Map(),
      pages: [reactOnly()],
      rendered: new Map([
        [
          'widget',
          [
            {
              where: 'widget/loud.jsx',
              html: '<p class="pathable-internal-loud">Hi</p>',
              source: '<Widget />',
            },
          ],
        ],
      ]),
    })
    assert.ok(!text.includes('pathable-internal-loud'))
    assert.ok(!text.includes('Widget'))
  })

  it('reads the specification file through the generator and follows a rename', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'react-only-'))
    try {
      const page = reactOnly()
      const feature = (scenario: string) =>
        `Feature: Widget\n\n  Scenario: ${scenario}\n    Given a closed widget\n    When the user activates it\n    Then it opens\n`
      const rendered = async (scenario: string) => {
        writeFileSync(join(dir, 'widget.feature'), feature(scenario))
        const inputs = await gatherTarget('react', {
          pages: [page],
          pagesDir: dir,
          coverage: new Map(),
          packageDir: join(import.meta.dirname, '../../packages/react'),
        })
        inputs.covered = new Set(['widget'])
        const sources = new Map(defined(inputs.sources))
        inputs.sources = sources.set('widget', {
          ...defined(sources.get('widget')),
          ...covered,
        })
        return defined(renderFiles('react', inputs).get('widget.md'))
      }
      const before = await rendered('It opens')
      const after = await rendered('It expands')
      assert.ok(before.includes('- **It opens**'))
      assert.ok(!after.includes('It opens'))
      assert.ok(after.includes('- **It expands**'))
      assert.ok(after.includes('  - Given a closed widget'))
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('component docs: Storybook page of a React-only page', () => {
  // Declaration order is the order of the package note.
  const REACT_ONLY = {
    react: { behaviour: 'interactive', visibility: 'public' },
    styles: { behaviour: 'interactive', visibility: 'internal' },
  }
  const variants: [Axis] = [
    {
      axis: 'tone',
      default: 'plain',
      values: [
        {
          value: 'plain',
          description: 'Most places.',
          styles: 'none',
          react: { prop: 'tone', value: 'plain' },
        },
        {
          value: 'loud',
          description: 'Shouting.',
          styles: 'pathable-internal-loud',
          react: { prop: 'tone', value: 'loud' },
        },
      ],
    },
  ]
  const behaviour = {
    name: 'Widget',
    scenarios: [
      {
        name: 'It opens',
        steps: [{ keyword: 'Given', text: 'a closed widget' }],
      },
    ],
    invariants: [],
    deviations: [],
  }
  const body =
    '# Widget\n\nIntro.\n\n<!-- example: loud -->\n\n## Variants\n\n<!-- variants -->\n\n## Guarantees\n\n<!-- behaviour -->\n\n## The consumer owns\n\nText.\n'
  const reactOnly = (markdown = body) =>
    pageWith(markdown, {
      name: 'Widget',
      slug: 'widget',
      kind: 'component',
      summary: 'A test widget.',
      implementations: REACT_ONLY,
      variants,
      react: { export: 'Widget', props: [] },
    })
  const reactExamples = new Map([
    [
      'loud',
      "import { Button } from '@pathableai/react'\n\n<Button>Loud</Button>\n",
    ],
    [
      'quiet',
      "import { Button, Card } from '@pathableai/react'\n\n<Card>\n  <Button>Quiet</Button>\n</Card>\n",
    ],
  ])
  const sources = {
    ...covered,
    examples: reactExamples,
    behaviour,
    storybookBlocks: '../.storybook/component-docs-blocks',
  }
  const stories = (given: PageSources = sources) =>
    withStories(reactOnly(), 'storybook', given)

  it('writes live TSX stories named after the examples, with only JSX in the code panel', () => {
    const { stories: text } = stories()
    assert.match(text, /export const Loud = \{\n {2}name: "loud",/u)
    assert.match(text, /export const Quiet = \{\n {2}name: "quiet",/u)
    assert.ok(text.includes("import React from 'react'"))
    assert.ok(text.includes("import { flushSync } from 'react-dom'"))
    assert.ok(
      text.includes("import { createRoot, type Root } from 'react-dom/client'"),
    )
    assert.ok(text.includes('import { Button, Card } from "@pathableai/react"'))
    assert.strictEqual(text.match(/@pathableai\/react"/gu)?.length, 1)
    assert.ok(text.includes('const roots = new Map<string, Root>()'))
    assert.ok(text.includes('roots.get(key)?.unmount()'))
    assert.ok(text.includes('roots.set(key, root)'))
    assert.ok(text.includes('flushSync(() => root.render(element))'))
    assert.ok(
      text.includes(
        'mount(\n      "loud",\n      <Button>Loud</Button>\n    )',
      ),
    )
    assert.ok(
      text.includes(
        'mount(\n      "quiet",\n      <Card>\n        <Button>Quiet</Button>\n      </Card>\n    )',
      ),
    )
    assert.ok(
      text.includes(
        `      react: ${JSON.stringify(reactExamples.get('loud'))},`,
      ),
    )
    assert.ok(!/^\s*html:/mu.test(text))
    assert.ok(!text.includes('pathable-'))
  })

  it('behaviourOfPage names the page when it has no specification path', () => {
    const plain = pageWith('# Widget\n', {
      name: 'Widget',
      slug: 'widget',
      kind: 'component',
      implementations: STATIC_PUBLIC,
    })
    assert.throws(
      () => behaviourOfPage(plain, '/nowhere'),
      /widget: a React-only page needs a behaviour specification/u,
    )
  })

  it('throws a ComponentDocsError naming the page and value for an unbound variant value', () => {
    const unbound = structuredClone(variants)
    delete unbound[0].values[1].react
    const record = pageWith(body, {
      name: 'Widget',
      slug: 'widget',
      kind: 'component',
      summary: 'A test widget.',
      implementations: REACT_ONLY,
      variants: unbound,
    })
    const rendered = () => render(record, 'storybook', sources)
    assert.throws(rendered, ComponentDocsError)
    assert.throws(rendered, /widget/u)
    assert.throws(rendered, /tone=loud/u)
  })

  it('writes the stories file as .tsx for a React-only page and .ts for another', () => {
    const files = (page: Page, given: PageSources) => {
      const out = new Map<string, number>()
      const inputs = {
        pages: [page],
        sources: new Map([['widget', given]]),
        covered: new Set(['widget']),
        reactSources: {
          'guarantees.md': guarantees,
          'styles-page.md': stylesPage,
        },
        storybookBlocks: '../.storybook/component-docs-blocks',
      }
      for (const [file] of renderFiles('storybook', inputs)) out.set(file, 1)
      return [...out.keys()].sort()
    }
    expect(files(reactOnly(), sources)).toStrictEqual([
      'widget.mdx',
      'widget.stories.tsx',
    ])
    const plain = pageWith('# Widget\n\n<!-- example: loud -->\n', {
      name: 'Widget',
      kind: 'component',
      implementations: STATIC_PUBLIC,
    })
    expect(files(plain, covered)).toStrictEqual([
      'widget.mdx',
      'widget.stories.ts',
    ])
  })

  it('keeps the HTML and React code panels of another page', () => {
    const plain = pageWith('# Widget\n\n<!-- example: loud -->\n', {
      name: 'Widget',
      kind: 'component',
      implementations: STATIC_PUBLIC,
    })
    const { stories: text } = withStories(plain, 'storybook', {
      ...covered,
      storybookBlocks: '../.storybook/component-docs-blocks',
    })
    assert.ok(text.includes('      html: '))
    assert.ok(text.includes('      react: '))
    assert.ok(!text.includes('createRoot'))
  })

  it('writes the MDX with no Class column, the Behaviour section and the package note', () => {
    const { mdx } = stories()
    assert.ok(!mdx.includes('Class'))
    assert.ok(!mdx.includes('pathable-'))
    assert.ok(mdx.includes('| Axis | Value | React | What it is for |'))
    assert.ok(!mdx.includes('<!-- behaviour -->'))
    assert.ok(mdx.includes('### Behaviour'))
    assert.ok(mdx.includes('- **It opens**'))
    const note =
      'Packages: `@pathableai/react` is public and interactive; `@pathableai/styles` is internal and interactive, so it has no public classes.'
    assert.ok(mdx.includes(`Intro.\\n\\n${note}`))
    assert.ok(mdx.indexOf('Intro.') < mdx.indexOf('Packages:'))
    assert.ok(mdx.indexOf('Packages:') < mdx.indexOf('<Canvas'))
  })

  it('throws when the Storybook page has no behaviour specification', () => {
    const { behaviour: _read, ...without } = sources
    assert.match(
      problems(() => stories(without)).join('\n'),
      /needs its behaviour specification/u,
    )
  })

  it('drops the internal styles bindings from the front matter of its React page', () => {
    const text = render(reactOnly(), 'react', {
      ...covered,
      examples: reactExamples,
      behaviour,
    })
    assert.ok(!text.includes('pathable-internal-loud'))
    assert.ok(!/^\s*styles:/mu.test(defined(text.split('\n---\n')[0])))
    assert.ok(text.startsWith('---\n'))
    assert.ok(text.includes('react:\n'))
  })

  it('keeps the styles bindings in the front matter of a static page on the React target', () => {
    const staticPage = pageWith(
      '# Widget\n\n## Variants\n\n<!-- variants -->\n\n<!-- css-files -->\n\n## Guarantees\n\nG.\n',
      {
        name: 'Widget',
        kind: 'component',
        implementations: STATIC_PUBLIC,
        variants: [
          {
            ...variants[0],
            values: variants[0].values.map((entry) => ({
              ...entry,
              styles: entry.styles === 'none' ? 'none' : 'w--loud',
            })),
          },
        ],
        react: { export: 'Widget', props: [] },
      },
    )
    const text = render(staticPage, 'react', {
      ...covered,
      cssFiles: ['css/w.css'],
      guarantees: 'G.',
      stylesPage: '',
    })
    assert.ok(text.includes('styles: w--loud'))
  })
})

describe('component docs: React behaviour on a static styles page', () => {
  const behaviour = {
    name: 'Widget',
    scenarios: [
      {
        name: 'It toggles',
        steps: [{ keyword: 'Given', text: 'a toggle widget' }],
      },
    ],
    invariants: [],
    deviations: [],
  }
  const record = pageWith(
    '# Widget\n\nIntro.\n\n<!-- example: loud -->\n\n<!-- css-files -->\n\n## Variants\n\nNone.\n\n## Guarantees\n\n<!-- behaviour -->\n\n## The consumer owns\n\nText.\n',
    {
      name: 'Widget',
      slug: 'widget',
      kind: 'component',
      summary: 'A test widget.',
      implementations: {
        styles: { behaviour: 'static', visibility: 'public' },
        react: { behaviour: 'interactive', visibility: 'public' },
      },
      react: { export: 'Widget', props: [] },
    },
  )
  const sources = {
    ...covered,
    behaviour,
    cssFiles: ['css/w.css'],
    storybookBlocks: '../.storybook/component-docs-blocks',
  }
  const section = [
    '### Behaviour',
    '',
    'The behaviour specification, `widget.feature`, states this behaviour; the `@pathableai/react` implementation is verified against it.',
    '',
    '#### Scenarios',
    '',
    '- **It toggles**',
  ].join('\n')
  const note =
    'The interactive behaviour of this component is available in `@pathableai/react` only for now.'

  it('writes the Behaviour section on the React page', () => {
    const text = render(record, 'react', sources)
    assert.ok(text.includes(section))
    assert.ok(!text.includes('<!-- behaviour -->'))
    assert.ok(!text.includes(note))
  })

  it('writes the Behaviour section on the Storybook page, without the React-only package note', () => {
    const { mdx } = render(record, 'storybook', sources)
    assert.ok(mdx.includes('### Behaviour'))
    assert.ok(mdx.includes('- **It toggles**'))
    assert.ok(!mdx.includes('<!-- behaviour -->'))
    assert.ok(!mdx.includes('Packages:'))
  })

  it('writes the note in place of the marker on the styles page', () => {
    const text = render(record, 'styles', sources)
    assert.ok(text.includes(`## Guarantees\n\n${note}\n\n## The consumer owns`))
    assert.ok(!text.includes('<!-- behaviour -->'))
    assert.ok(!text.includes('### Behaviour'))
  })

  it('throws when the behaviour specification was not read', () => {
    const { behaviour: _read, ...without } = sources
    for (const target of ['react', 'storybook'] as const) {
      assert.match(
        problems(() => render(record, target, without)).join('\n'),
        /needs its behaviour specification \(widget\.feature\)/u,
      )
    }
  })
})
