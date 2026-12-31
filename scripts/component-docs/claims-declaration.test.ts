import { afterAll, assert, expect, it } from '@effect/vitest'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  declarationErrors,
  enrolled,
  removedDeclarations,
} from './claims-declaration.ts'
import { FAMILIES, REGION_WIDTHS } from '@pathableai/component-pages'

const STATIC_PUBLIC = {
  styles: { behaviour: 'static', visibility: 'public' },
  react: { behaviour: 'static', visibility: 'public' },
}

const scratch = mkdtempSync(join(tmpdir(), 'claims-declaration-'))
afterAll(() => rmSync(scratch, { recursive: true, force: true }))

const fixturesRoot = join(scratch, 'fixtures')
mkdirSync(join(fixturesRoot, 'widget'), { recursive: true })
writeFileSync(
  join(fixturesRoot, 'widget', 'default.html'),
  '<div class="widget"><button id="first">One</button><button id="second">Two</button><span class="twin"></span><span class="twin"></span><span class="wrap"><input type="text" aria-label="Name" /></span></div>',
)
writeFileSync(
  join(fixturesRoot, 'widget', 'checked.html'),
  '<div class="widget widget--checked"></div>',
)

type Item = Record<string, unknown>

/** One family of a declaration, loose on purpose: tests write malformed values. */
interface Entry {
  cases?: unknown
  cues?: Record<string, unknown> | undefined
  distinct?: Array<unknown>
  regions?: unknown
  'not-applicable'?: unknown
  'focus-order'?: unknown
}

type FamilyKey =
  | 'colour-alone'
  | 'forced-colours'
  | 'keyboard'
  | 'non-text-contrast'
  | 'reflow'
  | 'sparkle'
  | 'text-contrast'
  | 'text-spacing'

type Change = (value: Declaration) => void

interface Declaration {
  [key: string]: unknown
  states: [Item, ...Array<Item>]
  regions: [Item, Item, Item, ...Array<Item>]
  families: Record<FamilyKey, Entry>
}

/** A complete, valid declaration; `change` edits a copy of it. */
const declaration = (change: Change = () => {}) => {
  const value: Declaration = {
    states: [{ id: 'first-button', fixture: 'default', selector: '#first' }],
    regions: [
      { id: 'the-box', fixture: 'checked', selector: '.widget' },
      { id: 'first-region', fixture: 'default', selector: '#first' },
      { id: 'second-region', fixture: 'default', selector: '#second' },
    ],
    families: Object.fromEntries(
      FAMILIES.map(({ id }) => [id, { cases: ['default', 'first-button'] }]),
    ) as unknown as Record<FamilyKey, Entry>,
  }
  value.families.keyboard['focus-order'] = { default: ['#first', '#second'] }
  value.families['colour-alone'].cues = {
    default: 'A label.',
    'first-button': 'A label.',
  }
  value.families['colour-alone'].distinct = [['first-region', 'second-region']]
  value.families['forced-colours'].distinct = [
    ['first-region', 'second-region'],
  ]
  value.families['text-contrast'] = { 'not-applicable': 'No text.' }
  change(value)
  return value
}

const page = (accessibility: unknown, kind = 'component') => ({
  slug: 'widget',
  data: {
    kind,
    ...(kind === 'component' ? { implementations: STATIC_PUBLIC } : {}),
    accessibility,
  },
})
const errorsOf = (change: Change) =>
  declarationErrors(page(declaration(change)), { fixturesRoot })
const only = (errors: ReadonlyArray<string>, text: string) => {
  assert.strictEqual(errors.length, 1, errors.join('\n'))
  assert.ok(errors[0]?.includes(text), errors[0])
  assert.ok(errors[0]?.startsWith('widget.md: '), errors[0])
}

/**
 * Adds two regions drawn at every width, and a `distinct` group of them to
 * each family named, so those families stay covered at each region width.
 */
