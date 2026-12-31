/**
 * The accessibility claim declaration: the `accessibility` front matter field
 * every static component page declares and an interactive page may declare.
 * Declaring it enrolls the component; an interactive page's claims are checked
 * on its canonical HTML fixtures.
 * The shape rules and the closed list of families are the page declaration
 * schema's, in `@pathableai/component-pages`. This module keeps the rules that
 * read the fixtures and the comparison of two revisions of the pages, so the
 * component page check and the claims runner read one source.
 */

import {
  FAMILY_IDS,
  REGION_WIDTHS,
  accessibilityProblems,
  areaId,
  distinctGroup,
  isComponentPage,
  type Page,
  regionList,
  regionWidths,
} from '@pathableai/component-pages'
import { readFixtures } from '@pathableai/fixtures'
import { JSDOM } from 'jsdom'

/** The text-entry fields the field rule measures: one source for the rule and the declaration check. */
export const TEXT_ENTRY_FIELD =
  'select, textarea, input:not([type=hidden],[type=checkbox],[type=radio],[type=range],[type=button],[type=submit],[type=reset],[type=image],[type=file],[type=color])'

const isMapping = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== ''

/** What the rules read of a page record. */
export interface DeclaringPage {
  readonly slug: string
  readonly file?: string | undefined
  readonly data?: Record<string, unknown> | undefined
}

/** A valid region: its fixture, its element and, when narrowed, its widths. */
interface Area {
  readonly fixture: string
  readonly element: Element
  readonly widths?: ReadonlyArray<number>
}

/** What a family's rules read of the fixtures and the declared areas. */
interface Context {
  readonly slug: string
  readonly names: ReadonlyArray<string>
  readonly stateIds: ReadonlySet<string>
  readonly states: ReadonlyMap<string, Area>
  readonly regions: ReadonlyMap<string, Area>
}

/** What the area and field rules read of the fixtures. */
interface Fixtures {
  readonly slug: string
  readonly names: ReadonlyArray<string>
  readonly document: (fixture: string) => Document
}

/** Whether a JSDOM document decides `selector` is a valid selector. */
const isSelector = (selector: string) => {
  try {
    new JSDOM('').window.document.querySelector(selector)
    return true
  } catch {
    return false
  }
}

/** Whether the page declares accessibility claims, which enrolls it. */
export const enrolled = (page: DeclaringPage): boolean =>
  page.data?.['accessibility'] !== undefined

/** The fixtures of a component folder by name; empty without the folder. */
function folderFixtures(
  root: string | undefined,
  slug: string,
): ReadonlyMap<string, { readonly source: string }> {
  return (
    readFixtures(root).find((record) => record.folder === slug)?.fixtures ??
    new Map()
  )
}

/**
 * Checks the fixture rules of the `states` and `regions` lists (the schema
 * has their shape); returns the ids of the states and, for each state and
 * region that is valid, its fixture and element.
 */
function checkAreas(
  where: string,
  declaration: Record<string, unknown>,
  context: Fixtures,
  errors: Array<string>,
) {
  const { slug, names, document } = context
  const stateIds = new Set<string>()
  const states = new Map<string, Area>()
  const regions = new Map<string, Area>()
  for (const key of ['states', 'regions']) {
    const entries = declaration[key]
    if (!Array.isArray(entries)) continue
    for (const entry of entries) {
      if (!isMapping(entry)) continue
      const { id, fixture, selector, widths } = entry
      const label = `${key === 'states' ? 'state' : 'region'} "${String(id)}"`
      if (key === 'states' && typeof id === 'string') stateIds.add(id)
      // An id that is not kebab-case is the schema's problem alone.
      if (typeof id !== 'string' || !areaId.safeParse(id).success) continue
      if (names.includes(id)) {
        errors.push(
          `${where}: ${label}: the id equals the fixture name "${id}"`,
        )
      }
      if (typeof fixture !== 'string' || !names.includes(fixture)) {
        errors.push(
          `${where}: ${label}: fixtures/${slug}/${String(fixture)}.html does not exist`,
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
        element: found[0] as Element,
        ...(key === 'regions' && regionWidths.safeParse(widths).success
          ? { widths: widths as ReadonlyArray<number> }
          : {}),
      })
    }
  }
  return { stateIds, states, regions }
}

/** Whether a case is a declared state that failed its own checks. */
const brokenState = (name: string, context: Context) =>
  context.stateIds.has(name) && !context.states.has(name)

/** Whether a case measures a region: its fixture, or a state holding it. */
function measures(name: string, region: Area, context: Context) {
  if (brokenState(name, context)) return true
  const state = context.states.get(name)
  if (!state) return name === region.fixture
  return (
    state.fixture === region.fixture && state.element.contains(region.element)
  )
}

