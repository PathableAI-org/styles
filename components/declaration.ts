/**
 * The page declaration schema: what a component page's front matter may
 * declare, as rules that can be decided from one page record alone (its file
 * name and its front matter). The rules are Effect Schemas; every cross-field
 * rule is a check with its own message.
 *
 * Each check is synchronous and returns problems shaped `{ file, message }`.
 * A message starts with the field path and says what is wrong; the
 * caller adds whatever prefix its own output carries. A page is
 * `{ file?, slug, data }`: `file` defaults to `<slug>.md`.
 *
 * Every part is one Schema over the whole front matter, built from checks on a
 * schema that accepts anything (see `schema-rules.ts`), so a rule that reads
 * more than one field runs even when an earlier field failed and one page
 * reports every problem it has.
 */

import { Schema } from 'effect'

import {
  implementationOf,
  isInteractiveAnywhere,
  isMapping,
  isReactOnly,
  isStaticPublic,
} from './implementations.ts'
import {
  eachMessages,
  expect,
  field,
  mappingRules,
  messagesOf,
  optional,
  rule,
  rules,
  safeParser,
} from './schema-rules.ts'

/** A page record: its front matter as `data`, `file` defaulting to `<slug>.md`. */
export interface PageRecord {
  readonly file?: string | undefined
  readonly slug: string
  readonly data: unknown
}

/** One problem of a page. */
export interface Problem {
  file: string
  message: string
}

/** A family of accessibility claims and the criteria it traces to. */
export interface Family {
  readonly id: string
  readonly name: string
  readonly criteria: string
}

/** A variant axis that has the fields the variant rules read. */
export type Variant = Record<string, unknown> & {
  axis: unknown
  default: unknown
  values: ReadonlyArray<unknown>
}

/** The closed family list: id, name and the criteria each traces to. */
export const FAMILIES: ReadonlyArray<Family> = Object.freeze(
  [
    {
      id: 'text-contrast',
      name: 'Text contrast',
      criteria: 'WCAG 2.2 1.4.3',
    },
    {
      id: 'non-text-contrast',
      name: 'Non-text contrast',
      criteria: 'WCAG 2.2 1.4.11',
    },
    {
      id: 'colour-alone',
      name: 'State not shown by colour alone',
      criteria: 'WCAG 2.2 1.4.1',
    },
    {
      id: 'focus-visible',
      name: 'Focus visible',
      criteria: 'WCAG 2.2 2.4.7, 2.4.11, 1.4.11',
    },
    {
      id: 'keyboard',
      name: 'Keyboard reach and focus order',
      criteria: 'WCAG 2.2 2.1.1, 2.4.3',
    },
    {
      id: 'name-role-state',
      name: 'Name, role, state and relationships',
      criteria: 'WCAG 2.2 4.1.2, 1.3.1',
    },
    {
      id: 'target-size',
      name: 'Target size (24 px)',
      criteria: 'WCAG 2.2 2.5.8',
    },
    {
      id: 'reflow',
      name: 'Reflow',
      criteria: 'WCAG 2.2 1.4.10',
    },
    {
      id: 'text-resize',
      name: 'Text resize',
      criteria:
        'WCAG 2.2 1.4.4 and the PathAble criterion of no sideways page scroll at 375 px',
    },
    {
      id: 'text-spacing',
      name: 'Text spacing',
      criteria: 'WCAG 2.2 1.4.12',
    },
    {
      id: 'forced-colours',
      name: 'Forced colours',
      criteria: 'PathAble criterion',
    },
    {
      id: 'reduced-motion',
      name: 'Reduced motion',
      criteria: 'PathAble criterion',
    },
  ].map((family) => Object.freeze(family)),
)

/** The ids of the families, in the order of FAMILIES. */
export const FAMILY_IDS: ReadonlyArray<string> = Object.freeze(
  FAMILIES.map((family) => family.id),
)

/** The viewport widths (px) the region families run at; `widths` lists these. */
export const REGION_WIDTHS: ReadonlyArray<number> = Object.freeze([1280, 375])

// ---------------------------------------------------------------------------
// Leaf schemas and the rule helpers

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u
/** A fixture state name, as the fixture reader accepts it in a file name. */
const STATE_NAME = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u

const Text = Schema.String.check(Schema.isPattern(/\S/u))
const TextList = Schema.Array(Text).check(Schema.isMinLength(1))
const KebabId = Schema.String.check(Schema.isPattern(KEBAB))
const Identifier = Schema.String.check(Schema.isPattern(/^[A-Za-z_$][\w$]*$/u))
const PathableClass = Schema.String.check(
  Schema.isPattern(/^pathable-[a-z0-9_-]+$/u),
)
const PathableClasses = Schema.Array(PathableClass).check(Schema.isMinLength(1))
const Numbers = Schema.Array(Schema.Number).check(Schema.isMinLength(1))
const DistinctGroup = Schema.Array(Text).check(
  Schema.isMinLength(2),
  Schema.makeFilter((group) => new Set(group).size === group.length),
)

const isKebabId = Schema.is(KebabId)
const isTextList = Schema.is(TextList)
const isIdentifier = Schema.is(Identifier)
const isPathableClass = Schema.is(PathableClass)
const isPathableClasses = Schema.is(PathableClasses)
const isNumbers = Schema.is(Numbers)
const isDistinctGroup = Schema.is(DistinctGroup)

/** An id in kebab-case: the id of a state or a region. */
export const areaId = safeParser(KebabId)

/** A family's `regions`: a non-empty list of region ids. */
export const regionList = safeParser(TextList)

/** A `distinct` group: at least two different region ids. */
export const distinctGroup = safeParser(DistinctGroup)

/** Whether `value` is a string that is not blank. */
export const isText = Schema.is(Text)

const list = (value: unknown): ReadonlyArray<unknown> =>
  Array.isArray(value) ? value : []

const read = (value: unknown, key: string): unknown =>
  isMapping(value) || Array.isArray(value) ? Reflect.get(value, key) : undefined

/** The keys of a mapping that the closed-key rules judge: all but `__proto__`. */
const keysOf = (value: Record<string, unknown>): Array<string> => {
  const keys: Array<string> = []
  for (const key in value) {
    if (key !== '__proto__') keys.push(key)
  }
  return keys
}

/**
 * The `widths` of a region, as one rule: a non-empty list of viewport widths,
 * each one of REGION_WIDTHS, none repeated. `label` starts each message.
 */