const addUnscopedGroup = (
  value: Declaration,
  families: ReadonlyArray<FamilyKey> = ['colour-alone', 'forced-colours'],
) => {
  value.regions.push(
    { id: 'free-a', fixture: 'default', selector: '#first' },
    { id: 'free-b', fixture: 'default', selector: '#second' },
  )
  for (const family of families) {
    value.families[family].distinct?.push(['free-a', 'free-b'])
  }
}

it('lists the twelve families, each with its criteria', () => {
  assert.strictEqual(FAMILIES.length, 12)
  for (const family of FAMILIES) {
    assert.ok(family.id && family.name && family.criteria)
    assert.ok(!('checker' in family))
  }
})

it('a valid full declaration has no errors', () => {
  expect(errorsOf(() => {})).toStrictEqual([])
  assert.strictEqual(enrolled(page(declaration())), true)
})

it('field-boundary: a selector around a field is accepted; anything else is an error', () => {
  const key = (selector: unknown) => (value: Declaration) => {
    value['field-boundary'] = selector
  }
  expect(errorsOf(key('.wrap'))).toStrictEqual([])
  for (const bad of [5, '', '  ', ['.wrap']]) {
    only(errorsOf(key(bad)), '"field-boundary" must be a non-empty selector')
  }
  only(errorsOf(key('###')), 'is not a valid selector')
  for (const outer of ['body', ':root', 'html']) {
    only(
      errorsOf(key(outer)),
      '"field-boundary" matches no element around a field',
    )
  }
  only(
    errorsOf(key('.twin')),
    '"field-boundary" matches no element around a field in fixtures/widget/',
  )
  only(
    errorsOf((value) => {
      value['field-boundary'] = '.wrap'
      value.families['non-text-contrast'] = { 'not-applicable': 'None.' }
      value.families['forced-colours'] = { 'not-applicable': 'None.' }
    }),
    '"field-boundary" is never measured',
  )
  only(
    errorsOf((value) => {
      value['field-bounds'] = '.wrap'
    }),
    'unknown key "field-bounds"',
  )
})

it('a page without a declaration is not enrolled and has no declaration errors', () => {
  const plain = {
    slug: 'widget',
    data: { kind: 'component', implementations: STATIC_PUBLIC },
  }
  assert.strictEqual(enrolled(plain), false)
  expect(declarationErrors(plain, { fixturesRoot })).toStrictEqual([])
})

it('rejects a declaration on a page that is not a component page', () => {
  only(
    declarationErrors(page(declaration(), 'token'), { fixturesRoot }),
    'only a component page may declare accessibility claims',
  )
})

it('rejects a declaration that is not a mapping, an unknown key and missing families', () => {
  only(declarationErrors(page(['x']), { fixturesRoot }), 'must be a mapping')
  only(
    errorsOf((value) => {
      value.extra = true
    }),
    'unknown key "extra"',
  )
  only(
    errorsOf((value) => {
      delete (value as Partial<Declaration>).families
    }),
    'missing "families"',
  )
})

it('rejects an unknown family', () => {
  only(
    errorsOf((value) => {
      value.families.sparkle = { cases: ['default'] }
    }),
    'unknown family "sparkle"',
  )
})

it('rejects a family neither claimed nor not applicable', () => {
  only(
    errorsOf((value) => {
      delete (value.families as Partial<Declaration['families']>)[
        'text-spacing'
      ]
    }),
    'family "text-spacing" is neither claimed nor marked not applicable',
  )
})

it('rejects an empty or whitespace reason, and a reason with cases', () => {
  for (const reason of ['', '   ']) {
    only(
      errorsOf((value) => {
        value.families['text-contrast'] = { 'not-applicable': reason }
      }),
      '"not-applicable" needs a non-empty reason',
    )
  }
  only(
    errorsOf((value) => {
      value.families['text-contrast'] = {
        'not-applicable': 'No text.',
        cases: ['default'],
      }
    }),
    'both "cases" and "not-applicable"',
  )
})

