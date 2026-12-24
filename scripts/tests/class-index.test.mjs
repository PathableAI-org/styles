import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  ComponentDocsError,
  groupByFolder,
  pathableClasses,
  renderClassNamePage,
  renderedClasses,
} from '@pathableai/component-pages'

const STATIC_PUBLIC = {
  styles: { behaviour: 'static', visibility: 'public' },
  react: { behaviour: 'static', visibility: 'public' },
}

const prose =
  'Intro\n\n<!-- class-index -->\n\n## Utility classes\n\n<!-- utility-index -->\n'
const pages = [
  {
    file: 'button.md',
    slug: 'button',
    data: {
      kind: 'component',
      implementations: STATIC_PUBLIC,
      'styles-class': 'pathable-button',
      react: { export: 'Button' },
    },
  },
  {
    file: 'utilities-color.md',
    slug: 'utilities-color',
    data: { kind: 'utility', classes: ['text-<token>', 'bg-<token>'] },
  },
]
const stylesPages = new Map([
  ['button.md', 'Use `pathable-button` and `pathable-button--big`.'],
  [
    'utilities-color.md',
    'Use `pathable-text-primary`; see pathable-button--big.',
  ],
])
const example = (html) =>
  new Map([['button', [{ where: 'button/default.jsx', html }]]])
const build = (html) =>
  renderClassNamePage({ prose, stylesPages, pages, rendered: example(html) })