const regionWidthsAt = (label: string) =>
  rules(
    rule((value) => {
      if (!isNumbers(value)) {
        return [
          `${label}: "widths" must be a non-empty list of viewport widths`,
        ]
      }
      const messages: Array<string> = []
      const seen = new Set<number>()
      for (const width of value) {
        if (!REGION_WIDTHS.includes(width)) {
          messages.push(
            `${label}: "widths" names ${width}, which is not one of ${REGION_WIDTHS.join(' and ')}`,
          )
        } else if (seen.has(width)) {
          messages.push(`${label}: "widths" repeats ${width}`)
        }
        seen.add(width)
      }
      return messages
    }),
  )

/** The `widths` of a region: unrepeated run widths, at least one. */
export const regionWidths = safeParser(regionWidthsAt('region'))

/**
 * The check of a list field's items, then of the list as a whole. A value that
 * is not a list is the fields part's problem to report.
 */
const listOf = (
  key: string,
  item: Schema.ConstraintDecoder<unknown>,
  whole: (entries: ReadonlyArray<unknown>) => Array<string> = () => [],
) =>
  rule<Record<string, unknown>>((data) => {
    const entries = data[key]
    return Array.isArray(entries)
      ? [...eachMessages(entries, () => item), ...whole(entries)]
      : []
  })

/** A rule that runs on a mapping only. */
const onMapping = (
  report: (value: Record<string, unknown>) => ReadonlyArray<string>,
) => rule((value) => (isMapping(value) ? report(value) : []))

/** The rule that a mapping holds no key outside `allowed`: one problem per key. */
const closed = (
  allowed: ReadonlyArray<string>,
  message: (key: string, value: Record<string, unknown>) => string,
  when: (value: Record<string, unknown>) => boolean = () => true,
) =>
  rule<Record<string, unknown>>((value) =>
    when(value)
      ? keysOf(value)
          .filter((key) => !allowed.includes(key))
          .map((key) => message(key, value))
      : [],
  )

/** The one problem of a part whose front matter is not a mapping. */
const notMapping = (value: unknown): string => {
  const received = Array.isArray(value)
    ? 'array'
    : value === null
      ? 'null'
      : typeof value === 'number' && !Number.isFinite(value)
        ? String(value)
        : typeof value
  return `Invalid input: expected object, received ${received}`
}

/** Problems of `schema` over the page's front matter, as `{ file, message }`. */
function problemsOf(
  schema: Schema.ConstraintDecoder<unknown>,
  page: PageRecord,
): Array<Problem> {
  const file = page.file ?? `${page.slug}.md`
  return messagesOf(schema, page.data ?? {}).map((message) => ({
    file,
    message,
  }))
}

// ---------------------------------------------------------------------------
// Fields by kind, USWDS fields and guarantees

const KINDS = ['component', 'utility', 'token', 'settings'] as const
/** The kinds that were page-wide behaviours before `implementations` declared them per package. */
const RETIRED_KINDS: ReadonlyArray<unknown> = ['static', 'interactive']

const PACKAGES = ['styles', 'react'] as const
const VISIBILITIES = ['public', 'internal'] as const
const BEHAVIOURS = ['static', 'interactive'] as const

/** The packages a page's `implementations` may name. */
export const IMPLEMENTATION_PACKAGES: ReadonlyArray<string> =
  Object.freeze(PACKAGES)
/** The visibility values of an implementation. */
export const IMPLEMENTATION_VISIBILITIES: ReadonlyArray<string> =
  Object.freeze(VISIBILITIES)
/** The behaviour values of an implementation. */
export const IMPLEMENTATION_BEHAVIOURS: ReadonlyArray<string> =
  Object.freeze(BEHAVIOURS)

const isKind = Schema.is(Schema.Literals(KINDS))
const isPackage = Schema.is(Schema.Literals(PACKAGES))
const ENTRY_FIELDS = [
  ['behaviour', BEHAVIOURS, Schema.is(Schema.Literals(BEHAVIOURS))],
  ['visibility', VISIBILITIES, Schema.is(Schema.Literals(VISIBILITIES))],
] as const

const USWDS_KINDS = {
  utility: {
    prefix: 'https://designsystem.digital.gov/utilities/',
    slug: 'utilities-',
  },
  token: {
    prefix: 'https://designsystem.digital.gov/design-tokens/',
    slug: 'tokens-',
  },
}

/** Whether `kind` is a utility or token page: one that documents unprefixed USWDS names. */
export const isUswdsKind = (kind: unknown): boolean =>
  String(kind) in USWDS_KINDS

const SETTINGS_URL = 'https://designsystem.digital.gov/documentation/settings/'

const missing = (name: string) => `missing front matter field "${name}"`
const defined = (name: string) =>
  expect(
    (value) => value !== undefined,
    () => missing(name),
  )
const listField = (name: string) =>
  expect(Array.isArray, (value) =>
    value === undefined ? missing(name) : `"${name}" must be a list`,
  )

/** The `uswds` field of a utility or token page: one page under its prefix. */
function uswdsField(kind: keyof typeof USWDS_KINDS) {
  const { prefix } = USWDS_KINDS[kind]
  return rules(
    rule((value) => {
      if (typeof value !== 'string' || !value.startsWith(prefix)) {
        return [
          value === undefined
            ? missing('uswds')
            : `"uswds" must be a ${prefix}… URL for a ${kind} page; received "${value}"`,
        ]
      }
      return value.endsWith('/') && value !== prefix
        ? []
        : [
            `"uswds" must name one page under ${prefix} and end with "/"; received "${value}"`,
          ]
    }),
  )
}

const classPattern = expect(
  isText,
  () => 'each entry of "classes" must be a non-empty string',
)

const classPatterns = rules(
  rule((value) => {
    if (!Array.isArray(value)) {
      return [
        value === undefined ? missing('classes') : '"classes" must be a list',
      ]
    }
    const messages = eachMessages(value, () => classPattern)
    if (value.length === 0) {
      messages.push('"classes" must list at least one class pattern')
    }
    return messages
  }),
)

/** The problems of one package's entry under `implementations`. */
function entryProblems(name: string, entry: unknown): Array<string> {
  const at = `"implementations.${name}"`
  if (!isPackage(name)) {
    return [
      `"implementations" names the unknown package "${name}"; the packages are ${IMPLEMENTATION_PACKAGES.join(', ')}`,
    ]
  }
  if (!isMapping(entry)) {
    return [`${at} must be a mapping with "behaviour" and "visibility"`]
  }
  const messages: Array<string> = []
  for (const [key, allowed, isAllowed] of ENTRY_FIELDS) {
    const value = entry[key]
    if (value === undefined) {
      messages.push(`${at} is missing "${key}"`)
    } else if (!isAllowed(value)) {
      messages.push(
        `${at}.${key} must be ${allowed.join(' or ')}; received "${String(value)}"`,
      )
    }
  }
  for (const key of Object.keys(entry)) {
    if (!['behaviour', 'visibility'].includes(key)) {
      messages.push(
        `${at} has the unknown key "${key}"; it takes "behaviour" and "visibility"`,
      )
    }
  }
  return messages
}