it('rejects reflow marked not applicable, whatever the reason', () => {
  for (const reason of ['Two-dimensional content.', 'two-dimensional', 'x']) {
    only(
      errorsOf((value) => {
        value.families.reflow = { 'not-applicable': reason }
      }),
      'reflow cannot be marked not applicable',
    )
  }
})

it('rejects empty cases and a case that is neither a fixture nor a state', () => {
  only(
    errorsOf((value) => {
      value.families.reflow = { cases: [] }
    }),
    '"cases" must be a non-empty list',
  )
  only(
    errorsOf((value) => {
      value.families.reflow = { cases: 'default' }
    }),
    '"cases" must be a non-empty list',
  )
  only(
    errorsOf((value) => {
      value.families.reflow = { cases: ['default', 'missing'] }
    }),
    'case "missing"',
  )
  only(
    errorsOf((value) => {
      value.families.reflow = { cases: ['the-box'] }
    }),
    'case "the-box"',
  )
})

it('accepts a state inside a fixture and rejects zero or two matches', () => {
  expect(errorsOf(() => {})).toStrictEqual([])
  only(
    errorsOf((value) => {
      value.states[0].selector = '.nothing'
    }),
    'state "first-button": selector ".nothing" must match exactly one element',
  )
  only(
    errorsOf((value) => {
      value.states[0].selector = '.twin'
    }),
    'it matches 2',
  )
  only(
    errorsOf((value) => {
      value.states[0].selector = '###'
    }),
    'not a valid selector',
  )
})

it('rejects a state whose fixture is missing, a bad or duplicate id, and an id equal to a fixture', () => {
  only(
    errorsOf((value) => {
      value.regions[0].fixture = 'ghost'
    }),
    'fixtures/widget/ghost.html does not exist',
  )
  only(
    errorsOf((value) => {
      value.states.push({
        id: 'First_Button',
        fixture: 'default',
        selector: '#second',
      })
    }),
    'kebab-case',
  )
  only(
    errorsOf((value) => {
      value.regions[0].id = 'first-button'
    }),
    'duplicate id',
  )
  only(
    errorsOf((value) => {
      value.regions[0].id = 'checked'
    }),
    'equals the fixture name "checked"',
  )
})

it('rejects a bad focus-order', () => {
  only(
    errorsOf((value) => {
      value.families.keyboard['focus-order'] = { checked: ['#a'] }
    }),
    '"focus-order" names "checked"',
  )
  only(
    errorsOf((value) => {
      value.families.keyboard['focus-order'] = { default: [] }
    }),
    'non-empty list of selectors',
  )
  only(
    errorsOf((value) => {
      value.families.keyboard['focus-order'] = { default: [1] }
    }),
    'non-empty list of selectors',
  )
  only(
    errorsOf((value) => {
      value.families.reflow['focus-order'] = { default: ['#a'] }
    }),
    'unknown key "focus-order"',
  )
})

it('rejects colour-alone without a cue for every case, with an empty cue or a cue for a non-case', () => {
  only(
    errorsOf((value) => {
      delete value.families['colour-alone'].cues
    }),
    'needs "cues"',
  )
  only(
    errorsOf((value) => {
      delete value.families['colour-alone'].cues?.['first-button']
    }),
    'case "first-button"',
  )
  only(
    errorsOf((value) => {
      value.families['colour-alone'].cues!['default'] = ' '
    }),
    'case "default"',
  )
  only(
    errorsOf((value) => {
      value.families['colour-alone'].cues!['checked'] = 'A tick.'
    }),
    'names "checked", which is not a case',
  )
  only(
    errorsOf((value) => {
      value.families.reflow.cues = {}
    }),
    'unknown key "cues"',
  )
})

