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
 * Every part is one schema over the whole front matter whose refinements all
 * run: Zod never skips a rule because an earlier field failed, so one page
 * reports every problem it has.
 */

import { z } from 'zod'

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
// Leaf schemas and helpers

const text = z.string().refine((value) => value.trim() !== '')
const kebab = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u)
const pathableClass = z.string().regex(/^pathable-[a-z0-9_-]+$/u)
const identifier = z.string().regex(/^[A-Za-z_$][\w$]*$/u)
const finiteNumber = z.number().finite()
const mapping = z.custom(
  (value) =>
    value !== null && typeof value === 'object' && !Array.isArray(value),
)

const is = (schema, value) => schema.safeParse(value).success
const isMapping = (value) => is(mapping, value)
const isText = (value) => is(text, value)
const list = (value) => (Array.isArray(value) ? value : [])

/**
 * A schema over a whole front matter whose refinement `check(data, add)`
 * reports problems with `add(message)`. The base type accepts anything, so the
 * refinement always runs.
 */
const part = (check) =>
  z.unknown().superRefine((data, ctx) => {
    check(data ?? {}, (message) => ctx.addIssue({ code: 'custom', message }))
  })

/** The problems of `schema` over `data`, as `{ file, message }`. */
function problemsOf(schema, data, file) {
  const result = schema.safeParse(data)
  if (result.success) return []
  return result.error.issues.map((issue) => ({ file, message: issue.message }))
}

const fileOf = (page) => page.file ?? `${page.slug}.md`

// ---------------------------------------------------------------------------
// Fields by kind, USWDS fields and guarantees

const REQUIRED_FIELDS = [
  'name',
  'slug',
  'kind',
  'summary',
  'styles-class',
  'variants',
  'guarantees',
]
const FIELDS = {
  utility: [
    'name',
    'slug',
    'kind',
    'summary',
    'uswds',
    'classes',
    'guarantees',
  ],
  token: ['name', 'slug', 'kind', 'summary', 'uswds', 'guarantees'],
  settings: ['name', 'slug', 'kind', 'summary'],
}
const KINDS = ['static', 'utility', 'token', 'settings']
const kindSchema = z.enum(KINDS)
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
const SETTINGS_URL = 'https://designsystem.digital.gov/documentation/settings/'

const fieldsOf = (kind) => FIELDS[kind] ?? REQUIRED_FIELDS
const optionalFieldsOf = (kind) =>
  kind === 'settings'
    ? ['uswds']
    : kind === 'static' || kind === undefined
      ? ['react', 'accessibility']
      : []

function uswdsProblems(data, slug, add) {
  const { prefix, slug: slugPrefix } = USWDS_KINDS[data.kind]
  if (!slug.startsWith(slugPrefix)) {
    add(`a ${data.kind} page's slug must start with "${slugPrefix}"`)
  }
  if (data.uswds !== undefined) {
    if (typeof data.uswds !== 'string' || !data.uswds.startsWith(prefix)) {
      add(
        `"uswds" must be a ${prefix}… URL for a ${data.kind} page; received "${data.uswds}"`,
      )
    } else if (!data.uswds.endsWith('/') || data.uswds === prefix) {
      add(
        `"uswds" must name one page under ${prefix} and end with "/"; received "${data.uswds}"`,
      )
    }
  }
  if (data.kind === 'utility' && Array.isArray(data.classes)) {
    if (data.classes.length === 0) {
      add('"classes" must list at least one class pattern')
    }
    for (const pattern of data.classes) {
      if (!isText(pattern))
        add('each entry of "classes" must be a non-empty string')
    }
  }
}

function settingsProblems(data, slug, add) {
  if (slug !== 'settings' && !slug.startsWith('settings-')) {
    add('a settings page\'s slug must be "settings" or start with "settings-"')
  }
  if (
    data.uswds !== undefined &&
    (typeof data.uswds !== 'string' || !data.uswds.startsWith(SETTINGS_URL))
  ) {
    add(
      `"uswds" must be a ${SETTINGS_URL}… URL for a settings page; received "${data.uswds}"`,
    )
  }
}