/**
 * The `implementations` field of a component page: a non-empty mapping of
 * package (`styles`, `react`) to `{ behaviour, visibility }`. A component
 * interactive in any package also needs a public React implementation.
 */
const implementationsField = rules(
  rule((value) => {
    if (value === undefined) return [missing('implementations')]
    if (!isMapping(value)) {
      return [
        '"implementations" must be a mapping of package (styles, react) to { behaviour, visibility }',
      ]
    }
    const entries = Object.entries(value)
    if (entries.length === 0) {
      return [
        '"implementations" must name at least one package (styles, react)',
      ]
    }
    const messages = entries.flatMap(([name, entry]) =>
      entryProblems(name, entry),
    )
    // A missing or unknown React "visibility" is already reported above.
    const react = value['react']
    if (
      isInteractiveAnywhere({
        data: { kind: 'component', implementations: value },
      }) &&
      (react === undefined || read(react, 'visibility') === 'internal')
    ) {
      messages.push(
        'an interactive component page must declare its React implementation "visibility: public"',
      )
    }
    return messages
  }),
)

type FieldShape = Record<string, Schema.ConstraintDecoder<unknown>>

/** The fields every kind but a settings page requires, by kind. */
const requiredFields = (kind: unknown, data: unknown): FieldShape => {
  switch (kind) {
    case 'component':
      return {
        implementations: implementationsField,
        ...(isStaticPublic({ data }, 'styles')
          ? {
              'styles-class': defined('styles-class'),
              variants: listField('variants'),
              guarantees: listField('guarantees'),
            }
          : {}),
      }
    case 'utility':
      return {
        uswds: uswdsField('utility'),
        classes: classPatterns,
        guarantees: listField('guarantees'),
      }
    case 'token':
      return {
        uswds: uswdsField('token'),
        guarantees: listField('guarantees'),
      }
    case 'settings':
      return {}
    default:
      return {
        'styles-class': defined('styles-class'),
        variants: listField('variants'),
        guarantees: listField('guarantees'),
      }
  }
}

const settingsUswds = optional(
  expect(
    (value) => typeof value === 'string' && value.startsWith(SETTINGS_URL),
    (value) =>
      `"uswds" must be a ${SETTINGS_URL}… URL for a settings page; received "${value}"`,
  ),
)

/** The optional fields of a kind (`accessibility` is the accessibility part's). */
const optionalFields = (kind: unknown, data: unknown): FieldShape => {
  if (kind === 'settings') return { uswds: settingsUswds }
  if (kind === 'component') {
    return {
      ...(implementationOf({ data }, 'react') === undefined
        ? {}
        : { react: Schema.Unknown }),
      // A React-only page may declare variants: its React props select them.
      ...(isReactOnly({ data })
        ? { variants: optional(listField('variants')) }
        : {}),
    }
  }
  // An unknown kind is reported on its own: its other fields stay unjudged.
  return isUswdsKind(kind)
    ? {}
    : { react: Schema.Unknown, implementations: Schema.Unknown }
}

const unknownFieldMessage =
  (kind: unknown, data: unknown) =>
  (name: string): string => {
    if (name === 'implementations') {
      return `a ${kind ?? 'this'} page has no "implementations": only a component page declares them`
    }
    if (
      kind === 'component' &&
      ['styles-class', 'variants', 'guarantees'].includes(name)
    ) {
      const feature = isInteractiveAnywhere({ data })
        ? "; this page's behaviour is specified in its .feature file, not declared here"
        : ''
      return `"${name}" belongs only to a page whose styles implementation is static and public${feature}`
    }
    if (kind === 'component' && name === 'react') {
      return 'a component page with no React implementation has no "react": declare implementations.react or remove the field'
    }
    if (isUswdsKind(kind) && ['styles-class', 'variants'].includes(name)) {
      return `a ${kind} page has no "${name}": it documents unprefixed USWDS names, not one component with modifiers`
    }
    return kind === 'settings' &&
      ['styles-class', 'variants', 'classes', 'guarantees'].includes(name)
      ? `a settings page has no "${name}": it is information only and states no consumer contract`
      : `unknown front matter field "${name}"`
  }

const isUswdsName = (name: string): name is keyof typeof USWDS_KINDS =>
  Object.hasOwn(USWDS_KINDS, name)

/** The rules on a page's slug that its kind adds. */
const slugProblems = (kind: unknown, slug: string): Array<string> => {
  const messages: Array<string> = []
  if (isUswdsKind(kind)) {
    const name = String(kind)
    // An inherited name such as `toString` passes `isUswdsKind` with no prefix.
    const slugPrefix = isUswdsName(name) ? USWDS_KINDS[name].slug : undefined
    if (!slug.startsWith(String(slugPrefix))) {
      messages.push(`a ${kind} page's slug must start with "${slugPrefix}"`)
    }
  }
  if (
    kind === 'settings' &&
    !(slug === 'settings' || slug.startsWith('settings-'))
  ) {
    messages.push(
      'a settings page\'s slug must be "settings" or start with "settings-"',
    )
  }
  return messages
}

/** The fields, USWDS fields and slug rules of a page of `kind` (not a part of its own). */
function fieldsSchema(kind: unknown, slug: string, data: unknown) {
  const shape: FieldShape = {
    name: defined('name'),
    slug: expect(
      (value) => value === slug,
      (value) =>
        value === undefined
          ? missing('slug')
          : `slug "${value}" does not match the file name "${slug}.md"`,
    ),
    kind: expect(isKind, (value) =>
      value === undefined
        ? missing('kind')
        : RETIRED_KINDS.includes(value)
          ? `kind "${value}" is no longer a kind: use kind: component and declare each package's behaviour and visibility in "implementations"`
          : `kind must be one of ${KINDS.join(', ')}; received "${value}"`,
    ),
    summary: defined('summary'),
    ...requiredFields(kind, data),
    ...optionalFields(kind, data),
    accessibility: Schema.Unknown,
  }
  return mappingRules(
    notMapping,
    rule((value) =>
      Object.entries(shape).flatMap(([name, schema]) =>
        messagesOf(schema, value[name]),
      ),
    ),
    closed(Object.keys(shape), unknownFieldMessage(kind, data)),
    rule(() => slugProblems(kind, slug)),
  )
}

const isGuarantee = (value: unknown): value is Record<string, unknown> =>
  isMapping(value) && Boolean(value['id']) && Boolean(value['claim'])