/** Checks a family's `regions`: every declared one is measured by a case. */
function checkRegionList(
  where: string,
  entry: Record<string, unknown>,
  cases: ReadonlyArray<string>,
  context: Context,
  errors: Array<string>,
) {
  const list = entry['regions']
  // A list the schema rejects is its problem alone.
  if (!regionList.safeParse(list).success) return
  for (const id of list as ReadonlyArray<string>) {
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
const shareWidth = (lists: ReadonlyArray<ReadonlyArray<number> | undefined>) =>
  REGION_WIDTHS.some((width) =>
    lists.every((list) => !list || list.includes(width)),
  )

/**
 * Checks a family's `distinct` groups against the regions' widths; returns
 * the groups the schema accepts whose regions are all valid and share a width.
 */
function checkDistinct(
  where: string,
  entry: Record<string, unknown>,
  context: Context,
  errors: Array<string>,
) {
  const groups: unknown = entry['distinct']
  if (!Array.isArray(groups)) return []
  const valid: Array<ReadonlyArray<string>> = []
  for (const candidate of groups as ReadonlyArray<unknown>) {
    if (!distinctGroup.safeParse(candidate).success) continue
    const group = candidate as ReadonlyArray<string>
    if (!group.every((id) => context.regions.has(id))) continue
    if (!shareWidth(group.map((id) => context.regions.get(id)?.widths))) {
      errors.push(
        `${where}: each "distinct" group must be drawn at a common width; its regions share no width (${group.map((id) => `"${id}"`).join(', ')})`,
      )
    } else valid.push(group)
  }
  return valid
}

/** Whether a "distinct" group holds a region that stands for the case. */
function covers(
  groups: ReadonlyArray<ReadonlyArray<string>>,
  name: string,
  context: Context,
  width: number,
) {
  const state = context.states.get(name)
  const fixture = state?.fixture ?? name
  return groups.some(
    (group) =>
      group.every((id) => {
        const { widths } = context.regions.get(id) as Area
        return !widths || widths.includes(width)
      }) &&
      group.some((id) => {
        const region = context.regions.get(id) as Area
        if (region.fixture !== fixture) return false
        return state ? state.element.contains(region.element) : true
      }),
  )
}

/** Checks that `distinct` exists where needed and covers the cases it must. */
function checkCoverage(
  where: string,
  id: string,
  entry: Record<string, unknown>,
  cases: ReadonlyArray<string>,
  context: Context,
  errors: Array<string>,
) {
  const groups = checkDistinct(where, entry, context, errors)
  if (id !== 'colour-alone' && id !== 'forced-colours') return
  const needing = (
    id === 'colour-alone'
      ? cases
      : cases.filter((name) => context.stateIds.has(name))
  ).filter((name) => !brokenState(name, context))
  if (entry['distinct'] === undefined && needing.length > 0) {
    errors.push(
      id === 'colour-alone'
        ? `${where}: a claimed colour-alone family needs "distinct"`
        : `${where}: a claimed forced-colours family with a declared state needs "distinct"`,
    )
  } else if (
    Array.isArray(entry['distinct']) &&
    groups.length > 0 &&
    groups.length === entry['distinct'].length
  ) {
    for (const name of needing) {
      const missing: ReadonlyArray<number> = REGION_WIDTHS.filter(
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
function checkFieldBoundary(
  where: string,
  declaration: Record<string, unknown>,
  context: Fixtures,
  errors: Array<string>,
) {
  const selector = declaration['field-boundary']
  if (!isText(selector)) return
  const label = `${where}: "field-boundary"`
  const { slug, names, document } = context
  // A selector the schema found invalid is its problem alone.
  if (!isSelector(selector)) return
  // As the runner: the nearest match counts, and only inside the fixture's
  // own markup (the runner's fixture root holds the body's content).
  const inside = (el: Element | null | undefined) =>
    el && !['HTML', 'BODY'].includes(el.tagName)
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
function checkFamily(
  where: string,
  id: string,
  entry: unknown,
  context: Context,
  errors: Array<string>,
) {
  if (!isMapping(entry) || entry['not-applicable'] !== undefined) return
  const cases = entry['cases']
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
  const named = cases as ReadonlyArray<string>
  checkRegionList(where, entry, named, context, errors)
  checkCoverage(where, id, entry, named, context, errors)
}

/**
 * Every rule a page's accessibility declaration breaks, as messages that name
 * the page file and the family or state: the schema's shape rules first, then
 * the rules that read the fixtures. `page` is `{ slug, data }`; fixtures are
 * read from `fixturesRoot` with the fixtures reader.
 */
export function declarationErrors(
  page: DeclaringPage,
  { fixturesRoot }: { readonly fixturesRoot?: string | undefined } = {},
): Array<string> {
  const declaration = page.data?.['accessibility']
  if (declaration === undefined) return []
  const file = page.file ?? `${page.slug}.md`
  const where = `${file}: accessibility`
  const errors = accessibilityProblems(page as Page, { isSelector }).map(
    (problem) => `${problem.file}: ${problem.message}`,
  )
  if (!isComponentPage(page) || !isMapping(declaration)) {
    return errors
  }
  const fixtures = folderFixtures(fixturesRoot, page.slug)
  const names = [...fixtures.keys()]
  const documents = new Map<string, Document>()
  const document = (fixture: string): Document => {
    if (!documents.has(fixture)) {
      documents.set(
        fixture,
        new JSDOM(fixtures.get(fixture)?.source).window.document,
      )
    }
    return documents.get(fixture) as Document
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
  const families = declaration['families']
  if (!isMapping(families)) return errors
  for (const id of FAMILY_IDS) {
    checkFamily(
      `${where} family "${id}"`,
      id,
      families[id],
      { slug: page.slug, names, stateIds, states, regions },
      errors,
    )
  }
  return errors
}

/** The ids of the families a page claims (those with `cases`). */
const claimedFamilies = (page: DeclaringPage) =>
  Object.entries(
    (
      page.data?.['accessibility'] as
        { readonly families?: Record<string, unknown> } | null | undefined
    )?.families ?? {},
  )
    .filter(([, entry]) => isMapping(entry) && entry['cases'] !== undefined)
    .map(([id]) => id)

/**
 * The declarations that base had and head lost: a page or its declaration
 * removed, or a family claimed on base that head does not claim.
 */
export function removedDeclarations(
  basePages: ReadonlyArray<DeclaringPage>,
  headPages: ReadonlyArray<DeclaringPage>,
): Array<string> {
  const errors: Array<string> = []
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