function guaranteeProblems(data, add) {
  const ids = new Set()
  for (const guarantee of list(data.guarantees)) {
    const { id, claim, ...rest } = guarantee ?? {}
    if (!id || !claim) {
      add('each guarantee needs "id" and "claim"')
      continue
    }
    if (Object.keys(rest).length > 0) {
      add(
        `guarantee "${id}": only "id" and "claim" belong on the page; tests cite the guarantee, not the other way round (found "${Object.keys(rest).join('", "')}")`,
      )
    }
    if (ids.has(id)) add(`duplicate guarantee id "${id}"`)
    ids.add(id)
  }
  if (Array.isArray(data.guarantees) && ids.size === 0) {
    add('a page must state at least one guarantee')
  }
}

/** The fields, USWDS fields and guarantees of a page (not a part of its own). */
const fieldsSchema = (slug) =>
  part((data, add) => {
    const fields = fieldsOf(data.kind)
    const optional = optionalFieldsOf(data.kind)
    const uswdsKind = data.kind in USWDS_KINDS
    for (const field of fields) {
      if (data[field] === undefined)
        add(`missing front matter field "${field}"`)
    }
    for (const field of Object.keys(data)) {
      // A declaration on another kind is reported by the accessibility part.
      if (field === 'accessibility') continue
      if (fields.includes(field) || optional.includes(field)) continue
      add(
        uswdsKind && ['styles-class', 'variants'].includes(field)
          ? `a ${data.kind} page has no "${field}": it documents unprefixed USWDS names, not one component with modifiers`
          : data.kind === 'settings' &&
              ['styles-class', 'variants', 'classes', 'guarantees'].includes(
                field,
              )
            ? `a settings page has no "${field}": it is information only and states no consumer contract`
            : `unknown front matter field "${field}"`,
      )
    }
    if (data.slug !== undefined && data.slug !== slug) {
      add(`slug "${data.slug}" does not match the file name "${slug}.md"`)
    }
    if (data.kind !== undefined && !is(kindSchema, data.kind)) {
      add(`kind must be one of ${KINDS.join(', ')}; received "${data.kind}"`)
    }
    for (const field of ['variants', 'classes', 'guarantees']) {
      if (
        fields.includes(field) &&
        data[field] !== undefined &&
        !Array.isArray(data[field])
      ) {
        add(`"${field}" must be a list`)
      }
    }
    if (uswdsKind) uswdsProblems(data, slug, add)
    if (data.kind === 'settings') settingsProblems(data, slug, add)
  })

const guaranteesSchema = part((data, add) => guaranteeProblems(data, add))

// ---------------------------------------------------------------------------
// Variants

const styleClassOf = (data) => data['styles-class']

/** Whether `styles` is `<cls>__<element>--<value>` with a BEM element name. */
const isElementModifier = (styles, cls, value) => {
  const prefix = `${cls}__`
  const suffix = `--${value}`
  if (!styles.startsWith(prefix) || !styles.endsWith(suffix)) return false
  return is(kebab, styles.slice(prefix.length, styles.length - suffix.length))
}

/** The shape of the variants and the form of their styles bindings. */
const variantsSchema = part((data, add) => {
  const cls = styleClassOf(data)
  for (const variant of list(data.variants)) {
    const { axis, values } = variant ?? {}
    if (!axis || !Array.isArray(values) || variant.default === undefined) {
      add('each variant needs "axis", "default" and a "values" list')
      continue
    }
    const hasModifier = variant['default-modifier']
    if (hasModifier !== undefined && typeof hasModifier !== 'boolean') {
      add(`variant "${axis}": default-modifier must be true or false`)
    }
    const names = values.map((entry) => entry?.value)
    if (!names.includes(variant.default)) {
      add(
        `variant "${axis}": default "${variant.default}" is not one of its values`,
      )
    }
    for (const entry of values) {
      const label = `variant "${axis}=${entry?.value ?? entry}"`
      if (!isMapping(entry) || !entry.value) {
        add(
          `${label}: each value must be an object with "value", "description" and "styles"`,
        )
        continue
      }
      const { description, styles } = entry
      if (!isText(description)) add(`${label}: no description`)
      if (!isText(styles)) {
        add(`${label}: no styles binding`)
        continue
      }
      if (entry.value === variant.default) {
        if (styles !== 'none') {
          add(`${label}: the default's styles binding must be none`)
        }
        continue
      }
      if (
        styles !== `${cls}--${entry.value}` &&
        !isElementModifier(styles, cls, entry.value)
      ) {
        add(
          `${label}: the styles binding "${styles}" must be the value's own modifier class ${cls}--${entry.value}, or an element modifier ${cls}__<element>--${entry.value}`,
        )
      }
    }
  }
})