const guaranteeItem = rules(
  rule((guarantee) => {
    if (!isGuarantee(guarantee))
      return ['each guarantee needs "id" and "claim"']
    const extra = keysOf(guarantee).filter(
      (key) => !['id', 'claim'].includes(key),
    )
    return extra.length === 0
      ? []
      : [
          `guarantee "${guarantee['id']}": only "id" and "claim" belong on the page; tests cite the guarantee, not the other way round (found "${extra.join('", "')}")`,
        ]
  }),
)

const guaranteesSchema = mappingRules(
  notMapping,
  listOf('guarantees', guaranteeItem, (guarantees) => {
    const messages: Array<string> = []
    const ids = new Set<unknown>()
    for (const guarantee of guarantees.filter(isGuarantee)) {
      const id = guarantee['id']
      if (ids.has(id)) messages.push(`duplicate guarantee id "${id}"`)
      ids.add(id)
    }
    if (!guarantees.some(isGuarantee)) {
      messages.push('a page must state at least one guarantee')
    }
    return messages
  }),
)

// ---------------------------------------------------------------------------
// Variants

/** Whether `value` has an axis, a default and a list of values. */
export const isVariant = (value: unknown): value is Variant =>
  isMapping(value) &&
  Boolean(value['axis']) &&
  value['default'] !== undefined &&
  Array.isArray(value['values'])

/** The label of a value in a message: `variant "<axis>=<value>"`. */
const labelOf = (variant: unknown, entry: unknown) =>
  `variant "${read(variant, 'axis')}=${read(entry, 'value') ?? entry}"`

/** Whether `entry` is a mapping with a `value`. */
export const isValue = (entry: unknown): entry is Record<string, unknown> =>
  isMapping(entry) && Boolean(entry['value'])

const isObject = (entry: unknown) => entry !== null && typeof entry === 'object'

/** The rule that an axis has a `values` list; one problem for that axis. */
const valuesListRule = rule((axis) =>
  Array.isArray(read(axis, 'values'))
    ? []
    : [`variant axis "${read(axis, 'axis')}" has no "values" list`],
)

/**
 * The rules of one value of `axis`, defined once for both depths: it is an
 * object (`isEntry` decides what counts), with a description and a styles
 * binding.
 */
const valueSchema = (axis: unknown, isEntry: (entry: unknown) => boolean) =>
  rules(
    rule((entry) => {
      const label = () => labelOf(axis, entry)
      if (!isEntry(entry)) {
        return [
          `${label()}: each value must be an object with "value", "description" and "styles"`,
        ]
      }
      const messages: Array<string> = []
      if (!isText(read(entry, 'description'))) {
        messages.push(`${label()}: no description`)
      }
      if (!isText(read(entry, 'styles'))) {
        messages.push(`${label()}: no styles binding`)
      }
      return messages
    }),
  )

/** Runs the value rules over each value of an axis that has a values list. */
const valueRules = (
  isEntry: (entry: unknown) => boolean,
  when: (axis: unknown) => boolean,
) =>
  rule((axis) => {
    const values = read(axis, 'values')
    if (!when(axis) || !Array.isArray(values)) return []
    const schema = valueSchema(axis, isEntry)
    return values.flatMap((entry: unknown) => messagesOf(schema, entry))
  })

/** Reports `message` for each value of a variant that `broken` selects. */
const eachValue = (
  broken: (entry: Record<string, unknown>, variant: Variant) => boolean,
  message: (variant: Variant, entry: Record<string, unknown>) => string,
) =>
  rule((variant) => {
    if (!isVariant(variant)) return []
    const messages: Array<string> = []
    for (const entry of variant.values) {
      if (isValue(entry) && broken(entry, variant)) {
        messages.push(message(variant, entry))
      }
    }
    return messages
  })

/** Whether `styles` is `<cls>__<element>--<value>` with a BEM element name. */
const isElementModifier = (styles: string, cls: unknown, value: unknown) => {
  const prefix = `${cls}__`
  const suffix = `--${value}`
  if (!styles.startsWith(prefix) || !styles.endsWith(suffix)) return false
  return isKebabId(styles.slice(prefix.length, styles.length - suffix.length))
}

/**
 * Whether `styles` is a non-default value's binding: its own modifier class
 * `<cls>--<value>`, or an element modifier `<cls>__<element>--<value>`.
 */
export const isStylesBinding = (
  styles: string,
  cls: unknown,
  value: unknown,
): boolean =>
  styles === `${cls}--${value}` || isElementModifier(styles, cls, value)

/** The rules of one variant axis, followed by those in `more`. */
const variantItemWith = (...more: Array<ReturnType<typeof rule<unknown>>>) =>
  rules(
    valuesListRule,
    rule((axis) =>
      !Array.isArray(read(axis, 'values')) || isVariant(axis)
        ? []
        : ['each variant needs "axis", "default" and a "values" list'],
    ),
    rule((variant) => {
      if (!isVariant(variant)) return []
      const modifier = variant['default-modifier']
      return modifier === undefined || typeof modifier === 'boolean'
        ? []
        : [`variant "${variant.axis}": default-modifier must be true or false`]
    }),
    rule((variant) =>
      !isVariant(variant) ||
      variant.values
        .map((entry) => read(entry, 'value'))
        .includes(variant.default)
        ? []
        : [
            `variant "${variant.axis}": default "${variant.default}" is not one of its values`,
          ],
    ),
    valueRules(isValue, isVariant),
    eachValue(
      (entry, variant) =>
        isText(entry['styles']) &&
        entry['value'] === variant.default &&
        entry['styles'] !== 'none',
      (variant, entry) =>
        `${labelOf(variant, entry)}: the default's styles binding must be none`,
    ),
    ...more,
  )

const variantItem = variantItemWith()

/** The shape of the variants and the form of the styles bindings. */
const variantsSchema = mappingRules(
  notMapping,
  listOf('variants', variantItem),
  rule((data) => {
    const cls = data['styles-class']
    const messages: Array<string> = []
    for (const variant of list(data['variants']).filter(isVariant)) {
      for (const entry of variant.values) {
        if (!isValue(entry)) continue
        const styles = entry['styles']
        if (
          isText(styles) &&
          entry['value'] !== variant.default &&
          !isStylesBinding(styles, cls, entry['value'])
        ) {
          messages.push(
            `${labelOf(variant, entry)}: the styles binding "${styles}" must be the value's own modifier class ${cls}--${entry['value']}, or an element modifier ${cls}__<element>--${entry['value']}`,
          )
        }
      }
    }
    return messages
  }),
)

/**
 * The variants of a React-only page: the same shape, but no `styles-class` to
 * derive a binding's form from, so a binding is its internal class or `none`.
 */
const reactOnlyVariantsSchema = mappingRules(
  notMapping,
  listOf(
    'variants',
    variantItemWith(
      eachValue(
        (entry) => {
          const styles = entry['styles']
          return (
            isText(styles) &&
            styles !== 'none' &&
            !isPathableClass(styles.trim())
          )
        },
        (variant, entry) =>
          `${labelOf(variant, entry)}: the styles binding "${entry['styles']}" must be none or a pathable-* class name`,
      ),
    ),
  ),
)

