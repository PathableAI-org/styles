/**
 * The accessibility claim declaration: the `accessibility` front matter field
 * every static component page declares. Declaring it enrolls the component.
 * This module owns the closed list of families, the rules a declaration must
 * satisfy and the comparison of two revisions of the pages, so the component
 * page check and the claims runner read one source.
 */

import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'

import { JSDOM } from 'jsdom'
import { parse } from 'yaml'

import { fixturesRoot as defaultFixturesRoot } from './folders.mjs'
import { TEXT_ENTRY_FIELD } from './claims-visual.mjs'

/** The closed family list: id, name and the criteria each traces to. */
export const FAMILIES = [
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
]

const FAMILY_IDS = FAMILIES.map((family) => family.id)
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u
/** The keys a claimed family may add to `cases`, by family id. */
const FAMILY_KEYS = {
  keyboard: ['focus-order'],
  'colour-alone': ['cues', 'distinct'],
  'non-text-contrast': ['regions'],
  'forced-colours': ['regions', 'distinct'],
}
/** The keys a region adds to those of a state. */
const REGION_KEYS = ['pseudo', 'inset', 'hide', 'widths']
/** The viewport widths (px) the region families run at; `widths` lists these. */
export const REGION_WIDTHS = [1280, 375]

const isMapping = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
const isText = (value) => typeof value === 'string' && value.trim() !== ''

/**
 * The shape problem of a declaration's `families` (the message after
 * `accessibility: `), or undefined when it is a mapping with a mapping of
 * `families`. The component docs render reports the same wording.
 */
export function familiesShapeError(declaration) {
  if (!isMapping(declaration)) return 'must be a mapping with "families"'
  if (declaration.families === undefined) return 'missing "families"'
  if (!isMapping(declaration.families)) {
    return '"families" must be a mapping of family ids'
  }
  return undefined
}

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

/**
 * The first problem in a family entry that makes the component docs render
 * crash, as the validator words it (the message after `<where>: `), or
 * undefined. It reports only the shapes the render would crash on; every
 * other rule stays with `declarationErrors`. `slug` is the page's slug.
 */