// ---------------------------------------------------------------------------
// The React declaration

/**
 * The React declaration of a static page and the React bindings of its
 * variant values. `required` is true for a page the React package covers,
 * which must declare `react` and bind every variant value.
 */
const reactSchema = (required) =>
  part((data, add) => {
    const declared = data.react
    const props = []
    const exportNames = new Set()
    const checkExport = (entry, label, names, classes = false) => {
      if (!isText(entry.export) || !is(identifier, entry.export.trim())) {
        add(`${label}.export must be the name of the export, an identifier`)
      } else if (exportNames.has(entry.export.trim())) {
        add(`the export "${entry.export.trim()}" is declared twice on the page`)
      } else {
        exportNames.add(entry.export.trim())
      }
      if (classes && !is(z.array(pathableClass).min(1), entry.classes)) {
        add(
          `${label}.classes must be a non-empty list of the pathable-* classes the export renders`,
        )
      }
      if (!Array.isArray(entry.props)) {
        add(`${label}.props must be a list (it may be empty)`)
        return
      }
      const seen = new Set()
      for (const prop of entry.props) {
        const name = prop?.name
        if (!isText(name)) {
          add(`every ${label} prop needs a non-empty "name"`)
          continue
        }
        if (!isText(prop.description)) {
          add(`${label} prop "${name}" has no description`)
        }
        if (seen.has(name)) add(`${label} prop "${name}" is declared twice`)
        seen.add(name)
        names.push(name)
      }
    }
    if (declared === undefined) {
      if (required) {
        add(
          'the React package covers this page, so it needs a "react" front matter field with "export" and "props"',
        )
      }
    } else if (!isMapping(declared)) {
      add('"react" must be an object with "export" and "props"')
    } else {
      checkExport(declared, 'react', props)
      const additional = declared['additional-exports']
      if (additional !== undefined) {
        if (!Array.isArray(additional)) {
          add(
            'react.additional-exports must be a list of exports, each with "export", "classes" and "props"',
          )
        } else {
          additional.forEach((entry, index) => {
            if (!isMapping(entry)) {
              add(
                `react.additional-exports[${index}] must be an object with "export", "classes" and "props"`,
              )
              return
            }
            checkExport(entry, `react.additional-exports[${index}]`, [], true)
          })
        }
      }
    }
    for (const axis of list(data.variants)) {
      const byValue = new Map()
      let boundProp
      for (const entry of Array.isArray(axis?.values) ? axis.values : []) {
        if (entry === null || typeof entry !== 'object') continue
        const where = `variant "${axis.axis}=${entry.value}"`
        if (entry.react === undefined && !required) continue
        const { prop, value } = entry.react ?? {}
        if (!isText(prop) || !isText(value)) {
          add(`${where} needs a react binding with a string "prop" and "value"`)
          continue
        }
        if (boundProp !== undefined && boundProp !== prop) {
          add(
            `${where} binds the React prop "${prop}", but the axis's other values bind "${boundProp}"`,
          )
        }
        boundProp ??= prop
        if (byValue.has(value)) {
          add(
            `${where} binds the React value "${value}", which "${axis.axis}=${byValue.get(value)}" binds too`,
          )
        }
        byValue.set(value, entry.value)
        if (props.includes(prop)) {
          add(
            `${where} binds the React prop "${prop}", which react.props also declares`,
          )
        }
      }
    }
  })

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