/**
 * The render depth of the variants: only the rules the component docs render
 * reads, the values list and the shape of each value, shared with the full
 * depth.
 */
const renderAxis = rules(
  valuesListRule,
  valueRules(isObject, () => true),
)

const renderVariantsSchema = mappingRules(
  notMapping,
  listOf('variants', renderAxis),
)

// ---------------------------------------------------------------------------
// The React declaration

/** The `export` of an export of the React package, named `label` in messages. */
const exportField = (label: string) =>
  expect(
    (value) => typeof value === 'string' && isIdentifier(value.trim()),
    () => `${label}.export must be the name of the export, an identifier`,
  )

const propItem = (label: string) => {
  const needsName = `every ${label} prop needs a non-empty "name"`
  return mappingRules(
    () => needsName,
    field(
      'name',
      expect(isText, () => needsName),
    ),
    rule((prop) =>
      !isText(prop['name']) || isText(prop['description'])
        ? []
        : [`${label} prop "${prop['name']}" has no description`],
    ),
  )
}

const propsField = (label: string) => {
  const item = propItem(label)
  return rules(
    rule((props) => {
      if (!Array.isArray(props)) {
        return [`${label}.props must be a list (it may be empty)`]
      }
      const messages = eachMessages(props, () => item)
      const seen = new Set<unknown>()
      for (const prop of props) {
        const name = read(prop, 'name')
        if (!isText(name)) continue
        if (seen.has(name)) {
          messages.push(`${label} prop "${name}" is declared twice`)
        }
        seen.add(name)
      }
      return messages
    }),
  )
}

/**
 * A further public export that renders part of the component's examples, such
 * as `AccordionItem` beside `Accordion` or `CardGroup` around `Card`. It names
 * the `pathable-*` classes it renders, except on a React-only page, whose
 * styles implementation is internal and so has no classes to name.
 */
const additionalExport = (reactOnly: boolean, index: number) => {
  const label = `react.additional-exports[${index}]`
  return mappingRules(
    () =>
      reactOnly
        ? `${label} must be an object with "export" and "props"`
        : `${label} must be an object with "export", "classes" and "props"`,
    field('export', exportField(label)),
    rule((entry) =>
      reactOnly || isPathableClasses(entry['classes'])
        ? []
        : [
            `${label}.classes must be a non-empty list of the pathable-* classes the export renders`,
          ],
    ),
    field('props', propsField(label)),
    rule((entry) =>
      reactOnly && entry['classes'] !== undefined
        ? [
            `${label} declares "classes", but the styles implementation of this page is internal: a further export of a React-only page names no classes`,
          ]
        : [],
    ),
  )
}

const exportName = (entry: Record<string, unknown>): string | undefined => {
  const name = entry['export']
  if (typeof name !== 'string' || !isText(name)) return undefined
  return isIdentifier(name.trim()) ? name.trim() : undefined
}

const clientOnlyState = (index: number) =>
  expect(
    (value) => typeof value === 'string' && STATE_NAME.test(value),
    () =>
      `react.client-only[${index}] must be a fixture state name in kebab-case, such as no-actions`,
  )

/**
 * The fixture states only the client part reaches after hydration, each the
 * name of a fixture file without `.html`.
 */
const clientOnlyField = optional(
  rules(
    rule((states) => {
      if (!Array.isArray(states)) {
        return ['react.client-only must be a list of fixture state names']
      }
      const messages = eachMessages(states, clientOnlyState)
      // Repeats are judged only when every entry is a string.
      if (!Array.from(states).every((state) => typeof state === 'string')) {
        return messages
      }
      const seen = new Set<string>()
      for (const state of states) {
        if (seen.has(state)) {
          messages.push(`react.client-only lists "${state}" twice`)
        }
        seen.add(state)
      }
      return messages
    }),
  ),
)

const additionalExportsField = (reactOnly: boolean) =>
  optional(
    rules(
      rule((entries) =>
        Array.isArray(entries)
          ? eachMessages(entries, (index) => additionalExport(reactOnly, index))
          : [
              reactOnly
                ? 'react.additional-exports must be a list of further public exports, each with "export" and "props"'
                : 'react.additional-exports must be a list of further public exports, each with "export", "classes" and "props"',
            ],
      ),
    ),
  )

const reactDeclaration = (reactOnly: boolean) =>
  mappingRules(
    (value) =>
      value === undefined
        ? 'the React package covers this page, so it needs a "react" front matter field with "export" and "props"'
        : '"react" must be an object with "export" and "props"',
    field('export', exportField('react')),
    field('props', propsField('react')),
    field('client-only', clientOnlyField),
    field('additional-exports', additionalExportsField(reactOnly)),
    rule((declared) => {
      const messages: Array<string> = []
      const names = new Set<string>()
      const entries = [declared, ...list(declared['additional-exports'])]
      for (const entry of entries.filter(isMapping)) {
        const name = exportName(entry)
        if (name === undefined) continue
        if (names.has(name)) {
          messages.push(`the export "${name}" is declared twice on the page`)
        }
        names.add(name)
      }
      return messages
    }),
  )

/** The react bindings of the values of an axis a rule looks at. */
const bindingsOf = (axis: unknown, required: boolean) =>
  list(read(axis, 'values'))
    .filter(
      (entry): entry is object => entry !== null && typeof entry === 'object',
    )
    .filter((entry) => read(entry, 'react') !== undefined || required)
    .map((entry) => {
      const react = read(entry, 'react')
      const prop = read(react, 'prop')
      const value = read(react, 'value')
      return {
        entry,
        prop,
        value,
        where: `variant "${read(axis, 'axis')}=${read(entry, 'value')}"`,
        complete: isText(prop) && isText(value),
      }
    })

/** The react bindings of one variant axis: complete, one prop, distinct values. */
const axisBindings = (required: boolean) =>
  rules(
    onMapping((axis) =>
      bindingsOf(axis, required)
        .filter(({ complete }) => !complete)
        .map(
          ({ where }) =>
            `${where} needs a react binding with a string "prop" and "value"`,
        ),
    ),
    onMapping((axis) => {
      const messages: Array<string> = []
      let bound: unknown
      for (const { where, prop, complete } of bindingsOf(axis, required)) {
        if (!complete) continue
        if (bound !== undefined && bound !== prop) {
          messages.push(
            `${where} binds the React prop "${prop}", but the axis's other values bind "${bound}"`,
          )
        }
        bound ??= prop
      }
      return messages
    }),
    onMapping((axis) => {
      const messages: Array<string> = []
      const byValue = new Map<unknown, unknown>()
      for (const { entry, where, value, complete } of bindingsOf(
        axis,
        required,
      )) {
        if (!complete) continue
        if (byValue.has(value)) {
          messages.push(
            `${where} binds the React value "${value}", which "${axis['axis']}=${byValue.get(value)}" binds too`,
          )
        }
        byValue.set(value, read(entry, 'value'))
      }
      return messages
    }),
  )