export function familyRenderError(id, entry, slug) {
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

/** Whether the page declares accessibility claims, which enrolls it. */
export const enrolled = (page) => page.data?.accessibility !== undefined

/** The fixture names (file names without `.html`) of a component folder. */
function fixtureNames(root, slug) {
  const dir = join(root, slug)
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((file) => file.endsWith('.html'))
    .map((file) => basename(file, '.html'))
    .sort()
}

/**
 * Checks the `states` and `regions` lists; returns the ids of the states and,
 * for each state and region that is valid, its fixture and element.
 */
function checkAreas(where, declaration, context, errors) {
  const { slug, names, document } = context
  const stateIds = new Set()
  const regionIds = new Set()
  const states = new Map()
  const regions = new Map()
  const seen = new Set()
  for (const key of ['states', 'regions']) {
    const entries = declaration[key]
    if (entries === undefined) continue
    if (!Array.isArray(entries)) {
      errors.push(`${where}: "${key}" must be a list`)
      continue
    }
    for (const entry of entries) {
      if (!isMapping(entry)) {
        errors.push(`${where}: each entry of "${key}" must be a mapping`)
        continue
      }
      const { id, fixture, selector, ...rest } = entry
      const label = `${key === 'states' ? 'state' : 'region'} "${id}"`
      for (const extra of Object.keys(rest)) {
        if (key === 'regions' && REGION_KEYS.includes(extra)) continue
        errors.push(`${where}: ${label}: unknown key "${extra}"`)
      }
      let widthsOk = false
      if (key === 'regions') {
        if (!['before', 'after', undefined].includes(rest.pseudo)) {
          errors.push(
            `${where}: ${label}: "pseudo" must be "before" or "after"`,
          )
        }
        if (
          rest.inset !== undefined &&
          !(typeof rest.inset === 'number' && Number.isFinite(rest.inset))
        ) {
          errors.push(
            `${where}: ${label}: "inset" must be a finite number of px`,
          )
        }
        if (!['element', 'image', 'outline', undefined].includes(rest.hide)) {
          errors.push(
            `${where}: ${label}: "hide" must be "element", "image" or "outline"`,
          )
        }
        widthsOk = checkWidths(where, label, rest.widths, errors)
      }
      if (typeof id === 'string')
        (key === 'states' ? stateIds : regionIds).add(id)
      if (typeof id !== 'string' || !KEBAB.test(id)) {
        errors.push(`${where}: ${label}: the id must be kebab-case`)
        continue
      }
      if (seen.has(id)) errors.push(`${where}: ${label}: duplicate id`)
      seen.add(id)
      if (names.includes(id)) {
        errors.push(
          `${where}: ${label}: the id equals the fixture name "${id}"`,
        )
      }
      if (typeof fixture !== 'string' || !names.includes(fixture)) {
        errors.push(
          `${where}: ${label}: fixtures/${slug}/${fixture}.html does not exist`,
        )
        continue
      }
      if (!isText(selector)) {
        errors.push(`${where}: ${label}: needs a non-empty "selector"`)
        continue
      }
      let found
      try {
        found = document(fixture).querySelectorAll(selector)
      } catch {
        errors.push(
          `${where}: ${label}: selector "${selector}" is not a valid selector`,
        )
        continue
      }
      if (found.length !== 1) {
        errors.push(
          `${where}: ${label}: selector "${selector}" must match exactly one element in fixtures/${slug}/${fixture}.html; it matches ${found.length}`,
        )
        continue
      }
      const known = key === 'states' ? states : regions
      known.set(id, {
        fixture,
        element: found[0],
        ...(widthsOk && rest.widths ? { widths: rest.widths } : {}),
      })
    }
  }
  return { stateIds, regionIds, states, regions }
}

/** Whether a case is a declared state that failed its own checks. */
const brokenState = (name, context) =>
  context.stateIds.has(name) && !context.states.has(name)

/** Whether a case measures a region: its fixture, or a state holding it. */
function measures(name, region, context) {
  if (brokenState(name, context)) return true
  const state = context.states.get(name)
  if (!state) return name === region.fixture
  return (
    state.fixture === region.fixture && state.element.contains(region.element)
  )
}

/** Checks a region's optional `widths`: a list of unrepeated run widths. */
function checkWidths(where, label, widths, errors) {
  if (widths === undefined) return true
  if (
    !Array.isArray(widths) ||
    widths.length === 0 ||
    !widths.every((width) => typeof width === 'number')
  ) {
    errors.push(
      `${where}: ${label}: "widths" must be a non-empty list of viewport widths`,
    )
    return false
  }
  let valid = true
  const seen = new Set()
  for (const width of widths) {
    if (!REGION_WIDTHS.includes(width)) {
      errors.push(
        `${where}: ${label}: "widths" names ${width}, which is not one of ${REGION_WIDTHS.join(' and ')}`,
      )
    } else if (seen.has(width)) {
      errors.push(`${where}: ${label}: "widths" repeats ${width}`)
    }
    if (!REGION_WIDTHS.includes(width) || seen.has(width)) valid = false
    seen.add(width)
  }
  return valid
}

/** Checks a family's `regions`: declared, unrepeated and measured. */
function checkRegionList(where, entry, cases, context, errors) {
  const list = entry.regions
  if (list === undefined) return
  if (!Array.isArray(list) || list.length === 0 || !list.every(isText)) {
    errors.push(`${where}: "regions" must be a non-empty list of region ids`)
    return
  }
  const seen = new Set()
  for (const id of list) {
    if (seen.has(id)) errors.push(`${where}: "regions" repeats "${id}"`)
    seen.add(id)
    const region = context.regions.get(id)
    if (!context.regionIds.has(id)) {
      errors.push(
        `${where}: "regions" names "${id}", which is not a declared region`,
      )
    } else if (!region) {
      // Declared but invalid: its own error already says why.
    } else if (!cases.some((name) => measures(name, region, context))) {
      errors.push(
        `${where}: region "${id}" is never measured: no case of the family is the fixture "${region.fixture}" or a state whose element is or contains the region's element`,
      )
    }
  }
}

/** Whether some run width is drawn by every region (no list means all). */
const shareWidth = (lists) =>
  REGION_WIDTHS.some((width) =>
    lists.every((list) => !list || list.includes(width)),
  )

/** Checks a family's `distinct` groups; returns the valid groups. */
function checkDistinct(where, entry, context, errors) {
  const groups = entry.distinct
  if (groups === undefined) return []
  if (!Array.isArray(groups) || groups.length === 0) {
    errors.push(`${where}: "distinct" must be a non-empty list of groups`)
    return []
  }
  const valid = []
  for (const group of groups) {
    if (
      !Array.isArray(group) ||
      group.length < 2 ||
      !group.every(isText) ||
      new Set(group).size !== group.length
    ) {
      errors.push(
        `${where}: each "distinct" group must list at least two different region ids`,
      )
      continue
    }
    const undeclared = group.filter((id) => !context.regionIds.has(id))
    for (const id of undeclared) {
      errors.push(
        `${where}: "distinct" names "${id}", which is not a declared region`,
      )
    }
    if (group.every((id) => context.regions.has(id))) {
      if (!shareWidth(group.map((id) => context.regions.get(id).widths))) {
        errors.push(
          `${where}: each "distinct" group must be drawn at a common width; its regions share no width (${group.map((id) => `"${id}"`).join(', ')})`,
        )
      } else valid.push(group)
    }
  }
  return valid
}

/** Whether a "distinct" group holds a region that stands for the case. */
function covers(groups, name, context, width) {
  const state = context.states.get(name)
  const fixture = state?.fixture ?? name
  return groups.some(
    (group) =>
      group.every((id) => {
        const { widths } = context.regions.get(id)
        return !widths || widths.includes(width)
      }) &&
      group.some((id) => {
        const region = context.regions.get(id)
        if (region.fixture !== fixture) return false
        return state ? state.element.contains(region.element) : true
      }),
  )
}

/** Checks the keys a family adds to `cases`. */
function checkExtras(where, id, entry, cases, context, errors) {
  const order = entry['focus-order']
  if (order !== undefined) {
    if (!isMapping(order)) {
      errors.push(`${where}: "focus-order" must map cases to selector lists`)
    } else {
      for (const [name, selectors] of Object.entries(order)) {
        if (!cases.includes(name)) {
          errors.push(
            `${where}: "focus-order" names "${name}", which is not in the family's cases`,
          )
        }
        if (
          !Array.isArray(selectors) ||
          selectors.length === 0 ||
          !selectors.every(isText)
        ) {
          errors.push(
            `${where}: "focus-order" for "${name}" must be a non-empty list of selectors`,
          )
        }
      }
    }
  }
  checkRegionList(where, entry, cases, context, errors)
  const groups = checkDistinct(where, entry, context, errors)
  if (id === 'colour-alone' || id === 'forced-colours') {
    const needing = (
      id === 'colour-alone'
        ? cases
        : cases.filter((name) => context.stateIds.has(name))
    ).filter((name) => !brokenState(name, context))
    if (entry.distinct === undefined && needing.length > 0) {
      errors.push(
        id === 'colour-alone'
          ? `${where}: a claimed colour-alone family needs "distinct"`
          : `${where}: a claimed forced-colours family with a declared state needs "distinct"`,
      )
    } else if (
      Array.isArray(entry.distinct) &&
      groups.length > 0 &&
      groups.length === entry.distinct.length
    ) {
      for (const name of needing) {
        const missing = REGION_WIDTHS.filter(
          (width) => !covers(groups, name, context, width),
        )
        if (missing.length === 0) continue
        const detail = `no group holds a region of its fixture${context.states.has(name) ? " inside the state's element" : ''}`
        errors.push(
          missing.length === REGION_WIDTHS.length
            ? `${where}: case "${name}" is not covered by any "distinct" group: ${detail}`
            : `${where}: case "${name}" is not covered by any "distinct" group at ${missing.join(' and ')} px: ${detail}, drawn at that width`,
        )
      }
    }
  }
  if (id !== 'colour-alone') return
  const cues = entry.cues
  if (!isMapping(cues)) {
    errors.push(`${where}: ${CUES_NEEDED}`)
    return
  }
  for (const name of cases) {
    if (!isText(cues[name])) {
      errors.push(`${where}: ${cueMissing(name)}`)
    }
  }
  for (const name of Object.keys(cues)) {
    if (!cases.includes(name)) {
      errors.push(`${where}: ${cueStray(name)}`)
    }
  }
}

/** Checks `field-boundary`: a selector for an element drawn around a field. */
function checkFieldBoundary(where, declaration, context, errors) {
  const selector = declaration['field-boundary']
  if (selector === undefined) return
  const label = `${where}: "field-boundary"`
  if (!isText(selector)) {
    errors.push(`${label} must be a non-empty selector`)
    return
  }
  const { slug, names, document } = context
  try {
    new JSDOM('').window.document.querySelector(selector)
  } catch {
    errors.push(`${label}: "${selector}" is not a valid selector`)
    return
  }
  // As the runner: the nearest match counts, and only inside the fixture's
  // own markup (the runner's fixture root holds the body's content).
  const inside = (el) => el && !['HTML', 'BODY'].includes(el.tagName)
  const around = names.some((name) =>
    [...document(name).querySelectorAll(TEXT_ENTRY_FIELD)].some((field) =>
      inside(field.parentElement?.closest(selector)),
    ),
  )
  if (!around) {
    errors.push(
      `${label} matches no element around a field in fixtures/${slug}/`,
    )
  }
  const families = declaration.families
  const claimed = ['non-text-contrast', 'forced-colours'].some(
    (id) =>
      isMapping(families?.[id]) && families[id]['not-applicable'] === undefined,
  )
  if (!claimed) {
    errors.push(
      `${label} is never measured: claim non-text-contrast or forced-colours`,
    )
  }
}

/** Checks one family entry. */
function checkFamily(where, id, entry, context, errors) {
  if (!isMapping(entry)) {
    errors.push(`${where}: ${ENTRY_SHAPE}`)
    return
  }
  const notApplicable = entry['not-applicable']
  if (notApplicable !== undefined) {
    if (entry.cases !== undefined) {
      errors.push(`${where}: has both "cases" and "not-applicable"`)
    }
    if (id === 'reflow') {
      errors.push(`${where}: ${REFLOW_NOT_APPLICABLE}`)
    } else if (!isText(notApplicable)) {
      errors.push(`${where}: ${REASON_NEEDED}`)
    }
    for (const key of Object.keys(entry)) {
      if (key !== 'not-applicable' && key !== 'cases') {
        errors.push(`${where}: unknown key "${key}"`)
      }
    }
    return
  }
  const allowed = ['cases', ...(FAMILY_KEYS[id] ?? [])]
  for (const key of Object.keys(entry)) {
    if (!allowed.includes(key)) {
      errors.push(`${where}: unknown key "${key}"`)
    }
  }
  const { cases } = entry
  if (!Array.isArray(cases) || cases.length === 0) {
    errors.push(`${where}: ${CASES_NEEDED}`)
    return
  }
  for (const name of cases) {
    if (!context.names.includes(name) && !context.stateIds.has(name)) {
      errors.push(`${where}: ${caseMessage(context.slug, name)}`)
    }
  }
  checkExtras(where, id, entry, cases, context, errors)
}

/**
 * One error per static page with no `accessibility` field, naming the page
 * file. The claims runner and the component page check (`main()`) both call
 * this, over source pages.
 */
export function missingDeclarations(pages) {
  return pages
    .filter(
      (page) =>
        page.data?.kind === 'static' && page.data.accessibility === undefined,
    )
    .map(
      (page) =>
        `${page.file ?? `${page.slug}.md`}: a static page must declare its accessibility claims in an "accessibility" field; a new static page enrolls when it is added`,
    )
}

/**
 * Every rule a page's accessibility declaration breaks, as messages that name
 * the page file and the family or state. `page` is `{ slug, data }`; fixtures
 * are read from `<fixturesRoot>/<slug>/*.html`.
 */
export function declarationErrors(
  page,
  { fixturesRoot = defaultFixturesRoot } = {},
) {
  const declaration = page.data?.accessibility
  if (declaration === undefined) return []
  const file = page.file ?? `${page.slug}.md`
  const where = `${file}: accessibility`
  const errors = []
  if (page.data.kind !== 'static') {
    return [
      `${where}: only a static page may declare accessibility claims; this page is "${page.data.kind}"`,
    ]
  }
  if (!isMapping(declaration)) {
    return [`${where}: ${familiesShapeError(declaration)}`]
  }
  for (const key of Object.keys(declaration)) {
    if (!['states', 'regions', 'families', 'field-boundary'].includes(key)) {
      errors.push(`${where}: unknown key "${key}"`)
    }
  }
  const names = fixtureNames(fixturesRoot, page.slug)
  const documents = new Map()
  const document = (fixture) => {
    if (!documents.has(fixture)) {
      documents.set(
        fixture,
        new JSDOM(
          readFileSync(
            join(fixturesRoot, page.slug, `${fixture}.html`),
            'utf8',
          ),
        ).window.document,
      )
    }
    return documents.get(fixture)
  }
  const { stateIds, regionIds, states, regions } = checkAreas(
    where,
    declaration,
    { slug: page.slug, names, document },
    errors,
  )

  checkFieldBoundary(
    where,
    declaration,
    { slug: page.slug, names, document },
    errors,
  )

  const shape = familiesShapeError(declaration)
  if (shape) {
    errors.push(`${where}: ${shape}`)
    return errors
  }
  const { families } = declaration
  for (const id of Object.keys(families)) {
    if (!FAMILY_IDS.includes(id)) {
      errors.push(
        `${where}: unknown family "${id}"; the families are ${FAMILY_IDS.join(', ')}`,
      )
    }
  }
  for (const id of FAMILY_IDS) {
    if (families[id] === undefined) {
      errors.push(
        `${where}: family "${id}" is neither claimed nor marked not applicable`,
      )
      continue
    }
    checkFamily(
      `${where} family "${id}"`,
      id,
      families[id],
      { slug: page.slug, names, stateIds, regionIds, states, regions },
      errors,
    )
  }
  return errors
}

/**
 * Reads the front matter of a page's Markdown as `{ data }` when it is a YAML
 * mapping, or `{ problem }` saying why it is missing or not a mapping. Throws
 * the YAML parser's error when the front matter is not valid YAML.
 */
function readFrontMatter(markdown) {
  const match = markdown
    .replace(/\r\n?/gu, '\n')
    .match(/^---\n([\s\S]*?)\n---\n/u)
  if (!match) {
    return { problem: 'front matter is missing or not closed by a "---" line' }
  }
  const data = parse(match[1])
  return isMapping(data)
    ? { data }
    : { problem: 'front matter is not a YAML mapping' }
}

/** The front matter as `{ data }` or `{ problem }`, never throwing. */
function frontMatterOrProblem(markdown) {
  try {
    return readFrontMatter(markdown)
  } catch (error) {
    return { problem: `front matter is not valid YAML: ${error.message}` }
  }
}

/**
 * The pages of a components directory as `{ file, slug, data }`. Throws one
 * error naming every page whose front matter cannot be read.
 */
export function readPages(componentsDir) {
  const problems = []
  const pages = []
  for (const file of readdirSync(componentsDir).sort()) {
    if (!file.endsWith('.md')) continue
    const markdown = readFileSync(join(componentsDir, file), 'utf8')
    const { data, problem } = frontMatterOrProblem(markdown)
    if (problem) problems.push(`${file}: ${problem}`)
    else pages.push({ file, slug: basename(file, '.md'), data })
  }
  if (problems.length > 0) {
    throw new Error(
      `Cannot read the front matter of ${problems.length} component page${problems.length === 1 ? '' : 's'}:\n${problems.map((line) => `  ${line}`).join('\n')}`,
    )
  }
  return pages
}

/**
 * The pages as `ref` has them (git ls-tree and git show), like readPages, but
 * a base page whose front matter is missing or not a mapping is skipped, not
 * an error; front matter that is not valid YAML still throws.
 */
export function pagesAtRef(ref, repoRoot) {
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: repoRoot,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    })
  const pagesTree = git('ls-tree', '--name-only', ref, 'components/pages/')
    .split('\n')
    .filter(Boolean)
  // Temporary, until the old layout is out of every base: a ref without
  // components/pages/ keeps its pages directly in components/, beside files
  // that are not pages. Removed with the legacy rule by the milestone
  // "Component pages as their own workspace" (issue #1120).
  const legacyNotPages = new Set(['README.md', 'index.md', 'entry-point.md'])
  const paths =
    pagesTree.length > 0
      ? pagesTree
      : git('ls-tree', '--name-only', ref, 'components/')
          .split('\n')
          .filter((path) => !legacyNotPages.has(basename(path)))
  return paths
    .filter((path) => path.endsWith('.md'))
    .sort()
    .flatMap((path) => {
      const { data } = readFrontMatter(git('show', `${ref}:${path}`))
      const file = basename(path)
      return data ? [{ file, slug: basename(file, '.md'), data }] : []
    })
}

/** The ids of the families a page claims (those with `cases`). */
const claimedFamilies = (page) =>
  Object.entries(page?.data?.accessibility?.families ?? {})
    .filter(([, entry]) => isMapping(entry) && entry.cases !== undefined)
    .map(([id]) => id)

/**
 * The declarations that base had and head lost: a page or its declaration
 * removed, or a family claimed on base that head does not claim.
 */
export function removedDeclarations(basePages, headPages) {
  const errors = []
  for (const base of basePages) {
    if (!enrolled(base)) continue
    const head = headPages.find((page) => page.slug === base.slug)
    if (!head || !enrolled(head)) {
      errors.push(
        `${base.file}: the accessibility declaration was removed${head ? '' : ' with the page'}; a declaration cannot be taken back`,
      )
      continue
    }
    const kept = new Set(claimedFamilies(head))
    for (const id of claimedFamilies(base)) {
      if (!kept.has(id)) {
        errors.push(
          `${base.file}: accessibility family "${id}" was claimed on the base and is not claimed now (removed or marked not applicable)`,
        )
      }
    }
  }
  return errors
}