/** The shape problem of a declaration, or undefined when it has `families`. */
function shapeMessage(declaration) {
  if (!isMapping(declaration)) return 'must be a mapping with "families"'
  if (declaration.families === undefined) return 'missing "families"'
  if (!isMapping(declaration.families)) {
    return '"families" must be a mapping of family ids'
  }
  return undefined
}

/** Checks a region's optional `widths`: a list of unrepeated run widths. */
function widthsProblems(label, widths, add) {
  if (widths === undefined) return
  if (!is(z.array(z.number()).min(1), widths)) {
    add(`${label}: "widths" must be a non-empty list of viewport widths`)
    return
  }
  const seen = new Set()
  for (const width of widths) {
    if (!REGION_WIDTHS.includes(width)) {
      add(
        `${label}: "widths" names ${width}, which is not one of ${REGION_WIDTHS.join(' and ')}`,
      )
    } else if (seen.has(width)) {
      add(`${label}: "widths" repeats ${width}`)
    }
    seen.add(width)
  }
}

/** The shape of `states` and `regions`; returns the ids each list declares. */
function areaProblems(declaration, add) {
  const stateIds = new Set()
  const regionIds = new Set()
  const seen = new Set()
  for (const key of ['states', 'regions']) {
    const entries = declaration[key]
    if (entries === undefined) continue
    if (!Array.isArray(entries)) {
      add(`accessibility: "${key}" must be a list`)
      continue
    }
    for (const entry of entries) {
      if (!isMapping(entry)) {
        add(`accessibility: each entry of "${key}" must be a mapping`)
        continue
      }
      const { id } = entry
      const rest = Object.fromEntries(
        Object.entries(entry).filter(
          ([key]) => !['id', 'fixture', 'selector'].includes(key),
        ),
      )
      const label = `accessibility: ${key === 'states' ? 'state' : 'region'} "${id}"`
      for (const extra of Object.keys(rest)) {
        if (key === 'regions' && REGION_KEYS.includes(extra)) continue
        add(`${label}: unknown key "${extra}"`)
      }
      if (key === 'regions') {
        if (rest.pseudo !== undefined && !is(pseudoSchema, rest.pseudo)) {
          add(`${label}: "pseudo" must be "before" or "after"`)
        }
        if (rest.inset !== undefined && !is(finiteNumber, rest.inset)) {
          add(`${label}: "inset" must be a finite number of px`)
        }
        if (rest.hide !== undefined && !is(hideSchema, rest.hide)) {
          add(`${label}: "hide" must be "element", "image" or "outline"`)
        }
        widthsProblems(label, rest.widths, add)
      }
      if (typeof id === 'string')
        (key === 'states' ? stateIds : regionIds).add(id)
      if (!is(kebab, id)) {
        add(`${label}: the id must be kebab-case`)
        continue
      }
      if (seen.has(id)) add(`${label}: duplicate id`)
      seen.add(id)
    }
  }
  return { stateIds, regionIds }
}

/** The `field-boundary` shape and the rule that a family must measure it. */
function fieldBoundaryProblems(declaration, add) {
  const selector = declaration['field-boundary']
  if (selector === undefined) return
  const label = 'accessibility: "field-boundary"'
  if (!isText(selector)) {
    add(`${label} must be a non-empty selector`)
    return
  }
  const families = declaration.families
  const claimed = ['non-text-contrast', 'forced-colours'].some(
    (id) =>
      isMapping(families?.[id]) && families[id]['not-applicable'] === undefined,
  )
  if (!claimed) {
    add(`${label} is never measured: claim non-text-contrast or forced-colours`)
  }
}