/**
 * The React declaration of a static page and the React bindings of its
 * variant values. `required` is true for a page the React package covers,
 * which must declare `react` and bind every variant value.
 */
const reactSchema = (
  required: boolean,
  { reactOnly, bound }: { reactOnly: boolean; bound: boolean },
) => {
  const declaration = reactDeclaration(reactOnly)
  return mappingRules(
    notMapping,
    field('react', required ? declaration : optional(declaration)),
    listOf('variants', axisBindings(bound)),
    rule((data) => {
      const react = data['react']
      if (!isMapping(react)) return []
      const props: Array<unknown> = list(react['props'])
        .map((prop) => read(prop, 'name'))
        .filter(isText)
      const messages: Array<string> = []
      for (const axis of list(data['variants'])) {
        for (const { where, prop, complete } of bindingsOf(axis, bound)) {
          if (complete && props.includes(prop)) {
            messages.push(
              `${where} binds the React prop "${prop}", which react.props also declares`,
            )
          }
        }
      }
      return messages
    }),
  )
}

// ---------------------------------------------------------------------------
// The accessibility declaration

/** The keys a claimed family may add to `cases`, by family id. */
const FAMILY_KEYS: Record<string, ReadonlyArray<string>> = {
  keyboard: ['focus-order'],
  'colour-alone': ['cues', 'distinct'],
  'non-text-contrast': ['regions'],
  'forced-colours': ['regions', 'distinct'],
}
const DECLARATION_KEYS = ['states', 'regions', 'families', 'field-boundary']
/** The keys a region adds to those of a state. */
const REGION_KEYS = ['pseudo', 'inset', 'hide', 'widths']
const isPseudo = Schema.is(Schema.Literals(['before', 'after']))
const isHide = Schema.is(Schema.Literals(['element', 'image', 'outline']))
const isInset = Schema.is(Schema.Finite)
const isCasesList = Schema.is(
  Schema.Array(Schema.Unknown).check(Schema.isMinLength(1)),
)

const ENTRY_SHAPE = 'must be a mapping with "cases" or "not-applicable"'
const REFLOW_NOT_APPLICABLE =
  'reflow cannot be marked not applicable: every fixture renders in a page that must not scroll sideways at 320 px, and two-dimensional content scrolls inside its own container, so no reason is accepted'
const REASON_NEEDED = '"not-applicable" needs a non-empty reason'
const CASES_NEEDED = '"cases" must be a non-empty list'
const CUES_NEEDED = 'a claimed colour-alone family needs "cues"'
const caseMessage = (slug: string, name: unknown) =>
  `case "${name}" is neither a fixture of ${slug} nor a declared state`
const cueMissing = (name: unknown) =>
  `"cues" needs a non-empty cue for case "${name}"`
const cueStray = (name: unknown) =>
  `"cues" names "${name}", which is not a case`

/** A region or state in `states` or `regions`; `key` is the list's name. */
function areaItem(key: 'states' | 'regions') {
  const noun = key === 'states' ? 'state' : 'region'
  const label = (area: Record<string, unknown>) =>
    `accessibility: ${noun} "${area['id']}"`
  const restricted = (
    name: string,
    valid: (value: unknown) => boolean,
    message: string,
  ) =>
    rule<Record<string, unknown>>((area) =>
      area[name] === undefined || valid(area[name])
        ? []
        : [`${label(area)}: ${message}`],
    )
  const regionRules =
    key === 'states'
      ? []
      : [
          restricted(
            'pseudo',
            isPseudo,
            '"pseudo" must be "before" or "after"',
          ),
          restricted('inset', isInset, '"inset" must be a finite number of px'),
          restricted(
            'hide',
            isHide,
            '"hide" must be "element", "image" or "outline"',
          ),
          rule<Record<string, unknown>>((area) =>
            area['widths'] === undefined
              ? []
              : messagesOf(regionWidthsAt(label(area)), area['widths']),
          ),
        ]
  return mappingRules(
    () => `accessibility: each entry of "${key}" must be a mapping`,
    field(
      'id',
      expect(
        isKebabId,
        (id) => `accessibility: ${noun} "${id}": the id must be kebab-case`,
      ),
    ),
    closed(
      ['id', 'fixture', 'selector', ...(key === 'regions' ? REGION_KEYS : [])],
      (extra, area) => `${label(area)}: unknown key "${extra}"`,
    ),
    ...regionRules,
  )
}

const areaList = (key: 'states' | 'regions') => {
  const item = areaItem(key)
  return optional(
    rules(
      rule((areas) =>
        Array.isArray(areas)
          ? eachMessages(areas, () => item)
          : [`accessibility: "${key}" must be a list`],
      ),
    ),
  )
}

const statesField = areaList('states')
const regionsField = areaList('regions')

const regionIdsOf = (declaration: Record<string, unknown>) =>
  new Set<unknown>(
    list(declaration['regions'])
      .filter(isMapping)
      .map((area) => area['id'])
      .filter((id) => typeof id === 'string'),
  )

type Entry = Record<string, unknown>
type SoundEntry = Entry & { cases: ReadonlyArray<unknown> }

/** Whether a family entry is claimed and has the `cases` the other rules read. */
const isSound = (entry: unknown): entry is SoundEntry =>
  isMapping(entry) &&
  entry['not-applicable'] === undefined &&
  isCasesList(entry['cases'])

/** A rule that reads a sound family entry only. */
const onSound = (report: (entry: SoundEntry) => Array<string>) =>
  rule<Entry>((entry) => (isSound(entry) ? report(entry) : []))

const hasGroups = (distinct: unknown): distinct is ReadonlyArray<unknown> =>
  Array.isArray(distinct) && distinct.length > 0

/** The rules of the `cues` of a claimed colour-alone family; none for the others. */
function cueRules(id: string, m: (message: string) => string) {
  if (id !== 'colour-alone') return []
  return [
    onSound((entry) => (isMapping(entry['cues']) ? [] : [m(CUES_NEEDED)])),
    onSound((entry) => {
      const cues = entry['cues']
      if (!isMapping(cues)) return []
      return entry.cases
        .filter((name) => !isText(cues[String(name)]))
        .map((name) => m(cueMissing(name)))
    }),
    onSound((entry) => {
      const cues = entry['cues']
      if (!isMapping(cues)) return []
      return Object.keys(cues)
        .filter((name) => !entry.cases.includes(name))
        .map((name) => m(cueStray(name)))
    }),
  ]
}