it('accepts the optional pseudo, inset and hide of a region and rejects bad values', () => {
  const region = (extra: Item) => (value: Declaration) => {
    Object.assign(value.regions[0], extra)
  }
  expect(errorsOf(region({ pseudo: 'before' }))).toStrictEqual([])
  expect(errorsOf(region({ pseudo: 'after', inset: -2 }))).toStrictEqual([])
  expect(errorsOf(region({ inset: 1.5, hide: 'image' }))).toStrictEqual([])
  expect(errorsOf(region({ hide: 'element' }))).toStrictEqual([])
  only(
    errorsOf(region({ pseudo: 'marker' })),
    '"pseudo" must be "before" or "after"',
  )
  for (const inset of ['2px', null, Number.POSITIVE_INFINITY, Number.NaN]) {
    only(errorsOf(region({ inset })), '"inset" must be a finite number of px')
  }
  expect(errorsOf(region({ hide: 'outline' }))).toStrictEqual([])
  only(
    errorsOf(region({ hide: 'all' })),
    '"hide" must be "element", "image" or "outline"',
  )
  only(
    errorsOf((value) => {
      value.states[0].pseudo = 'before'
    }),
    'state "first-button": unknown key "pseudo"',
  )
})

it('a family lists regions: declared, without repeats and measured', () => {
  const regions = (list: unknown) => (value: Declaration) => {
    value.families['non-text-contrast'].regions = list
  }
  expect(errorsOf(regions(['first-region']))).toStrictEqual([])
  expect(errorsOf(regions(['first-region', 'second-region']))).toStrictEqual([])
  for (const list of [[], 'first-region', [1]]) {
    only(
      errorsOf(regions(list)),
      '"regions" must be a non-empty list of region ids',
    )
  }
  only(
    errorsOf(regions(['first-region', 'first-region'])),
    'repeats "first-region"',
  )
  only(errorsOf(regions(['ghost'])), '"ghost", which is not a declared region')
  only(
    errorsOf(regions(['first-button'])),
    '"first-button", which is not a declared region',
  )
  only(errorsOf(regions(['the-box'])), 'region "the-box" is never measured')
  expect(
    errorsOf((value) => {
      value.families['non-text-contrast'] = {
        cases: ['checked'],
        regions: ['the-box'],
      }
    }),
  ).toStrictEqual([])
  only(
    errorsOf((value) => {
      value.families.reflow.regions = ['first-region']
    }),
    'unknown key "regions"',
  )
  expect(
    errorsOf((value) => {
      value.families['forced-colours'].regions = ['first-region']
    }),
  ).toStrictEqual([])
})

it('distinct holds groups of at least two different declared regions', () => {
  const distinct = (groups: unknown) => (value: Declaration) => {
    value.families['forced-colours'].distinct = groups as Array<unknown>
  }
  expect(errorsOf(distinct([['first-region', 'second-region']]))).toStrictEqual(
    [],
  )
  for (const groups of [[], 'x']) {
    only(
      errorsOf(distinct(groups)),
      '"distinct" must be a non-empty list of groups',
    )
  }
  for (const group of [
    ['first-region'],
    ['first-region', 'first-region'],
    [],
    'x',
  ]) {
    only(
      errorsOf(distinct([group])),
      'each "distinct" group must list at least two different region ids',
    )
  }
  only(
    errorsOf(distinct([['first-region', 'ghost']])),
    '"distinct" names "ghost", which is not a declared region',
  )
  only(
    errorsOf((value) => {
      value.families.reflow.distinct = [['first-region', 'second-region']]
    }),
    'unknown key "distinct"',
  )
})