/** Checks a family's `regions` and `distinct` lists against the declared regions. */
function listProblems(where, entry, regionIds, add) {
  const regions = entry.regions
  if (regions !== undefined) {
    if (!is(z.array(text).min(1), regions)) {
      add(`${where}: "regions" must be a non-empty list of region ids`)
    } else {
      const seen = new Set()
      for (const id of regions) {
        if (seen.has(id)) add(`${where}: "regions" repeats "${id}"`)
        seen.add(id)
        if (!regionIds.has(id)) {
          add(
            `${where}: "regions" names "${id}", which is not a declared region`,
          )
        }
      }
    }
  }
  const groups = entry.distinct
  if (groups === undefined) return
  if (!Array.isArray(groups) || groups.length === 0) {
    add(`${where}: "distinct" must be a non-empty list of groups`)
    return
  }
  for (const group of groups) {
    if (
      !is(z.array(text).min(2), group) ||
      new Set(group).size !== group.length
    ) {
      add(
        `${where}: each "distinct" group must list at least two different region ids`,
      )
      continue
    }
    for (const id of group.filter((name) => !regionIds.has(name))) {
      add(`${where}: "distinct" names "${id}", which is not a declared region`)
    }
  }
}

/** Checks the keys a family adds to `cases`. */
function extraProblems(where, id, entry, cases, regionIds, add) {
  const order = entry['focus-order']
  if (order !== undefined) {
    if (!isMapping(order)) {
      add(`${where}: "focus-order" must map cases to selector lists`)
    } else {
      for (const [name, selectors] of Object.entries(order)) {
        if (!cases.includes(name)) {
          add(
            `${where}: "focus-order" names "${name}", which is not in the family's cases`,
          )
        }
        if (!is(z.array(text).min(1), selectors)) {
          add(
            `${where}: "focus-order" for "${name}" must be a non-empty list of selectors`,
          )
        }
      }
    }
  }
  listProblems(where, entry, regionIds, add)
  if (id !== 'colour-alone') return
  const cues = entry.cues
  if (!isMapping(cues)) {
    add(`${where}: ${CUES_NEEDED}`)
    return
  }
  for (const name of cases) {
    if (!isText(cues[name])) add(`${where}: ${cueMissing(name)}`)
  }
  for (const name of Object.keys(cues)) {
    if (!cases.includes(name)) add(`${where}: ${cueStray(name)}`)
  }
}

/** Checks one family entry. */
function familyProblems(where, id, entry, slug, regionIds, add) {
  if (!isMapping(entry)) {
    add(`${where}: ${ENTRY_SHAPE}`)
    return
  }
  const notApplicable = entry['not-applicable']
  if (notApplicable !== undefined) {
    if (entry.cases !== undefined)
      add(`${where}: has both "cases" and "not-applicable"`)
    if (id === 'reflow') add(`${where}: ${REFLOW_NOT_APPLICABLE}`)
    else if (!isText(notApplicable)) add(`${where}: ${REASON_NEEDED}`)
    for (const key of Object.keys(entry)) {
      if (key !== 'not-applicable' && key !== 'cases') {
        add(`${where}: unknown key "${key}"`)
      }
    }
    return
  }
  const allowed = ['cases', ...(FAMILY_KEYS[id] ?? [])]
  for (const key of Object.keys(entry)) {
    if (!allowed.includes(key)) add(`${where}: unknown key "${key}"`)
  }
  const { cases } = entry
  if (!Array.isArray(cases) || cases.length === 0) {
    add(`${where}: ${CASES_NEEDED}`)
    return
  }
  // A case that names no fixture or state is the claims check's: it reads the
  // fixtures. A case that is not text cannot name one.
  for (const name of cases) {
    if (typeof name !== 'string') add(`${where}: ${caseMessage(slug, name)}`)
  }
  extraProblems(where, id, entry, cases, regionIds, add)
}