/** The rules of one entry of `families`. */
function familyItem(id: string, slug: string) {
  const m = (message: string) => `accessibility family "${id}": ${message}`
  const notApplicable = (entry: Entry) => entry['not-applicable'] !== undefined
  const claimed = (entry: Entry) => entry['not-applicable'] === undefined
  const unknownKey = (key: string) => m(`unknown key "${key}"`)
  return mappingRules(
    (value) =>
      value === undefined
        ? `accessibility: family "${id}" is neither claimed nor marked not applicable`
        : m(ENTRY_SHAPE),
    rule((entry) =>
      notApplicable(entry) && entry['cases'] !== undefined
        ? [m('has both "cases" and "not-applicable"')]
        : [],
    ),
    rule((entry) => {
      if (!notApplicable(entry)) return []
      if (id === 'reflow') return [m(REFLOW_NOT_APPLICABLE)]
      return isText(entry['not-applicable']) ? [] : [m(REASON_NEEDED)]
    }),
    closed(['not-applicable', 'cases'], unknownKey, notApplicable),
    closed(['cases', ...(FAMILY_KEYS[id] ?? [])], unknownKey, claimed),
    rule((entry) =>
      claimed(entry) && !isCasesList(entry['cases']) ? [m(CASES_NEEDED)] : [],
    ),
    onSound((entry) =>
      entry.cases
        .filter((name) => typeof name !== 'string')
        .map((name) => m(caseMessage(slug, name))),
    ),
    onSound((entry) => {
      const order = entry['focus-order']
      return order === undefined || isMapping(order)
        ? []
        : [m('"focus-order" must map cases to selector lists')]
    }),
    onSound((entry) => {
      const order = entry['focus-order']
      if (!isMapping(order)) return []
      const messages: Array<string> = []
      for (const [name, selectors] of Object.entries(order)) {
        if (!entry.cases.includes(name)) {
          messages.push(
            m(
              `"focus-order" names "${name}", which is not in the family's cases`,
            ),
          )
        }
        if (!isTextList(selectors)) {
          messages.push(
            m(
              `"focus-order" for "${name}" must be a non-empty list of selectors`,
            ),
          )
        }
      }
      return messages
    }),
    onSound((entry) =>
      entry['regions'] === undefined || isTextList(entry['regions'])
        ? []
        : [m('"regions" must be a non-empty list of region ids')],
    ),
    onSound((entry) => {
      const regions = entry['regions']
      if (!isTextList(regions)) return []
      const messages: Array<string> = []
      const seen = new Set<string>()
      for (const region of regions) {
        if (seen.has(region)) {
          messages.push(m(`"regions" repeats "${region}"`))
        }
        seen.add(region)
      }
      return messages
    }),
    onSound((entry) =>
      entry['distinct'] === undefined || hasGroups(entry['distinct'])
        ? []
        : [m('"distinct" must be a non-empty list of groups')],
    ),
    onSound((entry) => {
      const distinct = entry['distinct']
      if (!hasGroups(distinct)) return []
      return distinct
        .filter((group) => !isDistinctGroup(group))
        .map(() =>
          m(
            'each "distinct" group must list at least two different region ids',
          ),
        )
    }),
    ...cueRules(id, m),
  )
}

/** The families of a declaration, one rule set for each id, and no other id. */
const familiesSchema = (slug: string) => {
  const items = FAMILY_IDS.map((id) => [id, familyItem(id, slug)] as const)
  return mappingRules(
    (value) =>
      value === undefined
        ? 'accessibility: missing "families"'
        : 'accessibility: "families" must be a mapping of family ids',
    rule((families) =>
      items.flatMap(([id, item]) => messagesOf(item, families[id])),
    ),
    closed(
      FAMILY_IDS,
      (id) =>
        `accessibility: unknown family "${id}"; the families are ${FAMILY_IDS.join(', ')}`,
    ),
  )
}

/** Whether a family of the declaration is claimed and measures `field-boundary`. */
const measuresBoundary = (declaration: Record<string, unknown>) =>
  ['non-text-contrast', 'forced-colours'].some((id) => {
    const entry = read(declaration['families'], id)
    return isMapping(entry) && entry['not-applicable'] === undefined
  })

/** Decides whether a `field-boundary` selector is valid. */
export type IsSelector = (selector: string) => unknown

/** The full rules of a declaration; `isSelector` decides a selector's validity. */
function declarationSchema(slug: string, isSelector: IsSelector | undefined) {
  return mappingRules(
    () => 'accessibility: must be a mapping with "families"',
    field('states', statesField),
    field('regions', regionsField),
    field(
      'field-boundary',
      optional(
        expect(
          isText,
          () => 'accessibility: "field-boundary" must be a non-empty selector',
        ),
      ),
    ),
    field('families', familiesSchema(slug)),
    closed(DECLARATION_KEYS, (key) => `accessibility: unknown key "${key}"`),
    rule((declaration) => {
      const messages: Array<string> = []
      const seen = new Set<string>()
      for (const key of ['states', 'regions']) {
        for (const area of list(declaration[key])) {
          if (!isMapping(area)) continue
          const id = area['id']
          if (!isKebabId(id)) continue
          if (seen.has(id)) {
            messages.push(
              `accessibility: ${key === 'states' ? 'state' : 'region'} "${id}": duplicate id`,
            )
          }
          seen.add(id)
        }
      }
      return messages
    }),
    rule((declaration) => {
      const messages: Array<string> = []
      const declared = regionIdsOf(declaration)
      for (const id of FAMILY_IDS) {
        const entry = read(declaration['families'], id)
        if (!isSound(entry)) continue
        const regions = entry['regions']
        const names = isTextList(regions) ? regions : []
        const distinct = entry['distinct']
        const groups = hasGroups(distinct)
          ? distinct.filter(isDistinctGroup)
          : []
        for (const [listed, noun] of [
          [names, 'regions'],
          [groups.flat(), 'distinct'],
        ] as const) {
          for (const name of listed.filter((item) => !declared.has(item))) {
            messages.push(
              `accessibility family "${id}": "${noun}" names "${name}", which is not a declared region`,
            )
          }
        }
      }
      return messages
    }),
    rule((declaration) => {
      const boundary = declaration['field-boundary']
      if (!isText(boundary)) return []
      if (isSelector && !isSelector(boundary)) {
        return [
          `accessibility: "field-boundary": "${boundary}" is not a valid selector`,
        ]
      }
      return measuresBoundary(declaration)
        ? []
        : [
            'accessibility: "field-boundary" is never measured: claim non-text-contrast or forced-colours',
          ]
    }),
  )
}

