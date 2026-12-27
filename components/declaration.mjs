/**
 * The page declaration schema: what a component page's front matter may
 * declare, as rules that can be decided from one page record alone (its file
 * name and its front matter). Built with Zod 4; every cross-field rule is a
 * refinement with its own message.
 *
 * Each check is synchronous, never throws and returns problems shaped
 * `{ file, message }`. A message starts with the field path and says what is
 * wrong; the caller adds whatever prefix its own output carries. A page is
 * `{ file?, slug, data }`: `file` defaults to `<slug>.md`.
 *
 * Every part is one Zod schema over the whole front matter. Shapes are
 * objects, arrays, enums and literals with their own messages; a rule that
 * reads more than one field is a refinement on the schema that owns those
 * fields, set to run even when an earlier field failed (`when`), so one page
 * reports every problem it has.
 */

import { z } from 'zod'

import {
  implementationOf,
  isInteractiveAnywhere,
  isMapping,
  isReactOnly,
  isStaticPublic,
} from './implementations.mjs'

/** The closed family list: id, name and the criteria each traces to. */
export const FAMILIES = Object.freeze(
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
export const FAMILY_IDS = Object.freeze(FAMILIES.map((family) => family.id))

/** The viewport widths (px) the region families run at; `widths` lists these. */
export const REGION_WIDTHS = Object.freeze([1280, 375])

// ---------------------------------------------------------------------------
// Leaf schemas and the rule helpers

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u
/** A fixture state name, as the fixture reader accepts it in a file name. */
const STATE_NAME = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u

/** An id in kebab-case: the id of a state or a region. */
export const areaId = z.string().regex(KEBAB)

const text = z.string().regex(/\S/u)
const textList = z.array(text).min(1)

/** A family's `regions`: a non-empty list of region ids. */
export const regionList = textList

/** A `distinct` group: at least two different region ids. */
export const distinctGroup = z
  .array(text)
  .min(2)
  .refine((group) => new Set(group).size === group.length)

const mapping = z.looseObject({})
const finiteNumber = z.number().finite()
const anyNumber = z.union([
  z.number(),
  z.nan(),
  z.literal([Infinity, -Infinity]),
])
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/u
const identifier = z.string().regex(IDENTIFIER)
const pathableClass = z.string().regex(/^pathable-[a-z0-9_-]+$/u)
const pathableClasses = z.array(pathableClass).min(1)

const is = (schema, value) => schema.safeParse(value).success
export const isText = (value) => is(text, value)
const list = (value) => (Array.isArray(value) ? value : [])

/**
 * One message for a value that does not match `schema`, however it fails.
 * `z.custom` aborts by default, which would stop the refinements of the
 * objects around it; these keep them running.
 */
const only = (schema, error) =>
  z.custom((value) => is(schema, value), { error, abort: false })

/**
 * The `widths` of a region, as one rule: a non-empty list of viewport widths,
 * each one of REGION_WIDTHS, none repeated. `label` starts each message.
 */
const regionWidthsAt = (label) =>
  only(
    z.array(anyNumber).min(1),
    `${label}: "widths" must be a non-empty list of viewport widths`,
  ).check(
    z.superRefine(
      (widths, ctx) => {
        const seen = new Set()
        for (const width of widths) {
          if (!REGION_WIDTHS.includes(width)) {
            ctx.addIssue({
              code: 'custom',
              message: `${label}: "widths" names ${width}, which is not one of ${REGION_WIDTHS.join(' and ')}`,
            })
          } else if (seen.has(width)) {
            ctx.addIssue({
              code: 'custom',
              message: `${label}: "widths" repeats ${width}`,
            })
          }
          seen.add(width)
        }
      },
      { when: (payload) => is(z.array(anyNumber).min(1), payload.value) },
    ),
  )

/** The `widths` of a region: unrepeated run widths, at least one. */
export const regionWidths = regionWidthsAt('region')

/**
 * The items of a list, or nothing when the value is not a list: a value that
 * is not a list is the fields part's problem to report.
 */
const listOf = (item, ...checks) =>
  z
    .preprocess(
      (value) => (Array.isArray(value) ? value : undefined),
      z
        .array(item)
        .check(...checks)
        .optional(),
    )
    .optional()

/** Run a refinement even when an earlier field failed, on a mapping only. */
const onMapping = (extra = () => true) => ({
  when: (payload) => is(mapping, payload.value) && extra(payload),
})

/** A refinement that adds one problem per call to `add(value)`. */
const eachProblem = (report, when) =>
  z.superRefine((value, ctx) => {
    report(value, (message) => ctx.addIssue({ code: 'custom', message }))
  }, when)

/** The rule that a mapping holds no key outside `allowed`: one problem per key. */
const closed = (allowed, message, extra) =>
  eachProblem((value, add) => {
    for (const key of Object.keys(value)) {
      if (!allowed.includes(key)) add(message(key, value))
    }
  }, onMapping(extra))

/** Problems of `schema` over `data`, as `{ file, message }`. */
function problemsOf(schema, data, file) {
  const result = schema.safeParse(data ?? {})
  if (result.success) return []
  return result.error.issues.map((issue) => ({ file, message: issue.message }))
}

const fileOf = (page) => page.file ?? `${page.slug}.md`

// ---------------------------------------------------------------------------
// Fields by kind, USWDS fields and guarantees

const KINDS = ['component', 'utility', 'token', 'settings']
/** The kinds that were page-wide behaviours before `implementations` declared them per package. */
const RETIRED_KINDS = ['static', 'interactive']

/** The packages a page's `implementations` may name. */
export const IMPLEMENTATION_PACKAGES = Object.freeze(['styles', 'react'])
/** The visibility values of an implementation. */
export const IMPLEMENTATION_VISIBILITIES = Object.freeze(['public', 'internal'])
/** The behaviour values of an implementation. */
export const IMPLEMENTATION_BEHAVIOURS = Object.freeze([
  'static',
  'interactive',
])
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
export const isUswdsKind = (kind) => kind in USWDS_KINDS

const SETTINGS_URL = 'https://designsystem.digital.gov/documentation/settings/'

const missing = (field) => `missing front matter field "${field}"`
const defined = (field) =>
  z.custom((value) => value !== undefined, {
    error: missing(field),
    abort: false,
  })
const listField = (field) =>
  z.array(z.unknown(), {
    error: (issue) =>
      issue.input === undefined ? missing(field) : `"${field}" must be a list`,
  })

/** The `uswds` field of a utility or token page: one page under its prefix. */
function uswdsField(kind) {
  const { prefix } = USWDS_KINDS[kind]
  const wrong = (issue) =>
    issue.input === undefined
      ? missing('uswds')
      : `"uswds" must be a ${prefix}… URL for a ${kind} page; received "${issue.input}"`
  return z
    .string({ error: wrong })
    .startsWith(prefix, { error: wrong })
    .refine((value) => value.endsWith('/') && value !== prefix, {
      error: (issue) =>
        `"uswds" must name one page under ${prefix} and end with "/"; received "${issue.input}"`,
      when: (payload) =>
        typeof payload.value === 'string' && payload.value.startsWith(prefix),
    })
}

const classPatterns = z
  .array(only(text, 'each entry of "classes" must be a non-empty string'), {
    error: (issue) =>
      issue.input === undefined
        ? missing('classes')
        : '"classes" must be a list',
  })
  .min(1, {
    error: '"classes" must list at least one class pattern',
    when: (payload) => Array.isArray(payload.value),
  })

/**
 * The `implementations` field of a component page: a non-empty mapping of
 * package (`styles`, `react`) to `{ behaviour, visibility }`. A component
 * interactive in any package also needs a public React implementation.
 */
const implementationsField = z.unknown().check(
  eachProblem((value, add) => {
    if (value === undefined) return add(missing('implementations'))
    if (!isMapping(value)) {
      return add(
        '"implementations" must be a mapping of package (styles, react) to { behaviour, visibility }',
      )
    }
    const entries = Object.entries(value)
    if (entries.length === 0) {
      return add(
        '"implementations" must name at least one package (styles, react)',
      )
    }
    for (const [name, entry] of entries) {
      const at = `"implementations.${name}"`
      if (!IMPLEMENTATION_PACKAGES.includes(name)) {
        add(
          `"implementations" names the unknown package "${name}"; the packages are ${IMPLEMENTATION_PACKAGES.join(', ')}`,
        )
        continue
      }
      if (!isMapping(entry)) {
        add(`${at} must be a mapping with "behaviour" and "visibility"`)
        continue
      }
      for (const [field, allowed] of [
        ['behaviour', IMPLEMENTATION_BEHAVIOURS],
        ['visibility', IMPLEMENTATION_VISIBILITIES],
      ]) {
        if (entry[field] === undefined) {
          add(`${at} is missing "${field}"`)
        } else if (!allowed.includes(entry[field])) {
          add(
            `${at}.${field} must be ${allowed.join(' or ')}; received "${String(entry[field])}"`,
          )
        }
      }
      for (const key of Object.keys(entry)) {
        if (!['behaviour', 'visibility'].includes(key)) {
          add(
            `${at} has the unknown key "${key}"; it takes "behaviour" and "visibility"`,
          )
        }
      }
    }
    // A missing or unknown React "visibility" is already reported above.
    if (
      isInteractiveAnywhere({
        data: { kind: 'component', implementations: value },
      }) &&
      (value.react === undefined || value.react?.visibility === 'internal')
    ) {
      add(
        'an interactive component page must declare its React implementation "visibility: public"',
      )
    }
  }),
)

/** The fields every kind but a settings page requires, by kind. */
const requiredFields = (kind, data) =>
  kind === 'component'
    ? {
        implementations: implementationsField,
        ...(isStaticPublic({ data }, 'styles')
          ? {
              'styles-class': defined('styles-class'),
              variants: listField('variants'),
              guarantees: listField('guarantees'),
            }
          : {}),
      }
    : kind === 'utility'
      ? {
          uswds: uswdsField('utility'),
          classes: classPatterns,
          guarantees: listField('guarantees'),
        }
      : kind === 'token'
        ? { uswds: uswdsField('token'), guarantees: listField('guarantees') }
        : kind === 'settings'
          ? {}
          : {
              'styles-class': defined('styles-class'),
              variants: listField('variants'),
              guarantees: listField('guarantees'),
            }

/** The optional fields of a kind (`accessibility` is the accessibility part's). */
const optionalFields = (kind, data) =>
  kind === 'settings'
    ? {
        uswds: z
          .string({ error: settingsUswdsMessage })
          .startsWith(SETTINGS_URL, { error: settingsUswdsMessage })
          .optional(),
      }
    : kind === 'component'
      ? {
          ...(implementationOf({ data }, 'react') === undefined
            ? {}
            : { react: z.unknown().optional() }),
          // A React-only page may declare variants: its React props select them.
          ...(isReactOnly({ data })
            ? { variants: listField('variants').optional() }
            : {}),
        }
      : kind in USWDS_KINDS
        ? {}
        : // An unknown kind is reported on its own: its other fields stay unjudged.
          {
            react: z.unknown().optional(),
            implementations: z.unknown().optional(),
          }

function settingsUswdsMessage(issue) {
  return `"uswds" must be a ${SETTINGS_URL}… URL for a settings page; received "${issue.input}"`
}

const unknownFieldMessage = (kind, data) => (field) =>
  field === 'implementations'
    ? `a ${kind ?? 'this'} page has no "implementations": only a component page declares them`
    : kind === 'component' &&
        ['styles-class', 'variants', 'guarantees'].includes(field)
      ? `"${field}" belongs only to a page whose styles implementation is static and public${
          isInteractiveAnywhere({ data })
            ? "; this page's behaviour is specified in its .feature file, not declared here"
            : ''
        }`
      : kind === 'component' && field === 'react'
        ? 'a component page with no React implementation has no "react": declare implementations.react or remove the field'
        : kind in USWDS_KINDS && ['styles-class', 'variants'].includes(field)
          ? `a ${kind} page has no "${field}": it documents unprefixed USWDS names, not one component with modifiers`
          : kind === 'settings' &&
              ['styles-class', 'variants', 'classes', 'guarantees'].includes(
                field,
              )
            ? `a settings page has no "${field}": it is information only and states no consumer contract`
            : `unknown front matter field "${field}"`

/** The fields, USWDS fields and slug rules of a page of `kind` (not a part of its own). */
function fieldsSchema(kind, slug, data) {
  const shape = {
    name: defined('name'),
    slug: z.literal(slug, {
      error: (issue) =>
        issue.input === undefined
          ? missing('slug')
          : `slug "${issue.input}" does not match the file name "${slug}.md"`,
    }),
    kind: z.enum(KINDS, {
      error: (issue) =>
        issue.input === undefined
          ? missing('kind')
          : RETIRED_KINDS.includes(issue.input)
            ? `kind "${issue.input}" is no longer a kind: use kind: component and declare each package's behaviour and visibility in "implementations"`
            : `kind must be one of ${KINDS.join(', ')}; received "${issue.input}"`,
    }),
    summary: defined('summary'),
    ...requiredFields(kind, data),
    ...optionalFields(kind, data),
    accessibility: z.unknown().optional(),
  }
  let schema = z
    .looseObject(shape)
    .check(closed(Object.keys(shape), unknownFieldMessage(kind, data)))
  if (kind in USWDS_KINDS) {
    const { slug: slugPrefix } = USWDS_KINDS[kind]
    schema = schema.refine(() => slug.startsWith(slugPrefix), {
      error: `a ${kind} page's slug must start with "${slugPrefix}"`,
      ...onMapping(),
    })
  }
  if (kind === 'settings') {
    schema = schema.refine(
      () => slug === 'settings' || slug.startsWith('settings-'),
      {
        error:
          'a settings page\'s slug must be "settings" or start with "settings-"',
        ...onMapping(),
      },
    )
  }
  return schema
}

const wellFormedGuarantee = z.looseObject({
  id: z.custom(Boolean),
  claim: z.custom(Boolean),
})
const isGuarantee = (value) => is(wellFormedGuarantee, value)

const guaranteeItem = z
  .looseObject({}, { error: 'each guarantee needs "id" and "claim"' })
  .refine(isGuarantee, { error: 'each guarantee needs "id" and "claim"' })
  .refine(
    (guarantee) =>
      Object.keys(guarantee).every((key) => ['id', 'claim'].includes(key)),
    {
      error: ({ input }) =>
        `guarantee "${input.id}": only "id" and "claim" belong on the page; tests cite the guarantee, not the other way round (found "${Object.keys(
          input,
        )
          .filter((key) => !['id', 'claim'].includes(key))
          .join('", "')}")`,
      when: (payload) => isGuarantee(payload.value),
    },
  )

const guaranteesSchema = z.looseObject({
  guarantees: listOf(
    guaranteeItem,
    eachProblem(
      (guarantees, add) => {
        const ids = new Set()
        for (const { id } of guarantees.filter(isGuarantee)) {
          if (ids.has(id)) add(`duplicate guarantee id "${id}"`)
          ids.add(id)
        }
      },
      { when: (payload) => Array.isArray(payload.value) },
    ),
    z.refine((guarantees) => guarantees.some(isGuarantee), {
      error: 'a page must state at least one guarantee',
      when: (payload) => Array.isArray(payload.value),
    }),
  ),
})

// ---------------------------------------------------------------------------
// Variants

/** The axis of a variant, its default and its values. */
const variantShape = z.looseObject({
  axis: z.custom(Boolean),
  default: z.custom((value) => value !== undefined),
  values: z.array(z.unknown()),
})
export const isVariant = (value) => is(variantShape, value)
const onVariant = { when: (payload) => isVariant(payload.value) }

/** The label of a value in a message: `variant "<axis>=<value>"`. */
const labelOf = (variant, entry) =>
  `variant "${variant.axis}=${entry?.value ?? entry}"`
export const isValue = (entry) => is(mapping, entry) && Boolean(entry.value)
const isObject = (entry) => entry !== null && typeof entry === 'object'

const hasValuesList = (axis) => Array.isArray(axis?.values)

/** The rule that an axis has a `values` list; one problem for that axis. */
const valuesListRule = z.refine(hasValuesList, {
  error: ({ input }) => `variant axis "${input?.axis}" has no "values" list`,
})

/**
 * The rules of one value of `axis`, defined once for both depths: it is an
 * object (`isEntry` decides what counts), with a description and a styles
 * binding.
 */
const valueSchema = (axis, isEntry) => {
  const problem = (message) => ({
    error: ({ input }) => `${labelOf(axis, input)}: ${message}`,
    when: (payload) => isEntry(payload.value),
  })
  return z
    .unknown()
    .refine(isEntry, {
      error: ({ input }) =>
        `${labelOf(axis, input)}: each value must be an object with "value", "description" and "styles"`,
    })
    .refine((entry) => isText(entry.description), problem('no description'))
    .refine((entry) => isText(entry.styles), problem('no styles binding'))
}

/** Runs the value rules over each value of an axis, reporting every problem. */
const valueRules = (isEntry, when) =>
  eachProblem((axis, add) => {
    for (const entry of axis.values) {
      const result = valueSchema(axis, isEntry).safeParse(entry)
      for (const issue of result.error?.issues ?? []) add(issue.message)
    }
  }, when)

/** Reports `message` for each value of a variant that `broken` selects. */
const eachValue = (broken, message) =>
  eachProblem((variant, add) => {
    for (const entry of variant.values) {
      if (broken(entry, variant)) add(message(variant, entry))
    }
  }, onVariant)

/** Whether `styles` is `<cls>__<element>--<value>` with a BEM element name. */
const isElementModifier = (styles, cls, value) => {
  const prefix = `${cls}__`
  const suffix = `--${value}`
  if (!styles.startsWith(prefix) || !styles.endsWith(suffix)) return false
  return is(areaId, styles.slice(prefix.length, styles.length - suffix.length))
}

/**
 * Whether `styles` is a non-default value's binding: its own modifier class
 * `<cls>--<value>`, or an element modifier `<cls>__<element>--<value>`.
 */
export const isStylesBinding = (styles, cls, value) =>
  styles === `${cls}--${value}` || isElementModifier(styles, cls, value)

const variantItem = z
  .unknown()
  .check(valuesListRule)
  .refine(isVariant, {
    error: 'each variant needs "axis", "default" and a "values" list',
    when: (payload) => hasValuesList(payload.value),
  })
  .refine(
    (variant) =>
      variant['default-modifier'] === undefined ||
      typeof variant['default-modifier'] === 'boolean',
    {
      error: ({ input }) =>
        `variant "${input.axis}": default-modifier must be true or false`,
      ...onVariant,
    },
  )
  .refine(
    (variant) =>
      variant.values.map((entry) => entry?.value).includes(variant.default),
    {
      error: ({ input }) =>
        `variant "${input.axis}": default "${input.default}" is not one of its values`,
      ...onVariant,
    },
  )
  .check(
    valueRules(isValue, onVariant),
    eachValue(
      (entry, variant) =>
        isValue(entry) &&
        isText(entry.styles) &&
        entry.value === variant.default &&
        entry.styles !== 'none',
      (variant, entry) =>
        `${labelOf(variant, entry)}: the default's styles binding must be none`,
    ),
  )

/** The shape of the variants and the form of the styles bindings. */
const variantsSchema = z.looseObject({ variants: listOf(variantItem) }).check(
  eachProblem((data, add) => {
    const cls = data['styles-class']
    for (const variant of list(data.variants).filter(isVariant)) {
      for (const entry of variant.values) {
        if (
          isValue(entry) &&
          isText(entry.styles) &&
          entry.value !== variant.default &&
          !isStylesBinding(entry.styles, cls, entry.value)
        ) {
          add(
            `${labelOf(variant, entry)}: the styles binding "${entry.styles}" must be the value's own modifier class ${cls}--${entry.value}, or an element modifier ${cls}__<element>--${entry.value}`,
          )
        }
      }
    }
  }, onMapping()),
)

/**
 * The variants of a React-only page: the same shape, but no `styles-class` to
 * derive a binding's form from, so a binding is its internal class or `none`.
 */
const reactOnlyVariantsSchema = z.looseObject({
  variants: listOf(
    variantItem.check(
      eachValue(
        (entry) =>
          isValue(entry) &&
          isText(entry.styles) &&
          entry.styles !== 'none' &&
          !is(pathableClass, entry.styles.trim()),
        (variant, entry) =>
          `${labelOf(variant, entry)}: the styles binding "${entry.styles}" must be none or a pathable-* class name`,
      ),
    ),
  ),
})

/**
 * The render depth of the variants: only the rules the component docs render
 * reads, the values list and the shape of each value, shared with the full
 * depth.
 */
const renderAxis = z
  .unknown()
  .check(valuesListRule)
  .check(
    valueRules(isObject, { when: (payload) => hasValuesList(payload.value) }),
  )

const renderVariantsSchema = z.looseObject({ variants: listOf(renderAxis) })

// ---------------------------------------------------------------------------
// The React declaration

/** Names the export a `react` entry belongs to, from the path of a problem. */
const exportLabel = (path) => {
  const at = path.indexOf('additional-exports')
  return at < 0 ? 'react' : `react.additional-exports[${path[at + 1]}]`
}

const exportMessage = (issue) =>
  `${exportLabel(issue.path)}.export must be the name of the export, an identifier`
const needsName = (issue) =>
  `every ${exportLabel(issue.path)} prop needs a non-empty "name"`

const propItem = z
  .looseObject({ name: only(text, needsName) }, { error: needsName })
  .refine((prop) => isText(prop.description), {
    error: (issue) =>
      `${exportLabel(issue.path)} prop "${issue.input.name}" has no description`,
    when: (payload) => is(mapping, payload.value) && isText(payload.value.name),
  })

/** The `export` and `props` of an export of the React package. */
const exportField = z
  .string({ error: exportMessage })
  .trim()
  .regex(IDENTIFIER, { error: exportMessage })

const propsField = z
  .array(propItem, {
    error: (issue) =>
      `${exportLabel(issue.path)}.props must be a list (it may be empty)`,
  })
  .check(
    z.superRefine(
      (props, ctx) => {
        const seen = new Set()
        for (const prop of props.filter((item) => isText(item?.name))) {
          if (seen.has(prop.name)) {
            ctx.addIssue({ code: 'custom', params: { name: prop.name } })
          }
          seen.add(prop.name)
        }
      },
      {
        error: (issue) =>
          `${exportLabel(issue.path)} prop "${issue.params.name}" is declared twice`,
        when: (payload) => Array.isArray(payload.value),
      },
    ),
  )

/**
 * A further public export that renders part of the component's examples, such
 * as `AccordionItem` beside `Accordion` or `CardGroup` around `Card`. It names
 * the `pathable-*` classes it renders, except on a React-only page, whose
 * styles implementation is internal and so has no classes to name.
 */
const additionalExport = (reactOnly) =>
  z
    .looseObject(
      {
        export: exportField,
        ...(reactOnly
          ? {}
          : {
              classes: only(
                pathableClasses,
                (issue) =>
                  `${exportLabel(issue.path)}.classes must be a non-empty list of the pathable-* classes the export renders`,
              ),
            }),
        props: propsField,
      },
      {
        error: (issue) =>
          reactOnly
            ? `react.additional-exports[${issue.path.at(-1)}] must be an object with "export" and "props"`
            : `react.additional-exports[${issue.path.at(-1)}] must be an object with "export", "classes" and "props"`,
      },
    )
    .check(
      z.superRefine(
        (entry, ctx) => {
          if (reactOnly && entry.classes !== undefined) {
            ctx.addIssue({ code: 'custom' })
          }
        },
        {
          error: (issue) =>
            `${exportLabel(issue.path)} declares "classes", but the styles implementation of this page is internal: a further export of a React-only page names no classes`,
          ...onMapping(),
        },
      ),
    )

const exportName = (entry) =>
  isText(entry?.export) && is(identifier, entry.export.trim())
    ? entry.export.trim()
    : undefined

const clientOnlyStateMessage = (issue) =>
  `react.client-only[${issue.path.at(-1)}] must be a fixture state name in kebab-case, such as no-actions`

/**
 * The fixture states only the client part reaches after hydration, each the
 * name of a fixture file without `.html`.
 */
const clientOnlyField = z
  .array(
    z
      .string({ error: clientOnlyStateMessage })
      .regex(STATE_NAME, { error: clientOnlyStateMessage }),
    { error: 'react.client-only must be a list of fixture state names' },
  )
  .check(
    eachProblem((states, add) => {
      const seen = new Set()
      for (const state of states) {
        if (seen.has(state)) {
          add(`react.client-only lists "${state}" twice`)
        }
        seen.add(state)
      }
    }),
  )
  .optional()

const reactDeclaration = (reactOnly) =>
  z
    .looseObject(
      {
        export: exportField,
        props: propsField,
        'client-only': clientOnlyField,
        'additional-exports': z
          .array(additionalExport(reactOnly), {
            error: reactOnly
              ? 'react.additional-exports must be a list of further public exports, each with "export" and "props"'
              : 'react.additional-exports must be a list of further public exports, each with "export", "classes" and "props"',
          })
          .optional(),
      },
      {
        error: (issue) =>
          issue.input === undefined
            ? 'the React package covers this page, so it needs a "react" front matter field with "export" and "props"'
            : '"react" must be an object with "export" and "props"',
      },
    )
    .check(
      eachProblem((declared, add) => {
        const names = new Set()
        const entries = [declared, ...list(declared['additional-exports'])]
        for (const entry of entries.filter((item) => is(mapping, item))) {
          const name = exportName(entry)
          if (name === undefined) continue
          if (names.has(name)) {
            add(`the export "${name}" is declared twice on the page`)
          }
          names.add(name)
        }
      }, onMapping()),
    )

/** The react bindings of the values of an axis a rule looks at. */
const bindingsOf = (axis, required) =>
  list(axis?.values)
    .filter((entry) => entry !== null && typeof entry === 'object')
    .filter((entry) => entry.react !== undefined || required)
    .map((entry) => {
      const { prop, value } = entry.react ?? {}
      return {
        entry,
        prop,
        value,
        where: `variant "${axis.axis}=${entry.value}"`,
        complete: isText(prop) && isText(value),
      }
    })

const onAxis = { when: (payload) => is(mapping, payload.value) }

/** The react bindings of one variant axis: complete, one prop, distinct values. */
const axisBindings = (required) =>
  z.unknown().check(
    eachProblem((axis, add) => {
      for (const { where, complete } of bindingsOf(axis, required)) {
        if (!complete) {
          add(`${where} needs a react binding with a string "prop" and "value"`)
        }
      }
    }, onAxis),
    eachProblem((axis, add) => {
      let bound
      for (const { where, prop, complete } of bindingsOf(axis, required)) {
        if (!complete) continue
        if (bound !== undefined && bound !== prop) {
          add(
            `${where} binds the React prop "${prop}", but the axis's other values bind "${bound}"`,
          )
        }
        bound ??= prop
      }
    }, onAxis),
    eachProblem((axis, add) => {
      const byValue = new Map()
      for (const { entry, where, value, complete } of bindingsOf(
        axis,
        required,
      )) {
        if (!complete) continue
        if (byValue.has(value)) {
          add(
            `${where} binds the React value "${value}", which "${axis.axis}=${byValue.get(value)}" binds too`,
          )
        }
        byValue.set(value, entry.value)
      }
    }, onAxis),
  )

/**
 * The React declaration of a static page and the React bindings of its
 * variant values. `required` is true for a page the React package covers,
 * which must declare `react` and bind every variant value.
 */
const reactSchema = (required, { reactOnly = false, bound = required } = {}) =>
  z
    .looseObject({
      react: required
        ? reactDeclaration(reactOnly)
        : reactDeclaration(reactOnly).optional(),
      variants: listOf(axisBindings(bound)),
    })
    .check(
      eachProblem((data, add) => {
        const props = list(data.react?.props)
          .map((prop) => prop?.name)
          .filter(isText)
        if (!is(mapping, data.react)) return
        for (const axis of list(data.variants)) {
          for (const { where, prop, complete } of bindingsOf(axis, bound)) {
            if (complete && props.includes(prop)) {
              add(
                `${where} binds the React prop "${prop}", which react.props also declares`,
              )
            }
          }
        }
      }, onMapping()),
    )

// ---------------------------------------------------------------------------
// The accessibility declaration

/** The keys a claimed family may add to `cases`, by family id. */
const FAMILY_KEYS = {
  keyboard: ['focus-order'],
  'colour-alone': ['cues', 'distinct'],
  'non-text-contrast': ['regions'],
  'forced-colours': ['regions', 'distinct'],
}
const DECLARATION_KEYS = ['states', 'regions', 'families', 'field-boundary']
/** The keys a region adds to those of a state. */
const REGION_KEYS = ['pseudo', 'inset', 'hide', 'widths']
const pseudoSchema = z.enum(['before', 'after'])
const hideSchema = z.enum(['element', 'image', 'outline'])
const casesList = z.array(z.unknown()).min(1)

const ENTRY_SHAPE = 'must be a mapping with "cases" or "not-applicable"'
const REFLOW_NOT_APPLICABLE =
  'reflow cannot be marked not applicable: every fixture renders in a page that must not scroll sideways at 320 px, and two-dimensional content scrolls inside its own container, so no reason is accepted'
const REASON_NEEDED = '"not-applicable" needs a non-empty reason'
const CASES_NEEDED = '"cases" must be a non-empty list'
const CUES_NEEDED = 'a claimed colour-alone family needs "cues"'
const caseMessage = (slug, name) =>
  `case "${name}" is neither a fixture of ${slug} nor a declared state`
const cueMissing = (name) => `"cues" needs a non-empty cue for case "${name}"`
const cueStray = (name) => `"cues" names "${name}", which is not a case`

/** A region or state in `states` or `regions`; `key` is the list's name. */
function areaItem(key) {
  const noun = key === 'states' ? 'state' : 'region'
  const label = (area) => `accessibility: ${noun} "${area.id}"`
  const rule = (valid, field, message) => [
    (area) => area[field] === undefined || valid(area[field]),
    {
      error: ({ input }) => `${label(input)}: ${message}`,
      ...onMapping(),
    },
  ]
  const item = z
    .looseObject(
      {
        id: only(
          areaId,
          (issue) =>
            `accessibility: ${noun} "${issue.input}": the id must be kebab-case`,
        ),
      },
      { error: `accessibility: each entry of "${key}" must be a mapping` },
    )
    .check(
      closed(
        [
          'id',
          'fixture',
          'selector',
          ...(key === 'regions' ? REGION_KEYS : []),
        ],
        (extra, area) => `${label(area)}: unknown key "${extra}"`,
      ),
    )
  if (key === 'states') return item
  return item
    .refine(
      ...rule(
        (pseudo) => is(pseudoSchema, pseudo),
        'pseudo',
        '"pseudo" must be "before" or "after"',
      ),
    )
    .refine(
      ...rule(
        (inset) => is(finiteNumber, inset),
        'inset',
        '"inset" must be a finite number of px',
      ),
    )
    .refine(
      ...rule(
        (hide) => is(hideSchema, hide),
        'hide',
        '"hide" must be "element", "image" or "outline"',
      ),
    )
    .check(
      eachProblem((area, add) => {
        if (area.widths === undefined) return
        const result = regionWidthsAt(label(area)).safeParse(area.widths)
        for (const issue of result.error?.issues ?? []) add(issue.message)
      }, onMapping()),
    )
}

const regionIdsOf = (declaration) =>
  new Set(
    list(declaration.regions)
      .filter((area) => is(mapping, area) && typeof area.id === 'string')
      .map((area) => area.id),
  )

/** Whether a family entry is claimed and has the `cases` the other rules read. */
const isSound = (entry) =>
  is(mapping, entry) &&
  entry['not-applicable'] === undefined &&
  is(casesList, entry.cases)
const sound = (payload) => isSound(payload.value)
const claimed = (payload) =>
  is(mapping, payload.value) && payload.value['not-applicable'] === undefined
const notApplicable = (payload) =>
  is(mapping, payload.value) && payload.value['not-applicable'] !== undefined

/** The rules of the `cues` of a claimed colour-alone family; none for the others. */
function cueRules(id, m, when) {
  if (id !== 'colour-alone') return []
  const withCues = (entry) => is(mapping, entry.cues)
  return [
    z.refine(withCues, { error: m(CUES_NEEDED), ...when(sound) }),
    eachProblem(
      (entry, add) => {
        for (const name of entry.cases) {
          if (!isText(entry.cues[name])) add(m(cueMissing(name)))
        }
      },
      when(sound, withCues),
    ),
    eachProblem(
      (entry, add) => {
        for (const name of Object.keys(entry.cues)) {
          if (!entry.cases.includes(name)) add(m(cueStray(name)))
        }
      },
      when(sound, withCues),
    ),
  ]
}

/** The rules of one entry of `families`. */
function familyItem(id, slug) {
  const where = `accessibility family "${id}"`
  const m = (message) => `${where}: ${message}`
  const when = (claim, extra = () => true) => ({
    when: (payload) => claim(payload) && extra(payload.value),
  })
  return z
    .looseObject(
      {},
      {
        error: (issue) =>
          issue.input === undefined
            ? `accessibility: family "${id}" is neither claimed nor marked not applicable`
            : m(ENTRY_SHAPE),
      },
    )
    .refine((entry) => entry.cases === undefined, {
      error: m('has both "cases" and "not-applicable"'),
      ...when(notApplicable),
    })
    .refine(
      id === 'reflow'
        ? () => false
        : (entry) => isText(entry['not-applicable']),
      {
        error: m(id === 'reflow' ? REFLOW_NOT_APPLICABLE : REASON_NEEDED),
        ...when(notApplicable),
      },
    )
    .check(
      closed(
        ['not-applicable', 'cases'],
        (key) => m(`unknown key "${key}"`),
        (payload) => notApplicable(payload),
      ),
      closed(
        ['cases', ...(FAMILY_KEYS[id] ?? [])],
        (key) => m(`unknown key "${key}"`),
        (payload) => claimed(payload),
      ),
    )
    .refine((entry) => is(casesList, entry.cases), {
      error: m(CASES_NEEDED),
      ...when(claimed),
    })
    .check(
      eachProblem((entry, add) => {
        for (const name of entry.cases) {
          if (typeof name !== 'string') add(m(caseMessage(slug, name)))
        }
      }, when(sound)),
    )
    .refine(
      (entry) =>
        entry['focus-order'] === undefined || is(mapping, entry['focus-order']),
      {
        error: m('"focus-order" must map cases to selector lists'),
        ...when(sound),
      },
    )
    .check(
      eachProblem(
        (entry, add) => {
          for (const [name, selectors] of Object.entries(
            entry['focus-order'],
          )) {
            if (!entry.cases.includes(name)) {
              add(
                m(
                  `"focus-order" names "${name}", which is not in the family's cases`,
                ),
              )
            }
            if (!is(textList, selectors)) {
              add(
                m(
                  `"focus-order" for "${name}" must be a non-empty list of selectors`,
                ),
              )
            }
          }
        },
        when(sound, (entry) => is(mapping, entry['focus-order'])),
      ),
    )
    .refine(
      (entry) => entry.regions === undefined || is(regionList, entry.regions),
      {
        error: m('"regions" must be a non-empty list of region ids'),
        ...when(sound),
      },
    )
    .check(
      eachProblem(
        (entry, add) => {
          const seen = new Set()
          for (const region of entry.regions) {
            if (seen.has(region)) add(m(`"regions" repeats "${region}"`))
            seen.add(region)
          }
        },
        when(sound, (entry) => is(regionList, entry.regions)),
      ),
    )
    .refine(
      (entry) =>
        entry.distinct === undefined ||
        (Array.isArray(entry.distinct) && entry.distinct.length > 0),
      {
        error: m('"distinct" must be a non-empty list of groups'),
        ...when(sound),
      },
    )
    .check(
      eachProblem(
        (entry, add) => {
          for (const group of entry.distinct) {
            if (!is(distinctGroup, group)) {
              add(
                m(
                  'each "distinct" group must list at least two different region ids',
                ),
              )
            }
          }
        },
        when(
          sound,
          (entry) => Array.isArray(entry.distinct) && entry.distinct.length > 0,
        ),
      ),
    )
    .check(...cueRules(id, m, when))
}

/** The families of a declaration, one rule set for each id, and no other id. */
const familiesSchema = (slug) =>
  z
    .looseObject(
      Object.fromEntries(FAMILY_IDS.map((id) => [id, familyItem(id, slug)])),
      {
        error: (issue) =>
          issue.input === undefined
            ? 'accessibility: missing "families"'
            : 'accessibility: "families" must be a mapping of family ids',
      },
    )
    .check(
      closed(
        FAMILY_IDS,
        (id) =>
          `accessibility: unknown family "${id}"; the families are ${FAMILY_IDS.join(', ')}`,
      ),
    )

const areaList = (key) =>
  z
    .array(areaItem(key), { error: `accessibility: "${key}" must be a list` })
    .optional()

/** Whether a family of the declaration is claimed and measures `field-boundary`. */
const measuresBoundary = (declaration) =>
  ['non-text-contrast', 'forced-colours'].some(
    (id) =>
      is(mapping, declaration.families?.[id]) &&
      declaration.families[id]['not-applicable'] === undefined,
  )

/** The full rules of a declaration; `isSelector` decides a selector's validity. */
function declarationSchema(slug, isSelector) {
  const boundary = (declaration) => declaration['field-boundary']
  const hasSelector = (payload) =>
    is(mapping, payload.value) && isText(boundary(payload.value))
  let schema = z
    .looseObject(
      {
        states: areaList('states'),
        regions: areaList('regions'),
        'field-boundary': only(
          text,
          'accessibility: "field-boundary" must be a non-empty selector',
        ).optional(),
        families: familiesSchema(slug),
      },
      { error: 'accessibility: must be a mapping with "families"' },
    )
    .check(
      closed(DECLARATION_KEYS, (key) => `accessibility: unknown key "${key}"`),
      eachProblem((declaration, add) => {
        const seen = new Set()
        for (const key of ['states', 'regions']) {
          for (const area of list(declaration[key])) {
            if (!is(mapping, area) || !is(areaId, area.id)) continue
            if (seen.has(area.id)) {
              add(
                `accessibility: ${key === 'states' ? 'state' : 'region'} "${area.id}": duplicate id`,
              )
            }
            seen.add(area.id)
          }
        }
      }, onMapping()),
      eachProblem((declaration, add) => {
        const declared = regionIdsOf(declaration)
        for (const id of FAMILY_IDS) {
          const entry = declaration.families?.[id]
          if (!isSound(entry)) continue
          const names = is(regionList, entry.regions) ? entry.regions : []
          const groups =
            Array.isArray(entry.distinct) && entry.distinct.length > 0
              ? entry.distinct.filter((group) => is(distinctGroup, group))
              : []
          for (const [listed, noun] of [
            [names, 'regions'],
            [groups.flat(), 'distinct'],
          ]) {
            for (const name of listed.filter((item) => !declared.has(item))) {
              add(
                `accessibility family "${id}": "${noun}" names "${name}", which is not a declared region`,
              )
            }
          }
        }
      }, onMapping()),
    )
  if (isSelector) {
    schema = schema.refine((declaration) => isSelector(boundary(declaration)), {
      error: ({ input }) =>
        `accessibility: "field-boundary": "${boundary(input)}" is not a valid selector`,
      when: hasSelector,
    })
  }
  return schema.refine(measuresBoundary, {
    error:
      'accessibility: "field-boundary" is never measured: claim non-text-contrast or forced-colours',
    when: (payload) =>
      hasSelector(payload) &&
      (!isSelector || isSelector(boundary(payload.value))),
  })
}

/** A static component (static and public in styles) must declare its accessibility claims. */
const presenceRule = z.refine(
  (data) =>
    !isStaticPublic({ data }, 'styles') || data.accessibility !== undefined,
  {
    error:
      'a static page must declare its accessibility claims in an "accessibility" field; a new static page enrolls when it is added',
  },
)

/** The full rules: presence, a static or interactive page only, then the declaration. */
const fullAccessibility = (slug, isSelector) =>
  z
    .looseObject({})
    .check(presenceRule)
    .refine(
      (data) => data.accessibility === undefined || data.kind === 'component',
      {
        error: ({ input }) =>
          `accessibility: only a component page may declare accessibility claims; this page is "${input.kind}"`,
      },
    )
    .pipe(
      z.looseObject({
        accessibility: declarationSchema(slug, isSelector).optional(),
      }),
    )

/**
 * One stage of the render depth: `message` when `ok` is false for a mapping
 * entry. Stages are piped, so only the first problem of an entry is reported.
 */
const renderStage = (ok, error) =>
  z.unknown().refine((entry) => !is(mapping, entry) || ok(entry), { error })

const notText = (name) => typeof name !== 'string'

/** The render depth of one family: the first problem the render would crash on. */
function renderEntry(id, slug) {
  const m = (message) => `accessibility family "${id}": ${message}`
  return renderStage(
    (entry) =>
      entry['not-applicable'] === undefined ||
      typeof entry['not-applicable'] === 'string',
    m(id === 'reflow' ? REFLOW_NOT_APPLICABLE : REASON_NEEDED),
  )
    .pipe(
      renderStage(
        (entry) => !entry.cases || Array.isArray(entry.cases),
        m(CASES_NEEDED),
      ),
    )
    .pipe(
      renderStage(
        (entry) => !entry.cases || entry.cases.find(notText) === undefined,
        ({ input }) => m(caseMessage(slug, input.cases.find(notText))),
      ),
    )
    .pipe(
      renderStage(
        (entry) =>
          id !== 'colour-alone' ||
          !entry.cues ||
          !entry.cases ||
          Object.values(entry.cues).every((cue) => !notText(cue)),
        ({ input }) => {
          const [name] = Object.entries(input.cues).find(([, cue]) =>
            notText(cue),
          )
          return m(
            input.cases.includes(name) ? cueMissing(name) : cueStray(name),
          )
        },
      ),
    )
}

/** The render depth: only what keeps the component docs render from crashing. */
const renderAccessibility = (slug) =>
  z.looseObject({
    accessibility: z
      .looseObject(
        {
          families: z.looseObject(
            Object.fromEntries(
              FAMILIES.map(({ id }) => [id, renderEntry(id, slug).optional()]),
            ),
            {
              error: (issue) =>
                issue.input === undefined
                  ? 'accessibility: missing "families"'
                  : 'accessibility: "families" must be a mapping of family ids',
            },
          ),
        },
        { error: 'accessibility: must be a mapping with "families"' },
      )
      .optional(),
  })

// ---------------------------------------------------------------------------
// The checks

/**
 * The problems of the variants part: the shape of each axis and value and the
 * form of the styles bindings. `depth: 'render'` reports only the shape of
 * each value that the component docs render reads; the default reports every
 * rule.
 */
export const variantProblems = (page, { depth = 'full' } = {}) =>
  problemsOf(
    depth === 'render'
      ? renderVariantsSchema
      : isReactOnly(page)
        ? reactOnlyVariantsSchema
        : variantsSchema,
    page.data,
    fileOf(page),
  )

/**
 * The problems of the fields part: the field set of the page's kind, the
 * kind, the slug and the USWDS fields.
 */
export const fieldsProblems = (page) =>
  problemsOf(
    fieldsSchema(page.data?.kind, page.slug, page.data),
    page.data,
    fileOf(page),
  )

/** The problems of the guarantees part: their shape, ids and at least one. */
export const guaranteesProblems = (page) =>
  problemsOf(guaranteesSchema, page.data, fileOf(page))

/**
 * The problems of the React declaration, and of the React binding of each
 * variant value. `required` is true for a page the React package covers.
 */
export const reactProblems = (page, { required = false } = {}) => {
  const reactOnly = isReactOnly(page)
  // A React-only page binds every variant value whether or not it declares `react`.
  const bound = required || reactOnly
  return problemsOf(
    reactSchema(required, { reactOnly, bound }),
    page.data,
    fileOf(page),
  )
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
  page,
  { depth = 'full', isSelector } = {},
) =>
  problemsOf(
    depth === 'render'
      ? renderAccessibility(page.slug)
      : depth === 'presence'
        ? z.looseObject({}).check(presenceRule)
        : fullAccessibility(page.slug, isSelector),
    page.data,
    fileOf(page),
  )

/** Every problem of a page's declaration: its fields, then each part. */
export function declarationProblems(page) {
  return [
    ...fieldsProblems(page),
    ...(implementationOf(page, 'react') ? reactProblems(page) : []),
    ...accessibilityProblems(page),
    ...guaranteesProblems(page),
    ...variantProblems(page),
  ]
}