describe('class index', () => {
  it('does not credit a class the example applies through className', () => {
    const out = renderClassNamePage({
      prose,
      stylesPages,
      pages,
      rendered: new Map([
        [
          'button',
          [
            {
              where: 'button/default.jsx',
              html: '<div class="pathable-button--big"><a class="pathable-button"></a></div>',
              source:
                '<div className="pathable-button--big mt-2"><Button /></div>',
            },
          ],
        ],
      ]),
    })
    assert.match(
      out,
      /`pathable-button--big` \| The application applies it through `className`/u,
    )
    assert.match(out, /`pathable-button` \| \[`Button`\]/u)
  })

  it('credits a class an additional export declares to that export', () => {
    const grouped = [
      {
        file: 'button.md',
        slug: 'button',
        data: {
          kind: 'component',
          implementations: STATIC_PUBLIC,
          'styles-class': 'pathable-button',
          react: {
            export: 'Button',
            'additional-exports': [
              { export: 'ButtonGroup', classes: ['pathable-button--big'] },
            ],
          },
        },
      },
    ]
    const out = renderClassNamePage({
      prose,
      stylesPages,
      pages: grouped,
      rendered: example(
        '<ul class="pathable-button--big"><li class="pathable-button"></li></ul>',
      ),
    })
    assert.match(out, /`pathable-button--big` \| \[`ButtonGroup`\]/u)
    assert.match(out, /`pathable-button` \| \[`Button`\]/u)
    assert.doesNotMatch(out, /`pathable-button--big` \| \[`Button`\]/u)
  })

  it('fails an additional export class that no example renders', () => {
    const grouped = [
      {
        file: 'button.md',
        slug: 'button',
        data: {
          kind: 'component',
          implementations: STATIC_PUBLIC,
          'styles-class': 'pathable-button',
          react: {
            export: 'Button',
            'additional-exports': [
              { export: 'ButtonGroup', classes: ['pathable-buton--big'] },
            ],
          },
        },
      },
    ]
    assert.throws(
      () =>
        renderClassNamePage({
          prose,
          stylesPages,
          pages: grouped,
          rendered: example('<a class="pathable-button"></a>'),
        }),
      /button: react\.additional-exports\[0\]\.classes lists `pathable-buton--big`, which no example renders/u,
    )
  })

  it("credits a client-only state's class to the export, not to className", () => {
    const clientOnly = [
      {
        ...pages[0],
        data: {
          ...pages[0].data,
          react: { export: 'Button', 'client-only': ['open'] },
        },
      },
    ]
    const out = renderClassNamePage({
      prose,
      stylesPages,
      pages: clientOnly,
      rendered: example('<a class="pathable-button"></a>'),
      fixtures: new Map([
        [
          'button',
          new Map([['open', { html: '<a class="pathable-button--big"></a>' }]]),
        ],
      ]),
    })
    assert.match(out, /`pathable-button--big` \| \[`Button`\]/u)
  })

  it("does not credit a client-only state's class the examples apply through className", () => {
    const clientOnly = [
      {
        ...pages[0],
        data: {
          ...pages[0].data,
          react: { export: 'Button', 'client-only': ['open'] },
        },
      },
    ]
    const out = renderClassNamePage({
      prose,
      stylesPages,
      pages: clientOnly,
      rendered: new Map([
        [
          'button',
          [
            {
              where: 'button/default.jsx',
              html: '<div class="pathable-button--big"><a class="pathable-button"></a></div>',
              source: '<div className="pathable-button--big"><Button /></div>',
            },
          ],
        ],
      ]),
      fixtures: new Map([
        [
          'button',
          new Map([
            [
              'open',
              {
                html: '<div class="pathable-button--big"><a class="pathable-button"></a></div>',
              },
            ],
          ]),
        ],
      ]),
    })
    assert.match(
      out,
      /`pathable-button--big` \| The application applies it through `className`/u,
    )
  })

  it('reads class names from text and attributes', () => {
    assert.deepEqual(
      [...pathableClasses('pathable-a-, hover:pathable-b__c pathable- x')],
      ['pathable-a', 'pathable-b__c'],
    )
    assert.deepEqual(
      [...renderedClasses('<a class="pathable-x foo pathable-y--z"></a>')],
      ['pathable-x', 'pathable-y--z'],
    )
  })

  it('skips custom properties and path segments', () => {
    assert.deepEqual(
      [
        ...pathableClasses(
          '`--pathable-color-bg`, var(--pathable-color-link), agent-guidance/pathable-react/SKILL.md pathable-x.md',
        ),
      ],
      [],
    )
  })

  it('lists utility patterns in a second table', () => {
    const page = build('<button class="pathable-button"></button>')
    assert.match(
      page,
      /\| Class pattern \| Styles page \|\n\| --- \| --- \|\n\| `bg-<token>` \| `@pathableai\/styles\/components\/utilities-color\.md` \|\n\| `text-<token>`/u,
    )
  })

  it('groups rendered examples by folder', () => {
    const grouped = groupByFolder([
      { where: 'button/a.jsx', html: '' },
      { where: 'card/a.jsx', html: '' },
      { where: 'button/b.jsx', html: '' },
    ])
    assert.deepEqual([...grouped.keys()], ['button', 'card'])
    assert.equal(grouped.get('button').length, 2)
  })

  it('lists the component that renders a class, and follows the example', () => {
    const page = build('<button class="pathable-button">x</button>')
    assert.match(
      page,
      /\| `pathable-button` \| \[`Button`\]\(components\/button\.md\)/u,
    )
    assert.match(
      page,
      /\| `pathable-button--big` \| The application applies it through `className`/u,
    )
    const changed = build(
      '<button class="pathable-button pathable-button--big">x</button>',
    )
    assert.notEqual(changed, page)
    assert.match(changed, /\| `pathable-button--big` \| \[`Button`\]/u)
  })

  it('indexes every documented class with its styles path', () => {
    const page = build('<button class="pathable-button"></button>')
    for (const name of [
      'pathable-button',
      'pathable-button--big',
      'pathable-text-primary',
    ]) {
      assert.match(page, new RegExp(`\\| \`${name}\` \\|`, 'u'))
    }
    assert.match(
      page,
      /`pathable-text-primary` \| [^|]+ \| `@pathableai\/styles\/components\/utilities-color\.md` \|/u,
    )
  })

  it('names the owner page for a block class, else every page naming it', () => {
    const page = build('<button class="pathable-button"></button>')
    assert.match(
      page,
      /`pathable-button--big` \| [^|]+ \| `@pathableai\/styles\/components\/button\.md` \|/u,
    )
    assert.doesNotMatch(page, /button--big` \|[^\n]*utilities-color/u)
    const shared = renderClassNamePage({
      prose,
      stylesPages: new Map([
        ['a.md', 'pathable-zed'],
        ['b.md', 'pathable-zed'],
      ]),
      pages: [],
      rendered: new Map(),
    })
    assert.match(
      shared,
      /`@pathableai\/styles\/components\/a\.md`, `@pathableai\/styles\/components\/b\.md`/u,
    )
  })

  it('fails on a rendered class no styles page documents', () => {
    assert.throws(
      () => build('<button class="pathable-nope"></button>'),
      (error) =>
        error instanceof ComponentDocsError &&
        /button\/default\.jsx renders `pathable-nope`/u.test(error.message),
    )
  })
})
