/**
 * The accessibility claim declaration: the `accessibility` front matter field
 * every static component page declares. Declaring it enrolls the component.
 * The shape rules and the closed list of families are the page declaration
 * schema's, in `@pathableai/component-pages`. This module keeps the rules that
 * read the fixtures and the comparison of two revisions of the pages, so the
 * component page check and the claims runner read one source.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'

import {
  FAMILY_IDS,
  REGION_WIDTHS,
  accessibilityProblems,
} from '@pathableai/component-pages'
import { JSDOM } from 'jsdom'

import { fixturesRoot as defaultFixturesRoot } from './folders.mjs'
import { TEXT_ENTRY_FIELD } from './claims-visual.mjs'

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u

const isMapping = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
const isText = (value) => typeof value === 'string' && value.trim() !== ''

/** Whether `widths` is a list the schema accepts: no problem to report. */
const validWidths = (widths) =>
  Array.isArray(widths) &&
  widths.length > 0 &&
  new Set(widths).size === widths.length &&
  widths.every((width) => REGION_WIDTHS.includes(width))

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
 * Checks the fixture rules of the `states` and `regions` lists (the schema
 * has their shape); returns the ids of the states and, for each state and
 * region that is valid, its fixture and element.
 */
function checkAreas(where, declaration, context, errors) {
  const { slug, names, document } = context
  const stateIds = new Set()
  const states = new Map()
  const regions = new Map()
  for (const key of ['states', 'regions']) {
    const entries = declaration[key]
    if (!Array.isArray(entries)) continue
    for (const entry of entries) {
      if (!isMapping(entry)) continue
      const { id, fixture, selector, widths } = entry
      const label = `${key === 'states' ? 'state' : 'region'} "${id}"`
      if (key === 'states' && typeof id === 'string') stateIds.add(id)
      // An id that is not kebab-case is the schema's problem alone.
      if (typeof id !== 'string' || !KEBAB.test(id)) continue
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
      ;(key === 'states' ? states : regions).set(id, {
        fixture,
        element: found[0],
        ...(key === 'regions' && validWidths(widths) ? { widths } : {}),
      })
    }
  }
  return { stateIds, states, regions }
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

/** Checks a family's `regions`: every declared one is measured by a case. */
function checkRegionList(where, entry, cases, context, errors) {
  const list = entry.regions
  if (!Array.isArray(list)) return
  const seen = new Set()
  for (const id of list) {
    if (seen.has(id)) continue
    seen.add(id)
    const region = context.regions.get(id)
    // Not declared or invalid: the schema or the area check says why.
    if (region && !cases.some((name) => measures(name, region, context))) {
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

/**
 * Checks a family's `distinct` groups against the regions' widths; returns
 * the groups the schema accepts whose regions are all valid and share a width.
 */
function checkDistinct(where, entry, context, errors) {
  const groups = entry.distinct
  if (!Array.isArray(groups)) return []
  const valid = []
  for (const group of groups) {
    if (
      !Array.isArray(group) ||
      group.length < 2 ||
      new Set(group).size !== group.length ||
      !group.every((id) => context.regions.has(id))
    ) {
      continue
    }
    if (!shareWidth(group.map((id) => context.regions.get(id).widths))) {
      errors.push(
        `${where}: each "distinct" group must be drawn at a common width; its regions share no width (${group.map((id) => `"${id}"`).join(', ')})`,
      )
    } else valid.push(group)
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

/** Checks that `distinct` exists where needed and covers the cases it must. */
function checkCoverage(where, id, entry, cases, context, errors) {
  const groups = checkDistinct(where, entry, context, errors)
  if (id !== 'colour-alone' && id !== 'forced-colours') return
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

/** Checks `field-boundary` against the fixtures: a selector for an element drawn around a field. */
function checkFieldBoundary(where, declaration, context, errors) {
  const selector = declaration['field-boundary']
  if (!isText(selector)) return
  const label = `${where}: "field-boundary"`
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
}

/** Checks the fixture rules of one family entry the schema accepts as claimed. */
function checkFamily(where, id, entry, context, errors) {
  if (!isMapping(entry) || entry['not-applicable'] !== undefined) return
  const { cases } = entry
  if (!Array.isArray(cases) || cases.length === 0) return
  for (const name of cases) {
    if (
      typeof name === 'string' &&
      !context.names.includes(name) &&
      !context.stateIds.has(name)
    ) {
      errors.push(
        `${where}: case "${name}" is neither a fixture of ${context.slug} nor a declared state`,
      )
    }
  }
  checkRegionList(where, entry, cases, context, errors)
  checkCoverage(where, id, entry, cases, context, errors)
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
 * the page file and the family or state: the schema's shape rules first, then
 * the rules that read the fixtures. `page` is `{ slug, data }`; fixtures are
 * read from `<fixturesRoot>/<slug>/*.html`.
 */
export function declarationErrors(
  page,
  { fixturesRoot = defaultFixturesRoot } = {},
) {
  const declaration = page.data?.accessibility
  if (declaration === undefined) return []
  const file = page.file ?? `${page.slug}.md`
  const where = `${file}: accessibility`
  const errors = accessibilityProblems(page).map(
    (problem) => `${problem.file}: ${problem.message}`,
  )
  if (page.data.kind !== 'static' || !isMapping(declaration)) return errors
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
  const { stateIds, states, regions } = checkAreas(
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
  if (!isMapping(declaration.families)) return errors
  for (const id of FAMILY_IDS) {
    checkFamily(
      `${where} family "${id}"`,
      id,
      declaration.families[id],
      { slug: page.slug, names, stateIds, states, regions },
      errors,
    )
  }
  return errors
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
