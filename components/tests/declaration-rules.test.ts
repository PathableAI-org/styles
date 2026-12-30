// Each kind of message the declaration checks report, from broken front matter.
// A change to a message, or to which rules run, shows here.

import { assert, it } from '@effect/vitest'

import type { PageRecord, Problem } from '../declaration.ts'
import {
  FAMILY_IDS,
  accessibilityProblems,
  fieldsProblems,
  guaranteesProblems,
  reactProblems,
  variantProblems,
} from '../index.ts'

const CHECKS = {
  fields: fieldsProblems,
  guarantees: guaranteesProblems,
  variants: (page) => variantProblems(page),
  variantsRender: (page) => variantProblems(page, { depth: 'render' }),
  react: (page) => reactProblems(page),
  reactRequired: (page) => reactProblems(page, { required: true }),
  accessibility: (page) => accessibilityProblems(page),
  accessibilitySelector: (page) =>
    accessibilityProblems(page, { isSelector: () => false }),
  presence: (page) => accessibilityProblems(page, { depth: 'presence' }),
  render: (page) => accessibilityProblems(page, { depth: 'render' }),
} satisfies Record<string, (page: PageRecord) => Array<Problem>>

type Fields = Record<string, unknown>
type Case = readonly [
  title: string,
  check: keyof typeof CHECKS,
  slug: string,
  data: unknown,
  messages: ReadonlyArray<string>,
]

// Sound front matter of each kind, which a case breaks.
const S = { styles: { behaviour: 'static', visibility: 'public' } }
const both = { ...S, react: { behaviour: 'static', visibility: 'public' } }
const reactOnlyImpl = {
  styles: { behaviour: 'interactive', visibility: 'internal' },
  react: { behaviour: 'interactive', visibility: 'public' },
}
const component = (extra: Fields = {}) => ({
  name: 'Widget',
  slug: 'widget',
  kind: 'component',
  summary: 'A widget.',
  implementations: S,
  'styles-class': 'pathable-widget',
  variants: [],
  guarantees: [{ id: 'a', claim: 'A.' }],
  ...extra,
})
const utility = (extra: Fields = {}) => ({
  name: 'Spacing',
  slug: 'utilities-spacing',
  kind: 'utility',
  summary: 'S.',
  uswds: 'https://designsystem.digital.gov/utilities/spacing/',
  classes: ['margin-<value>'],
  guarantees: [{ id: 'a', claim: 'A.' }],
  ...extra,
})
const settings = (extra: Fields = {}) => ({
  name: 'Color',
  slug: 'settings-color',
  kind: 'settings',
  summary: 'C.',
  ...extra,
})
const without = (data: Fields, ...keys: ReadonlyArray<string>) =>
  Object.fromEntries(Object.entries(data).filter(([k]) => !keys.includes(k)))
const impl = (implementations: unknown) => component({ implementations })
const axis = (extra: Fields) => ({
  'styles-class': 'pathable-widget',
  variants: [
    {
      axis: 'tone',
      default: 'plain',
      values: [{ value: 'plain', description: 'P.', styles: 'none' }],
      ...extra,
    },
  ],
})
const react = (extra: Fields) => ({
  kind: 'component',
  implementations: both,
  react: { export: 'Widget', props: [], ...extra },
})
const bound = (
  values: ReadonlyArray<Fields>,
  props: ReadonlyArray<Fields> = [],
) => ({
  ...react({ props }),
  variants: [{ axis: 'size', default: 'a', values }],
})
const families = (over: Fields = {}) => ({
  ...Object.fromEntries(
    FAMILY_IDS.map((id) => [
      id,
      id === 'colour-alone'
        ? { cases: ['flat'], cues: { flat: 'Text.' } }
        : { cases: ['flat'] },
    ]),
  ),
  ...over,
})
const declared = (accessibility: unknown) => ({
  kind: 'component',
  implementations: S,
  accessibility,
})
const withFamilies = (over: Fields, extra: Fields = {}) =>
  declared({ families: families(over), ...extra })