/** The full accessibility rules. */
function fullProblems(declaration, kind, slug, add) {
  if (kind !== 'static') {
    add(
      `accessibility: only a static page may declare accessibility claims; this page is "${kind}"`,
    )
    return
  }
  if (!isMapping(declaration)) {
    add(`accessibility: ${shapeMessage(declaration)}`)
    return
  }
  for (const key of Object.keys(declaration)) {
    if (!DECLARATION_KEYS.includes(key)) {
      add(`accessibility: unknown key "${key}"`)
    }
  }
  const { regionIds } = areaProblems(declaration, add)
  fieldBoundaryProblems(declaration, add)
  const shape = shapeMessage(declaration)
  if (shape) {
    add(`accessibility: ${shape}`)
    return
  }
  const { families } = declaration
  for (const id of Object.keys(families)) {
    if (!FAMILY_IDS.includes(id)) {
      add(
        `accessibility: unknown family "${id}"; the families are ${FAMILY_IDS.join(', ')}`,
      )
    }
  }
  for (const id of FAMILY_IDS) {
    if (families[id] === undefined) {
      add(
        `accessibility: family "${id}" is neither claimed nor marked not applicable`,
      )
      continue
    }
    familyProblems(
      `accessibility family "${id}"`,
      id,
      families[id],
      slug,
      regionIds,
      add,
    )
  }
}

/**
 * The render depth: only what keeps the component docs render from crashing.
 * It reports the shape of `families` and, for each family in order, the first
 * problem of its entry that the render would crash on.
 */
function renderProblems(declaration, slug, add) {
  const shape = shapeMessage(declaration)
  if (shape) {
    add(`accessibility: ${shape}`)
    return
  }
  for (const { id } of FAMILIES) {
    const entry = declaration.families[id]
    if (entry === undefined) continue
    const message = renderEntryMessage(id, entry, slug)
    if (message) add(`accessibility family "${id}": ${message}`)
  }
}

function renderEntryMessage(id, entry, slug) {
  if (!isMapping(entry)) return undefined
  const notApplicable = entry['not-applicable']
  if (notApplicable !== undefined && typeof notApplicable !== 'string') {
    return id === 'reflow' ? REFLOW_NOT_APPLICABLE : REASON_NEEDED
  }
  const { cases } = entry
  if (!cases) return undefined
  if (!Array.isArray(cases)) return CASES_NEEDED
  const bad = cases.find((name) => typeof name !== 'string')
  if (bad !== undefined) return caseMessage(slug, bad)
  if (id !== 'colour-alone' || !entry.cues) return undefined
  for (const [name, cue] of Object.entries(entry.cues)) {
    if (typeof cue !== 'string') {
      return cases.includes(name) ? cueMissing(name) : cueStray(name)
    }
  }
  return undefined
}

const accessibilitySchema = (slug, depth) =>
  part((data, add) => {
    const declaration = data.accessibility
    if (declaration === undefined) return
    if (depth === 'render') renderProblems(declaration, slug, add)
    else fullProblems(declaration, data.kind, slug, add)
  })

// ---------------------------------------------------------------------------
// The checks

/**
 * The problems of the variants part: the shape of each axis and value and the
 * form of the styles bindings.
 */
export const variantProblems = (page) =>
  problemsOf(variantsSchema, page.data, fileOf(page))

/**
 * The problems of the React declaration, and of the React binding of each
 * variant value. `required` is true for a page the React package covers.
 */
export const reactProblems = (page, { required = false } = {}) =>
  problemsOf(reactSchema(required), page.data, fileOf(page))

/**
 * The problems of the accessibility declaration that one page record decides.
 * `depth: 'render'` reports only what keeps the component docs render from
 * crashing; the default reports every rule. Rules that read the fixtures or
 * the page's history belong to the claims check.
 */
export const accessibilityProblems = (page, { depth = 'full' } = {}) =>
  problemsOf(accessibilitySchema(page.slug, depth), page.data, fileOf(page))

/** Every problem of a page's declaration: its fields, then each part. */
export function declarationProblems(page) {
  const file = fileOf(page)
  return [
    ...problemsOf(fieldsSchema(page.slug), page.data, file),
    ...(page.data?.kind === 'static'
      ? problemsOf(reactSchema(false), page.data, file)
      : []),
    ...accessibilityProblems(page),
    ...problemsOf(guaranteesSchema, page.data, file),
    ...variantProblems(page),
  ]
}
