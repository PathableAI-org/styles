import { afterAll, assert, describe, expect, it } from '@effect/vitest'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { checkReactProps } from './react-props.ts'
import { ComponentDocsError } from '@pathableai/component-pages'

const STATIC_PUBLIC = {
  styles: { behaviour: 'static', visibility: 'public' },
  react: { behaviour: 'static', visibility: 'public' },
}

const root = mkdtempSync(join(tmpdir(), 'react-props-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

/** A fake package: dist/index.d.ts plus DOM attributes outside dist/. */
function fixturePackage(name: string, declarations: string) {
  const dir = join(root, name)
  mkdirSync(join(dir, 'dist'), { recursive: true })
  mkdirSync(join(dir, 'vendor'), { recursive: true })
  writeFileSync(
    join(dir, 'vendor/attrs.d.ts'),
    'export interface Attrs { className?: string; name?: string }\n',
  )
  writeFileSync(
    join(dir, 'dist/index.d.ts'),
    `import type { Attrs } from '../vendor/attrs'\n${declarations}\n`,
  )
  return join(dir, 'dist/index.d.ts')
}

const MATCHING = `
type Tone = 'plain' | 'loud'
interface Base { label: string; children?: never }
export declare function Widget(
  props: Base & Attrs & ({ tone?: Tone; extra?: never } | { tone: 'plain'; multi: true })
): null
`

const variants = (...values: ReadonlyArray<string>) => [
  {
    axis: 'tone',
    default: 'plain',
    values: values.map((value) => ({
      value,
      react: { prop: 'tone', value },
    })),
  },
]
const page = (
  react: Record<string, unknown> = {},
  axes: Array<unknown> = variants('plain', 'loud'),
) => ({
  slug: 'widget',
  file: 'widget.md',
  data: {
    kind: 'component',
    implementations: STATIC_PUBLIC,
    react: {
      export: 'Widget',
      props: ['label', 'multi'].map((name) => ({ name, description: 'x' })),
      ...react,
    },
    variants: axes,
  },
})
const coverage = new Map([['widget', new Set()]])

function problems(entry: string, widget = page()): ReadonlyArray<string> {
  try {
    checkReactProps({ pages: [widget], coverage, entry })
    return []
  } catch (error) {
    assert.ok(error instanceof ComponentDocsError)
    return error.problems
  }
}
const names = (list: ReadonlyArray<string>, text: string) =>
  list.filter((item) => item.includes(text))

describe('react props check', () => {
  const entry = fixturePackage('matching', MATCHING)

  it('passes when the declarations match the built types', () => {
    expect(problems(entry)).toStrictEqual([])
  })

  it('fails a declared prop the types do not export', () => {
    const found = problems(
      entry,
      page({
        props: ['label', 'multi', 'ghost'].map((name) => ({
          name,
          description: 'x',
        })),
      }),
    )
    expect(found).toStrictEqual([
      'components/widget.md: declares prop `ghost`, which `Widget` does not export',
    ])
  })

  it('does not count an inherited attribute or a never prop as a prop', () => {
    const found = problems(
      entry,
      page({
        props: ['label', 'multi', 'className', 'children'].map((name) => ({
          name,
          description: 'x',
        })),
      }),
    )
    assert.strictEqual(names(found, '`className`').length, 1)
    assert.strictEqual(names(found, '`children`').length, 1)
  })

  it('fails a variant prop the types do not export', () => {
    const axes = [
      {
        axis: 'size',
        default: 'a',
        values: [{ value: 'a', react: { prop: 'size', value: 'a' } }],
      },
    ]
    assert.match(
      problems(entry, page({}, [...variants('plain', 'loud'), ...axes])).join(
        '\n',
      ),
      /declares prop `size`, which `Widget` does not export/u,
    )
  })

  it('fails a bound value the types do not export', () => {
    assert.match(
      problems(entry, page({}, variants('plain', 'loud', 'quiet'))).join('\n'),
      /binds `tone` to "quiet", which `Widget` does not export/u,
    )
  })

  it('fails an exported prop the page does not declare', () => {
    const found = problems(
      entry,
      page({ props: [{ name: 'label', description: 'x' }] }),
    )
    expect(found).toStrictEqual([
      'components/widget.md: `Widget` exports prop `multi`, which the page does not declare: add it to react.props, or bind it to a variant value',
    ])
  })

  it('fails an exported value no variant value binds', () => {
    assert.match(
      problems(entry, page({}, variants('plain'))).join('\n'),
      /exports `tone` value "loud", which no variant value binds/u,
    )
  })

  describe('additional exports', () => {
    const withGroup = fixturePackage(
      'group',
      `${MATCHING}
export declare function WidgetGroup(props: { items: string; children?: never }): null
`,
    )
    const extra = (props: Array<unknown>) => ({
      'additional-exports': [
        { export: 'WidgetGroup', classes: ['pathable-widget-group'], props },
      ],
    })
    const items = [{ name: 'items', description: 'x' }]

    it('checks an additional export like the main one, without variants', () => {
      expect(problems(withGroup, page(extra(items)))).toStrictEqual([])
    })

    it('fails an exported prop the additional export does not declare', () => {
      expect(problems(withGroup, page(extra([])))).toStrictEqual([
        'components/widget.md: `WidgetGroup` exports prop `items`, which the page does not declare: add it to the props of react.additional-exports[0]',
      ])
    })

    it('fails a declared prop the additional export does not export', () => {
      assert.match(
        problems(
          withGroup,
          page(extra([...items, { name: 'ghost', description: 'x' }])),
        ).join('\n'),
        /declares prop `ghost`, which `WidgetGroup` does not export/u,
      )
    })

    it('fails an additional export the package does not export', () => {
      assert.match(
        problems(entry, page(extra(items))).join('\n'),
        /declares export `WidgetGroup`/u,
      )
    })
  })

  it('fails a missing export and an export with no call signature', () => {
    assert.match(
      problems(entry, page({ export: 'Missing' })).join('\n'),
      /declares export `Missing`/u,
    )
    const plain = fixturePackage(
      'plain',
      'export declare const Widget: string\n',
    )
    assert.match(problems(plain).join('\n'), /no call signature/u)
  })

  it('fails a variant prop whose type is not a union of literals', () => {
    const wide = fixturePackage(
      'wide',
      'export declare function Widget(props: { label: string; multi: boolean; tone?: string }): null\n',
    )
    assert.match(problems(wide).join('\n'), /not a union of literal values/u)
  })

  it('lists every problem together', () => {
    const found = problems(
      entry,
      page(
        { props: [{ name: 'ghost', description: 'x' }] },
        variants('plain', 'quiet'),
      ),
    )
    assert.ok(found.length >= 4)
    assert.ok(
      found.every((problem) => problem.startsWith('components/widget.md: ')),
    )
  })

  it('passes with no covered component, without reading the types entry', () => {
    const missing = join(root, 'absent/dist/index.d.ts')
    const uncovered = {
      slug: 'other',
      file: 'other.md',
      data: { kind: 'component', implementations: STATIC_PUBLIC },
    }
    for (const pages of [[], [uncovered], [page()]]) {
      checkReactProps({
        pages,
        coverage: pages[0]?.slug === 'widget' ? new Map() : coverage,
        entry: missing,
      })
    }
  })

  it('names the missing build when a covered page has no types entry', () => {
    assert.throws(
      () =>
        checkReactProps({
          pages: [page()],
          coverage,
          entry: join(root, 'absent/dist/index.d.ts'),
        }),
      /no built types entry/u,
    )
  })
})