const CASES: ReadonlyArray<Case> = [
  [
    'front matter that is a list',
    'fields',
    'widget',
    [],
    ['Invalid input: expected object, received array'],
  ],
  [
    'front matter that is text',
    'fields',
    'widget',
    'x',
    ['Invalid input: expected object, received string'],
  ],
  [
    'front matter that is a non-finite number',
    'fields',
    'widget',
    Number.NaN,
    ['Invalid input: expected object, received NaN'],
  ],
  [
    'no fields at all',
    'fields',
    'widget',
    {},
    [
      'missing front matter field "name"',
      'missing front matter field "slug"',
      'missing front matter field "kind"',
      'missing front matter field "summary"',
      'missing front matter field "styles-class"',
      'missing front matter field "variants"',
      'missing front matter field "guarantees"',
    ],
  ],
  [
    'a slug that is not the file name, and an unknown kind',
    'fields',
    'widget',
    component({ slug: 'other', kind: 'dynamic' }),
    [
      'slug "other" does not match the file name "widget.md"',
      'kind must be one of component, utility, token, settings; received "dynamic"',
    ],
  ],
  [
    'a retired kind',
    'fields',
    'widget',
    component({ kind: 'static' }),
    [
      'kind "static" is no longer a kind: use kind: component and declare each package\'s behaviour and visibility in "implementations"',
    ],
  ],
  [
    'missing static component fields',
    'fields',
    'widget',
    without(
      component(),
      'styles-class',
      'variants',
      'guarantees',
      'name',
      'summary',
    ),
    [
      'missing front matter field "name"',
      'missing front matter field "summary"',
      'missing front matter field "styles-class"',
      'missing front matter field "variants"',
      'missing front matter field "guarantees"',
    ],
  ],
  [
    'lists that are not lists',
    'fields',
    'widget',
    component({ variants: 'x', guarantees: {} }),
    ['"variants" must be a list', '"guarantees" must be a list'],
  ],
  [
    'an unknown field',
    'fields',
    'widget',
    component({ states: [] }),
    ['unknown front matter field "states"'],
  ],
  [
    'a react field without a React implementation',
    'fields',
    'widget',
    component({ react: {} }),
    [
      'a component page with no React implementation has no "react": declare implementations.react or remove the field',
    ],
  ],
  [
    'static fields on a page not static in styles',
    'fields',
    'widget',
    impl({
      styles: { behaviour: 'interactive', visibility: 'internal' },
      react: { behaviour: 'static', visibility: 'public' },
    }),
    [
      '"styles-class" belongs only to a page whose styles implementation is static and public; this page\'s behaviour is specified in its .feature file, not declared here',
      '"variants" belongs only to a page whose styles implementation is static and public; this page\'s behaviour is specified in its .feature file, not declared here',
      '"guarantees" belongs only to a page whose styles implementation is static and public; this page\'s behaviour is specified in its .feature file, not declared here',
    ],
  ],
  [
    'static fields on a page not static and not interactive',
    'fields',
    'widget',
    impl({ styles: { behaviour: 'static', visibility: 'internal' } }),
    [
      '"styles-class" belongs only to a page whose styles implementation is static and public',
      '"variants" belongs only to a page whose styles implementation is static and public',
      '"guarantees" belongs only to a page whose styles implementation is static and public',
    ],
  ],
  [
    'no implementations',
    'fields',
    'widget',
    without(
      component(),
      'implementations',
      'styles-class',
      'variants',
      'guarantees',
    ),
    ['missing front matter field "implementations"'],
  ],
  [
    'implementations: text',
    'fields',
    'widget',
    without(
      component({ implementations: 'internal' }),
      'styles-class',
      'variants',
      'guarantees',
    ),
    [
      '"implementations" must be a mapping of package (styles, react) to { behaviour, visibility }',
    ],
  ],
  [
    'implementations: empty',
    'fields',
    'widget',
    without(
      component({ implementations: {} }),
      'styles-class',
      'variants',
      'guarantees',
    ),
    ['"implementations" must name at least one package (styles, react)'],
  ],
  [
    'implementations: an unknown package',
    'fields',
    'widget',
    without(
      component({ implementations: { vue: {} } }),
      'styles-class',
      'variants',
      'guarantees',
    ),
    [
      '"implementations" names the unknown package "vue"; the packages are styles, react',
    ],
  ],
  [
    'implementations: an entry that is not a mapping',
    'fields',
    'widget',
    without(
      component({ implementations: { styles: 'internal' } }),
      'styles-class',
      'variants',
      'guarantees',
    ),
    [
      '"implementations.styles" must be a mapping with "behaviour" and "visibility"',
    ],
  ],
  [
    'implementations: an empty entry',
    'fields',
    'widget',
    without(
      component({ implementations: { styles: {} } }),
      'styles-class',
      'variants',
      'guarantees',
    ),
    [
      '"implementations.styles" is missing "behaviour"',
      '"implementations.styles" is missing "visibility"',
    ],
  ],
  [
    'implementations: bad values and an unknown key',
    'fields',
    'widget',
    without(
      component({
        implementations: {
          styles: { behaviour: 'dynamic', visibility: 'private', note: 'x' },
        },
      }),
      'styles-class',
      'variants',
      'guarantees',
    ),
    [
      '"implementations.styles".behaviour must be static or interactive; received "dynamic"',
      '"implementations.styles".visibility must be public or internal; received "private"',
      '"implementations.styles" has the unknown key "note"; it takes "behaviour" and "visibility"',
    ],
  ],
  [
    'implementations: interactive with no public React',
    'fields',
    'widget',
    without(
      component({
        implementations: {
          styles: { behaviour: 'interactive', visibility: 'public' },
        },
      }),
      'styles-class',
      'variants',
      'guarantees',
    ),
    [
      'an interactive component page must declare its React implementation "visibility: public"',
    ],
  ],
  [
    'a utility page with nothing it needs',
    'fields',
    'utilities-spacing',
    without(utility(), 'uswds', 'classes', 'guarantees'),
    [
      'missing front matter field "uswds"',
      'missing front matter field "classes"',
      'missing front matter field "guarantees"',
    ],
  ],
  [
    'a utility link elsewhere and classes that are not a list',
    'fields',
    'utilities-spacing',
    utility({ uswds: 'https://example.com/', classes: 'x', guarantees: 'x' }),
    [
      '"uswds" must be a https://designsystem.digital.gov/utilities/… URL for a utility page; received "https://example.com/"',
      '"classes" must be a list',
      '"guarantees" must be a list',
    ],
  ],
  [
    'a utility link to no page and an empty class list',
    'fields',
    'utilities-spacing',
    utility({
      uswds: 'https://designsystem.digital.gov/utilities/',
      classes: [],
    }),
    [
      '"uswds" must name one page under https://designsystem.digital.gov/utilities/ and end with "/"; received "https://designsystem.digital.gov/utilities/"',
      '"classes" must list at least one class pattern',
    ],
  ],
  [
    'a blank class pattern',
    'fields',
    'utilities-spacing',
    utility({ classes: [' '] }),
    ['each entry of "classes" must be a non-empty string'],
  ],
  [
    'component fields on a utility page, and its slug',
    'fields',
    'spacing',
    utility({
      slug: 'spacing',
      'styles-class': 'a',
      variants: [],
      implementations: S,
    }),
    [
      'a utility page has no "styles-class": it documents unprefixed USWDS names, not one component with modifiers',
      'a utility page has no "variants": it documents unprefixed USWDS names, not one component with modifiers',
      'a utility page has no "implementations": only a component page declares them',
      'a utility page\'s slug must start with "utilities-"',
    ],
  ],
  [
    'a token page under the utilities link',
    'fields',
    'spacing',
    utility({ kind: 'token', slug: 'spacing', classes: undefined }),
    [
      '"uswds" must be a https://designsystem.digital.gov/design-tokens/… URL for a token page; received "https://designsystem.digital.gov/utilities/spacing/"',
      'unknown front matter field "classes"',
      'a token page\'s slug must start with "tokens-"',
    ],
  ],
  [
    'a settings page with a consumer contract, a bad link and a bad slug',
    'fields',
    'color',
    settings({
      slug: 'color',
      uswds: 'https://example.com/',
      'styles-class': 'a',
      variants: [],
      classes: [],
      guarantees: [],
      implementations: S,
      other: 1,
    }),
    [
      '"uswds" must be a https://designsystem.digital.gov/documentation/settings/… URL for a settings page; received "https://example.com/"',
      'a settings page has no "styles-class": it is information only and states no consumer contract',
      'a settings page has no "variants": it is information only and states no consumer contract',
      'a settings page has no "classes": it is information only and states no consumer contract',
      'a settings page has no "guarantees": it is information only and states no consumer contract',
      'a settings page has no "implementations": only a component page declares them',
      'unknown front matter field "other"',
      'a settings page\'s slug must be "settings" or start with "settings-"',
    ],
  ],
  [
    'guarantees front matter that is text',
    'guarantees',
    'widget',
    'x',
    ['Invalid input: expected object, received string'],
  ],
  [
    'a guarantee without a claim and no sound one',
    'guarantees',
    'widget',
    { guarantees: [{ id: 'a' }] },
    [
      'each guarantee needs "id" and "claim"',
      'a page must state at least one guarantee',
    ],
  ],
  [
    'a guarantee with another key and a repeated id',
    'guarantees',
    'widget',
    {
      guarantees: [
        { id: 'a', claim: 'A.', status: 'unmet', evidence: [] },
        { id: 'a', claim: 'B.' },
      ],
    },
    [
      'guarantee "a": only "id" and "claim" belong on the page; tests cite the guarantee, not the other way round (found "status", "evidence")',
      'duplicate guarantee id "a"',
    ],
  ],
  [
    'variants front matter that is a list',
    'variants',
    'widget',
    [],
    ['Invalid input: expected object, received array'],
  ],
  [
    'an axis with no values list',
    'variants',
    'widget',
    axis({ values: 'x' }),
    ['variant axis "tone" has no "values" list'],
  ],
  [
    'an axis with no default',
    'variants',
    'widget',
    axis({ default: undefined }),
    ['each variant needs "axis", "default" and a "values" list'],
  ],
  [
    'a default modifier that is not a boolean, and a default that is not a value',
    'variants',
    'widget',
    axis({ 'default-modifier': 'yes', default: 'loud' }),
    [
      'variant "tone": default-modifier must be true or false',
      'variant "tone": default "loud" is not one of its values',
      'variant "tone=plain": the styles binding "none" must be the value\'s own modifier class pathable-widget--plain, or an element modifier pathable-widget__<element>--plain',
    ],
  ],
  [
    'a value that is not an object',
    'variants',
    'widget',
    axis({
      values: [{ value: 'plain', description: 'P.', styles: 'none' }, 'loud'],
    }),
    [
      'variant "tone=loud": each value must be an object with "value", "description" and "styles"',
    ],
  ],
  [
    'a value with no description and no styles binding',
    'variants',
    'widget',
    axis({ values: [{ value: 'plain' }] }),
    [
      'variant "tone=plain": no description',
      'variant "tone=plain": no styles binding',
    ],
  ],
  [
    'a default bound to a class, and a value bound to another class',
    'variants',
    'widget',
    axis({
      values: [
        { value: 'plain', description: 'P.', styles: 'pathable-widget--plain' },
        { value: 'loud', description: 'L.', styles: 'pathable-other' },
      ],
    }),
    [
      'variant "tone=plain": the default\'s styles binding must be none',
      'variant "tone=loud": the styles binding "pathable-other" must be the value\'s own modifier class pathable-widget--loud, or an element modifier pathable-widget__<element>--loud',
    ],
  ],
  [
    'a React-only binding that is no pathable class',
    'variants',
    'widget',
    {
      implementations: reactOnlyImpl,
      kind: 'component',
      ...axis({
        values: [
          { value: 'plain', description: 'P.', styles: 'none' },
          { value: 'big', description: 'B.', styles: '.big' },
        ],
      }),
    },
    [
      'variant "tone=big": the styles binding ".big" must be none or a pathable-* class name',
    ],
  ],
  [
    'render: variants front matter that is text',
    'variantsRender',
    'widget',
    'x',
    ['Invalid input: expected object, received string'],
  ],
  [
    'render: an axis with no values list',
    'variantsRender',
    'widget',
    axis({ values: 1 }),
    ['variant axis "tone" has no "values" list'],
  ],
  [
    'render: a value that is not an object, and one with nothing',
    'variantsRender',
    'widget',
    axis({ values: ['loud', {}] }),
    [
      'variant "tone=loud": each value must be an object with "value", "description" and "styles"',
      'variant "tone=[object Object]": no description',
      'variant "tone=[object Object]": no styles binding',
    ],
  ],
  [
    'react front matter that is a list',
    'react',
    'widget',
    [],
    ['Invalid input: expected object, received array'],
  ],
  [
    'a covered page with no react field',
    'reactRequired',
    'widget',
    { kind: 'component', implementations: both },
    [
      'the React package covers this page, so it needs a "react" front matter field with "export" and "props"',
    ],
  ],
  [
    'a react field that is not a mapping',
    'react',
    'widget',
    { react: 'x' },
    ['"react" must be an object with "export" and "props"'],
  ],
  [
    'no export and props that are not a list',
    'react',
    'widget',
    { react: {} },
    [
      'react.export must be the name of the export, an identifier',
      'react.props must be a list (it may be empty)',
    ],
  ],
  [
    'bad props',
    'react',
    'widget',
    react({ props: [1, {}, { name: 'a' }, { name: 'a', description: 'A.' }] }),
    [
      'every react prop needs a non-empty "name"',
      'every react prop needs a non-empty "name"',
      'react prop "a" has no description',
      'react prop "a" is declared twice',
    ],
  ],
  [
    'client-only that is not a list',
    'react',
    'widget',
    react({ 'client-only': 'x' }),
    ['react.client-only must be a list of fixture state names'],
  ],
  [
    'client-only states that are misnamed or repeated',
    'react',
    'widget',
    react({ 'client-only': ['Bad', 'ok', 'ok'] }),
    [
      'react.client-only[0] must be a fixture state name in kebab-case, such as no-actions',
      'react.client-only lists "ok" twice',
    ],
  ],
  [
    'additional-exports that is not a list',
    'react',
    'widget',
    react({ 'additional-exports': 'x' }),
    [
      'react.additional-exports must be a list of further public exports, each with "export", "classes" and "props"',
    ],
  ],
  [
    'further exports that are malformed or repeated',
    'react',
    'widget',
    react({
      'additional-exports': [
        1,
        {},
        { export: 'Widget', classes: ['pathable-a'], props: [] },
      ],
    }),
    [
      'react.additional-exports[0] must be an object with "export", "classes" and "props"',
      'react.additional-exports[1].export must be the name of the export, an identifier',
      'react.additional-exports[1].classes must be a non-empty list of the pathable-* classes the export renders',
      'react.additional-exports[1].props must be a list (it may be empty)',
      'the export "Widget" is declared twice on the page',
    ],
  ],
  [
    'React-only additional-exports that is not a list',
    'react',
    'widget',
    {
      kind: 'component',
      implementations: reactOnlyImpl,
      react: { export: 'W', props: [], 'additional-exports': 'x' },
    },
    [
      'react.additional-exports must be a list of further public exports, each with "export" and "props"',
    ],
  ],
  [
    'React-only further exports that are not mappings or name classes',
    'react',
    'widget',
    {
      kind: 'component',
      implementations: reactOnlyImpl,
      react: {
        export: 'W',
        props: [],
        'additional-exports': [1, { export: 'X', props: [], classes: [] }],
      },
    },
    [
      'react.additional-exports[0] must be an object with "export" and "props"',
      'react.additional-exports[1] declares "classes", but the styles implementation of this page is internal: a further export of a React-only page names no classes',
    ],
  ],
  [
    'a covered value with no react binding',
    'reactRequired',
    'widget',
    bound([{ value: 'a' }]),
    ['variant "size=a" needs a react binding with a string "prop" and "value"'],
  ],
  [
    'bindings to two props, one value twice and a declared prop',
    'react',
    'widget',
    bound(
      [
        { value: 'a', react: { prop: 'size', value: 'm' } },
        { value: 'b', react: { prop: 'width', value: 'm' } },
      ],
      [{ name: 'size', description: 'S.' }],
    ),
    [
      'variant "size=b" binds the React prop "width", but the axis\'s other values bind "size"',
      'variant "size=b" binds the React value "m", which "size=a" binds too',
      'variant "size=a" binds the React prop "size", which react.props also declares',
    ],
  ],
  [
    'accessibility front matter that is text',
    'accessibility',
    'widget',
    'x',
    ['Invalid input: expected object, received string'],
  ],
  [
    'a static page with no declaration',
    'accessibility',
    'widget',
    { kind: 'component', implementations: S },
    [
      'a static page must declare its accessibility claims in an "accessibility" field; a new static page enrolls when it is added',
    ],
  ],
  [
    'a declaration on a page of another kind',
    'accessibility',
    'widget',
    { kind: 'token', accessibility: {} },
    [
      'accessibility: only a component page may declare accessibility claims; this page is "token"',
    ],
  ],
  [
    'a declaration that is not a mapping',
    'accessibility',
    'widget',
    declared('x'),
    ['accessibility: must be a mapping with "families"'],
  ],
  [
    'a declaration with no families and an unknown key',
    'accessibility',
    'widget',
    declared({ other: 1 }),
    ['accessibility: missing "families"', 'accessibility: unknown key "other"'],
  ],
  [
    'families that are not a mapping',
    'accessibility',
    'widget',
    declared({ families: [] }),
    ['accessibility: "families" must be a mapping of family ids'],
  ],
  [
    'a missing family, one that is not a mapping and an unknown one',
    'accessibility',
    'widget',
    withFamilies({ reflow: undefined, keyboard: 'x', sound: {} }),
    [
      'accessibility family "keyboard": must be a mapping with "cases" or "not-applicable"',
      'accessibility: family "reflow" is neither claimed nor marked not applicable',
      'accessibility: unknown family "sound"; the families are text-contrast, non-text-contrast, colour-alone, focus-visible, keyboard, name-role-state, target-size, reflow, text-resize, text-spacing, forced-colours, reduced-motion',
    ],
  ],
  [
    'a family both claimed and not applicable, with a stray key and no reason',
    'accessibility',
    'widget',
    withFamilies({
      keyboard: { cases: ['flat'], 'not-applicable': ' ', other: 1 },
    }),
    [
      'accessibility family "keyboard": has both "cases" and "not-applicable"',
      'accessibility family "keyboard": "not-applicable" needs a non-empty reason',
      'accessibility family "keyboard": unknown key "other"',
    ],
  ],
  [
    'reflow marked not applicable',
    'accessibility',
    'widget',
    withFamilies({ reflow: { 'not-applicable': 'No.' } }),
    [
      'accessibility family "reflow": reflow cannot be marked not applicable: every fixture renders in a page that must not scroll sideways at 320 px, and two-dimensional content scrolls inside its own container, so no reason is accepted',
    ],
  ],
  [
    'an unknown key and no cases on a claimed family',
    'accessibility',
    'widget',
    withFamilies({ keyboard: { other: 1 } }),
    [
      'accessibility family "keyboard": unknown key "other"',
      'accessibility family "keyboard": "cases" must be a non-empty list',
    ],
  ],
  [
    'a case that is not a name',
    'accessibility',
    'widget',
    withFamilies({ keyboard: { cases: [1] } }),
    [
      'accessibility family "keyboard": case "1" is neither a fixture of widget nor a declared state',
    ],
  ],
  [
    'a focus order that is not a mapping',
    'accessibility',
    'widget',
    withFamilies({ keyboard: { cases: ['flat'], 'focus-order': [] } }),
    [
      'accessibility family "keyboard": "focus-order" must map cases to selector lists',
    ],
  ],
  [
    'a focus order with a stray case and no selectors',
    'accessibility',
    'widget',
    withFamilies({
      keyboard: { cases: ['flat'], 'focus-order': { other: [] } },
    }),
    [
      'accessibility family "keyboard": "focus-order" names "other", which is not in the family\'s cases',
      'accessibility family "keyboard": "focus-order" for "other" must be a non-empty list of selectors',
    ],
  ],
  [
    'regions that are not a list and groups that are not a list',
    'accessibility',
    'widget',
    withFamilies({
      'forced-colours': { cases: ['flat'], regions: 'x', distinct: [] },
    }),
    [
      'accessibility family "forced-colours": "regions" must be a non-empty list of region ids',
      'accessibility family "forced-colours": "distinct" must be a non-empty list of groups',
    ],
  ],
  [
    'repeated and undeclared regions and a group of one',
    'accessibility',
    'widget',
    withFamilies({
      'forced-colours': {
        cases: ['flat'],
        regions: ['gone', 'gone'],
        distinct: [['x'], ['gone', 'lost']],
      },
    }),
    [
      'accessibility family "forced-colours": "regions" repeats "gone"',
      'accessibility family "forced-colours": each "distinct" group must list at least two different region ids',
      'accessibility family "forced-colours": "regions" names "gone", which is not a declared region',
      'accessibility family "forced-colours": "regions" names "gone", which is not a declared region',
      'accessibility family "forced-colours": "distinct" names "gone", which is not a declared region',
      'accessibility family "forced-colours": "distinct" names "lost", which is not a declared region',
    ],
  ],
  [
    'a claimed colour-alone family with no cues',
    'accessibility',
    'widget',
    withFamilies({ 'colour-alone': { cases: ['flat'] } }),
    [
      'accessibility family "colour-alone": a claimed colour-alone family needs "cues"',
    ],
  ],
  [
    'a missing cue and a stray one',
    'accessibility',
    'widget',
    withFamilies({ 'colour-alone': { cases: ['flat'], cues: { other: 'x' } } }),
    [
      'accessibility family "colour-alone": "cues" needs a non-empty cue for case "flat"',
      'accessibility family "colour-alone": "cues" names "other", which is not a case',
    ],
  ],
  [
    'states and regions that are not lists',
    'accessibility',
    'widget',
    withFamilies({}, { states: 'x', regions: 'x' }),
    [
      'accessibility: "states" must be a list',
      'accessibility: "regions" must be a list',
    ],
  ],
  [
    'entries of states and regions that are not mappings',
    'accessibility',
    'widget',
    withFamilies({}, { states: [1], regions: [1] }),
    [
      'accessibility: each entry of "states" must be a mapping',
      'accessibility: each entry of "regions" must be a mapping',
    ],
  ],
  [
    'a state with a bad id and a region key',
    'accessibility',
    'widget',
    withFamilies({}, { states: [{ id: 'Bad', inset: 1 }] }),
    [
      'accessibility: state "Bad": the id must be kebab-case',
      'accessibility: state "Bad": unknown key "inset"',
    ],
  ],
  [
    'a region with bad values and widths that are not a list',
    'accessibility',
    'widget',
    withFamilies(
      {},
      {
        regions: [
          { id: 'r', pseudo: 'x', inset: 'x', hide: 'x', widths: [], other: 1 },
        ],
      },
    ),
    [
      'accessibility: region "r": unknown key "other"',
      'accessibility: region "r": "pseudo" must be "before" or "after"',
      'accessibility: region "r": "inset" must be a finite number of px',
      'accessibility: region "r": "hide" must be "element", "image" or "outline"',
      'accessibility: region "r": "widths" must be a non-empty list of viewport widths',
    ],
  ],
  [
    'region widths that are unknown or repeated',
    'accessibility',
    'widget',
    withFamilies({}, { regions: [{ id: 'r', widths: [1280, 1280, 5] }] }),
    [
      'accessibility: region "r": "widths" repeats 1280',
      'accessibility: region "r": "widths" names 5, which is not one of 1280 and 375',
    ],
  ],
  [
    'a duplicate state and region id',
    'accessibility',
    'widget',
    withFamilies(
      {},
      { states: [{ id: 'a' }, { id: 'a' }], regions: [{ id: 'a' }] },
    ),
    [
      'accessibility: state "a": duplicate id',
      'accessibility: region "a": duplicate id',
    ],
  ],
  [
    'a blank field-boundary',
    'accessibility',
    'widget',
    withFamilies({}, { 'field-boundary': ' ' }),
    ['accessibility: "field-boundary" must be a non-empty selector'],
  ],
  [
    'a field-boundary no family measures',
    'accessibility',
    'widget',
    declared({
      families: families({
        'non-text-contrast': { 'not-applicable': 'N.' },
        'forced-colours': { 'not-applicable': 'N.' },
      }),
      'field-boundary': '.a',
    }),
    [
      'accessibility: "field-boundary" is never measured: claim non-text-contrast or forced-colours',
    ],
  ],
  [
    'a field-boundary the DOM rejects',
    'accessibilitySelector',
    'widget',
    withFamilies({}, { 'field-boundary': '::' }),
    ['accessibility: "field-boundary": "::" is not a valid selector'],
  ],
  [
    'presence: front matter that is text',
    'presence',
    'widget',
    'x',
    ['Invalid input: expected object, received string'],
  ],
  [
    'presence: a static page with no declaration',
    'presence',
    'widget',
    { kind: 'component', implementations: S },
    [
      'a static page must declare its accessibility claims in an "accessibility" field; a new static page enrolls when it is added',
    ],
  ],
  [
    'render: front matter that is text',
    'render',
    'widget',
    'x',
    ['Invalid input: expected object, received string'],
  ],
  [
    'render: a declaration that is not a mapping',
    'render',
    'widget',
    { accessibility: 'x' },
    ['accessibility: must be a mapping with "families"'],
  ],
  [
    'render: no families',
    'render',
    'widget',
    { accessibility: {} },
    ['accessibility: missing "families"'],
  ],
  [
    'render: families that are not a mapping',
    'render',
    'widget',
    { accessibility: { families: [] } },
    ['accessibility: "families" must be a mapping of family ids'],
  ],
  [
    'render: the first problem of each family',
    'render',
    'widget',
    {
      accessibility: {
        families: {
          reflow: { 'not-applicable': 1 },
          keyboard: { 'not-applicable': 1, cases: 'x' },
          'text-contrast': { cases: 'x' },
          'target-size': { cases: ['a', 2] },
          'colour-alone': { cases: ['a'], cues: { a: 1 } },
        },
      },
    },
    [
      'accessibility family "text-contrast": "cases" must be a non-empty list',
      'accessibility family "colour-alone": "cues" needs a non-empty cue for case "a"',
      'accessibility family "keyboard": "not-applicable" needs a non-empty reason',
      'accessibility family "target-size": case "2" is neither a fixture of widget nor a declared state',
      'accessibility family "reflow": reflow cannot be marked not applicable: every fixture renders in a page that must not scroll sideways at 320 px, and two-dimensional content scrolls inside its own container, so no reason is accepted',
    ],
  ],
  [
    'render: a stray cue that is not text',
    'render',
    'widget',
    {
      accessibility: {
        families: { 'colour-alone': { cases: ['a'], cues: { b: 1 } } },
      },
    },
    [
      'accessibility family "colour-alone": "cues" names "b", which is not a case',
    ],
  ],
]

it.each(CASES)('%s', (_title, check, slug, data, messages) => {
  assert.deepStrictEqual(
    CHECKS[check]({ slug, data }),
    messages.map((message) => ({ file: `${slug}.md`, message })),
  )
})