it('a region may list the viewport widths it is drawn at', () => {
  // Unscoped regions keep every case covered at each width.
  const widths = (list: unknown) => (value: Declaration) => {
    value.regions[1].widths = list
    addUnscopedGroup(value)
  }
  expect(REGION_WIDTHS).toStrictEqual([1280, 375])
  for (const list of [[1280], [375], [1280, 375], [375, 1280]]) {
    expect(errorsOf(widths(list))).toStrictEqual([])
  }
  for (const list of [[], 1280, '1280', [1280, '375'], null]) {
    only(
      errorsOf(widths(list)),
      '"widths" must be a non-empty list of viewport widths',
    )
  }
  only(errorsOf(widths([320])), '"widths" names 320, which is not one of')
  only(errorsOf(widths([1280, 1280])), '"widths" repeats 1280')
  only(
    errorsOf((value) => {
      value.states[0].widths = [1280]
    }),
    'unknown key "widths"',
  )
})

it('a distinct group needs a width all its regions share', () => {
  // Unscoped regions keep every case covered at each width.
  const scoped = (first: unknown, second: unknown) => (value: Declaration) => {
    value.regions[1].widths = first
    value.regions[2].widths = second
    addUnscopedGroup(value)
  }
  expect(errorsOf(scoped([1280], [1280, 375]))).toStrictEqual([])
  expect(errorsOf(scoped([1280], undefined))).toStrictEqual([])
  const errors = errorsOf(scoped([1280], [375]))
  assert.ok(errors.length >= 1, 'a group sharing no width is rejected')
  for (const error of errors) {
    assert.ok(error.includes('its regions share no width'), error)
  }
})

it('a case needing a distinct group is covered at each region width', () => {
  const wide = ['first-region', 'second-region']
  const narrow = ['narrow-a', 'narrow-b']
  const families = ['colour-alone', 'forced-colours'] as const
  // Each family is tested alone: the other one is covered at both widths, so
  // an error can only come from the family under test.
  for (const family of families) {
    const other = family === 'colour-alone' ? 'forced-colours' : 'colour-alone'
    const scoped =
      (groups: Array<unknown>, extra: Change = () => {}) =>
      (value: Declaration) => {
        // Colour-alone keeps only the state case, so each family has one case
        // needing coverage (forced-colours needs only its declared states).
        value.families['colour-alone'].cases = ['first-button']
        value.families['colour-alone'].cues = { 'first-button': 'A label.' }
        value.regions[1].widths = [1280]
        value.regions[2].widths = [1280]
        value.regions.push(
          {
            id: 'narrow-a',
            fixture: 'default',
            selector: '#first',
            widths: [375],
          },
          {
            id: 'narrow-b',
            fixture: 'default',
            selector: '#second',
            widths: [375],
          },
        )
        value.families[family].distinct = groups
        value.families[other].distinct = []
        addUnscopedGroup(value, [other])
        extra(value)
      }
    only(
      errorsOf(scoped([wide])),
      `case "first-button" is not covered by any "distinct" group at 375 px`,
    )
    assert.ok(errorsOf(scoped([wide]))[0]?.includes(family), family)
    expect(errorsOf(scoped([wide, narrow])), family).toStrictEqual([])
    expect(
      errorsOf(
        scoped([wide], (value) => {
          value.families[family].distinct?.push(['free-c', 'free-d'])
          value.regions.push(
            { id: 'free-c', fixture: 'default', selector: '#first' },
            { id: 'free-d', fixture: 'default', selector: '#second' },
          )
        }),
      ),
      family,
    ).toStrictEqual([])
  }
})

it('a claimed colour-alone needs distinct groups covering every case', () => {
  only(
    errorsOf((value) => {
      delete value.families['colour-alone'].distinct
    }),
    'a claimed colour-alone family needs "distinct"',
  )
})