/** A static component (static and public in styles) must declare its accessibility claims. */
const presenceRule = rule<Record<string, unknown>>((data) =>
  !isStaticPublic({ data }, 'styles') || data['accessibility'] !== undefined
    ? []
    : [
        'a static page must declare its accessibility claims in an "accessibility" field; a new static page enrolls when it is added',
      ],
)

const presenceSchema = mappingRules(notMapping, presenceRule)

/** The rule that only a component page declares accessibility claims. */
const componentOnlyRule = rule<Record<string, unknown>>((data) =>
  data['accessibility'] === undefined || data['kind'] === 'component'
    ? []
    : [
        `accessibility: only a component page may declare accessibility claims; this page is "${data['kind']}"`,
      ],
)

const enrolmentSchema = mappingRules(
  notMapping,
  presenceRule,
  componentOnlyRule,
)

/** The full rules: presence, a static or interactive page only, then the declaration. */
const fullAccessibility = (
  slug: string,
  isSelector: IsSelector | undefined,
) => {
  const declaration = optional(declarationSchema(slug, isSelector))
  return rules(
    rule((data) => {
      // The declaration is judged only for a page that may have one.
      const enrolment = messagesOf(enrolmentSchema, data)
      return enrolment.length > 0 || !isMapping(data)
        ? enrolment
        : messagesOf(declaration, data['accessibility'])
    }),
  )
}

/**
 * One stage of the render depth: `message` when `ok` is false for a mapping
 * entry.
 */
const renderStage = (
  ok: (entry: Entry) => boolean,
  message: (entry: Entry) => string,
) => onMapping((entry) => (ok(entry) ? [] : [message(entry)]))

const notText = (name: unknown) => typeof name !== 'string'

/** The render depth of one family: the first problem the render would crash on. */
function renderEntry(id: string, slug: string) {
  const m = (message: string) => `accessibility family "${id}": ${message}`
  const casesOf = (entry: Entry) => list(entry['cases'])
  const stages = [
    renderStage(
      (entry) =>
        entry['not-applicable'] === undefined ||
        typeof entry['not-applicable'] === 'string',
      () => m(id === 'reflow' ? REFLOW_NOT_APPLICABLE : REASON_NEEDED),
    ),
    renderStage(
      (entry) => !entry['cases'] || Array.isArray(entry['cases']),
      () => m(CASES_NEEDED),
    ),
    renderStage(
      (entry) => !entry['cases'] || casesOf(entry).find(notText) === undefined,
      (entry) => m(caseMessage(slug, casesOf(entry).find(notText))),
    ),
    renderStage(
      (entry) =>
        id !== 'colour-alone' ||
        !entry['cues'] ||
        !entry['cases'] ||
        Object.values(entry['cues']).every((cue) => !notText(cue)),
      (entry) => {
        const cues = entry['cues'] ?? {}
        const name = Object.entries(cues).find(([, cue]) => notText(cue))?.[0]
        return m(
          casesOf(entry).includes(name) ? cueMissing(name) : cueStray(name),
        )
      },
    ),
  ].map((check) => rules(check))
  return rules(
    rule((entry) => {
      for (const stage of stages) {
        const messages = messagesOf(stage, entry)
        if (messages.length > 0) return messages
      }
      return []
    }),
  )
}

/** The render depth: only what keeps the component docs render from crashing. */
const renderAccessibility = (slug: string) => {
  const entries = FAMILY_IDS.map(
    (id) => [id, optional(renderEntry(id, slug))] as const,
  )
  const families = mappingRules(
    (value) =>
      value === undefined
        ? 'accessibility: missing "families"'
        : 'accessibility: "families" must be a mapping of family ids',
    rule((declared) =>
      entries.flatMap(([id, entry]) => messagesOf(entry, declared[id])),
    ),
  )
  const declaration = mappingRules(
    () => 'accessibility: must be a mapping with "families"',
    field('families', families),
  )
  return mappingRules(notMapping, field('accessibility', optional(declaration)))
}

// ---------------------------------------------------------------------------
// The checks

/**
 * The problems of the variants part: the shape of each axis and value and the
 * form of the styles bindings. `depth: 'render'` reports only the shape of
 * each value that the component docs render reads; the default reports every
 * rule.
 */
export const variantProblems = (
  page: PageRecord,
  { depth = 'full' }: { depth?: 'full' | 'render' } = {},
): Array<Problem> =>
  problemsOf(
    depth === 'render'
      ? renderVariantsSchema
      : isReactOnly(page)
        ? reactOnlyVariantsSchema
        : variantsSchema,
    page,
  )

/**
 * The problems of the fields part: the field set of the page's kind, the
 * kind, the slug and the USWDS fields.
 */
export const fieldsProblems = (page: PageRecord): Array<Problem> =>
  problemsOf(fieldsSchema(read(page.data, 'kind'), page.slug, page.data), page)

/** The problems of the guarantees part: their shape, ids and at least one. */
export const guaranteesProblems = (page: PageRecord): Array<Problem> =>
  problemsOf(guaranteesSchema, page)

/**
 * The problems of the React declaration, and of the React binding of each
 * variant value. `required` is true for a page the React package covers.
 */
export const reactProblems = (
  page: PageRecord,
  { required = false }: { required?: boolean } = {},
): Array<Problem> => {
  const reactOnly = isReactOnly(page)
  // A React-only page binds every variant value whether or not it declares `react`.
  const bound = required || reactOnly
  return problemsOf(reactSchema(required, { reactOnly, bound }), page)
}

/**
 * The problems of the accessibility declaration that one page record decides.
 * `depth: 'render'` reports only what keeps the component docs render from
 * crashing; the default reports every rule. `isSelector(selector)`, when the
 * caller has a DOM to decide it, makes the `field-boundary` selector's validity
 * a rule. Rules that read the fixtures or the page's history belong to the
 * claims check. `depth: 'presence'` reports only that a static page must
 * declare its claims; the default includes that rule.
 */
export const accessibilityProblems = (
  page: PageRecord,
  {
    depth = 'full',
    isSelector,
  }: {
    depth?: 'full' | 'render' | 'presence'
    isSelector?: IsSelector | undefined
  } = {},
): Array<Problem> =>
  problemsOf(
    depth === 'render'
      ? renderAccessibility(page.slug)
      : depth === 'presence'
        ? presenceSchema
        : fullAccessibility(page.slug, isSelector),
    page,
  )

/** Every problem of a page's declaration: its fields, then each part. */
export function declarationProblems(page: PageRecord): Array<Problem> {
  return [
    ...fieldsProblems(page),
    ...(implementationOf(page, 'react') ? reactProblems(page) : []),
    ...accessibilityProblems(page),
    ...guaranteesProblems(page),
    ...variantProblems(page),
  ]
}