it('a distinct group must hold a region of each fixture case, and inside each state', () => {
  const alone = (change: Entry) => (value: Declaration) => {
    Object.assign(value.families['colour-alone'], change)
  }
  // A region of a different fixture does not cover the default fixture.
  const errors = errorsOf(
    alone({
      cases: ['default'],
      cues: { default: 'A label.' },
      distinct: [['the-box', 'first-region']],
    }),
  )
  expect(errors).toStrictEqual([])
  const uncovered = errorsOf((value) => {
    value.regions.push({
      id: 'other-box',
      fixture: 'checked',
      selector: '.widget',
    })
    alone({
      cases: ['default'],
      cues: { default: 'A label.' },
      distinct: [['the-box', 'other-box']],
    })(value)
  })
  only(uncovered, 'case "default" is not covered by any "distinct" group')
  // The state's element is #first: a group of regions beside it does not cover it.
  const outside = errorsOf((value) => {
    value.states[0].selector = '.twin:first-of-type'
    value.states[0].selector = '#second'
    value.families['colour-alone'].distinct = [['first-region', 'the-box']]
  })
  assert.ok(
    outside.some((error) =>
      error.includes('case "first-button" is not covered'),
    ),
    outside.join('\n'),
  )
})

it('a claimed forced-colours with a declared state needs distinct covering it', () => {
  only(
    errorsOf((value) => {
      delete value.families['forced-colours'].distinct
    }),
    'a claimed forced-colours family with a declared state needs "distinct"',
  )
  expect(
    errorsOf((value) => {
      value.families['forced-colours'] = { cases: ['default'] }
    }),
  ).toStrictEqual([])
  only(
    errorsOf((value) => {
      value.states[0].selector = '#second'
      value.families['forced-colours'].distinct = [['first-region', 'the-box']]
    }),
    'case "first-button" is not covered by any "distinct" group',
  )
})

it('a declared but invalid region reports only its own error', () => {
  only(
    errorsOf((value) => {
      value.regions[1].selector = '.nothing'
      value.families['non-text-contrast'].regions = ['first-region']
    }),
    'region "first-region": selector ".nothing" must match exactly one element',
  )
  only(
    errorsOf((value) => {
      value.regions[1].fixture = 'ghost'
      value.families['forced-colours'].distinct = [
        ['first-region', 'second-region'],
      ]
    }),
    'region "first-region": fixtures/widget/ghost.html does not exist',
  )
})

it('a region is measured by a whole fixture case or a state that holds it', () => {
  const only_ =
    (cases: ReadonlyArray<string>, region: string) => (value: Declaration) => {
      value.families['non-text-contrast'] = { cases, regions: [region] }
    }
  expect(errorsOf(only_(['first-button'], 'first-region'))).toStrictEqual([])
  expect(errorsOf(only_(['default'], 'second-region'))).toStrictEqual([])
  only(
    errorsOf(only_(['first-button'], 'second-region')),
    'region "second-region" is never measured',
  )
})

// --- Removed declarations -------------------------------------------------

const claim = (...ids: ReadonlyArray<string>) => ({
  slug: 'widget',
  file: 'widget.md',
  data: {
    kind: 'component',
    implementations: STATIC_PUBLIC,
    accessibility: {
      families: Object.fromEntries(
        FAMILIES.map(({ id }) => [
          id,
          ids.includes(id) ? { cases: ['default'] } : { 'not-applicable': 'x' },
        ]),
      ),
    },
  },
})
const bare = {
  slug: 'widget',
  file: 'widget.md',
  data: { kind: 'component', implementations: STATIC_PUBLIC },
}

it('a removed declaration or page is an error', () => {
  only(removedDeclarations([claim('reflow')], [bare]), 'was removed')
  only(removedDeclarations([claim('reflow')], []), 'removed with the page')
})

it('a removed or turned-off family is an error', () => {
  only(
    removedDeclarations([claim('reflow', 'keyboard')], [claim('reflow')]),
    'family "keyboard"',
  )
})

it('a kept, added or never-declared claim is no error', () => {
  expect(
    removedDeclarations([claim('reflow')], [claim('reflow', 'keyboard')]),
  ).toStrictEqual([])
  expect(removedDeclarations([bare], [claim('reflow')])).toStrictEqual([])
  expect(removedDeclarations([bare], [])).toStrictEqual([])
})
