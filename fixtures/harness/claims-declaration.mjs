/**
 * The accessibility claim declaration: the optional `accessibility` front
 * matter field of a static component page. Declaring it enrolls the component.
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

/**
 * The closed family list: id, name, the criteria each traces to and whether
 * this repository has a checker for it yet. A claimed family without a checker
 * is reported indeterminate, never a pass.
 */
export const FAMILIES = [
  {
    id: 'text-contrast',
    name: 'Text contrast',
    criteria: 'WCAG 2.2 1.4.3',
    checker: false,
  },
  {
    id: 'non-text-contrast',
    name: 'Non-text contrast',
    criteria: 'WCAG 2.2 1.4.11',
    checker: false,
  },
  {
    id: 'colour-alone',
    name: 'State not shown by colour alone',
    criteria: 'WCAG 2.2 1.4.1',
    checker: false,
  },
  {
    id: 'focus-visible',
    name: 'Focus visible',
    criteria: 'WCAG 2.2 2.4.7, 2.4.11, 1.4.11',
    checker: false,
  },
  {
    id: 'keyboard',
    name: 'Keyboard reach and focus order',
    criteria: 'WCAG 2.2 2.1.1, 2.4.3',
    checker: true,
  },
  {
    id: 'name-role-state',
    name: 'Name, role, state and relationships',
    criteria: 'WCAG 2.2 4.1.2, 1.3.1',
    checker: true,
  },
  {
    id: 'target-size',
    name: 'Target size (24 px)',
    criteria: 'WCAG 2.2 2.5.8',
    checker: true,
  },
  {
    id: 'reflow',
    name: 'Reflow',
    criteria: 'WCAG 2.2 1.4.10',
    checker: true,
  },
  {
    id: 'text-resize',
    name: 'Text resize',
    criteria:
      'WCAG 2.2 1.4.4 and the PathAble criterion of no sideways page scroll at 375 px',
    checker: true,
  },
  {
    id: 'text-spacing',
    name: 'Text spacing',
    criteria: 'WCAG 2.2 1.4.12',
    checker: true,
  },
  {
    id: 'forced-colours',
    name: 'Forced colours',
    criteria: 'PathAble criterion',
    checker: false,
  },
  {
    id: 'reduced-motion',
    name: 'Reduced motion',
    criteria: 'PathAble criterion',
    checker: false,
  },
]

const FAMILY_IDS = FAMILIES.map((family) => family.id)
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u
/** The keys a claimed family may add to `cases`, by family id. */
const FAMILY_KEYS = { keyboard: ['focus-order'], 'colour-alone': ['cues'] }

const isMapping = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
const isText = (value) => typeof value === 'string' && value.trim() !== ''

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

/** Checks the `states` and `regions` lists; returns the ids of the states. */
function checkAreas(where, declaration, context, errors) {
  const { root, slug, names } = context
  const stateIds = new Set()
  const seen = new Set()
  const documents = new Map()
  const document = (fixture) => {
    if (!documents.has(fixture)) {
      documents.set(
        fixture,
        new JSDOM(readFileSync(join(root, slug, `${fixture}.html`), 'utf8'))
          .window.document,
      )
    }
    return documents.get(fixture)
  }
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
        errors.push(`${where}: ${label}: unknown key "${extra}"`)
      }
      if (typeof id === 'string' && key === 'states') stateIds.add(id)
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
      let matches
      try {
        matches = document(fixture).querySelectorAll(selector).length
      } catch {
        errors.push(
          `${where}: ${label}: selector "${selector}" is not a valid selector`,
        )
        continue
      }
      if (matches !== 1) {
        errors.push(
          `${where}: ${label}: selector "${selector}" must match exactly one element in fixtures/${slug}/${fixture}.html; it matches ${matches}`,
        )
      }
    }
  }
  return stateIds
}

/** Checks the keys a family adds to `cases`. */
function checkExtras(where, id, entry, cases, errors) {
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
  if (id !== 'colour-alone') return
  const cues = entry.cues
  if (!isMapping(cues)) {
    errors.push(`${where}: a claimed colour-alone family needs "cues"`)
    return
  }
  for (const name of cases) {
    if (!isText(cues[name])) {
      errors.push(`${where}: "cues" needs a non-empty cue for case "${name}"`)
    }
  }
  for (const name of Object.keys(cues)) {
    if (!cases.includes(name)) {
      errors.push(`${where}: "cues" names "${name}", which is not a case`)
    }
  }
}

/** Checks one family entry. */
function checkFamily(where, id, entry, context, errors) {
  if (!isMapping(entry)) {
    errors.push(`${where}: must be a mapping with "cases" or "not-applicable"`)
    return
  }
  const notApplicable = entry['not-applicable']
  if (notApplicable !== undefined) {
    if (entry.cases !== undefined) {
      errors.push(`${where}: has both "cases" and "not-applicable"`)
    }
    if (id === 'reflow') {
      errors.push(
        `${where}: reflow cannot be marked not applicable: every fixture renders in a page that must not scroll sideways at 320 px, and two-dimensional content scrolls inside its own container, so no reason is accepted`,
      )
    } else if (!isText(notApplicable)) {
      errors.push(`${where}: "not-applicable" needs a non-empty reason`)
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
    errors.push(`${where}: "cases" must be a non-empty list`)
    return
  }
  for (const name of cases) {
    if (!context.names.includes(name) && !context.stateIds.has(name)) {
      errors.push(
        `${where}: case "${name}" is neither a fixture of ${context.slug} nor a declared state`,
      )
    }
  }
  checkExtras(where, id, entry, cases, errors)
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
    return [`${where}: must be a mapping with "families"`]
  }
  for (const key of Object.keys(declaration)) {
    if (!['states', 'regions', 'families'].includes(key)) {
      errors.push(`${where}: unknown key "${key}"`)
    }
  }
  const names = fixtureNames(fixturesRoot, page.slug)
  const stateIds = checkAreas(
    where,
    declaration,
    { root: fixturesRoot, slug: page.slug, names },
    errors,
  )

  const { families } = declaration
  if (families === undefined) {
    errors.push(`${where}: missing "families"`)
    return errors
  }
  if (!isMapping(families)) {
    errors.push(`${where}: "families" must be a mapping of family ids`)
    return errors
  }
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
      { slug: page.slug, names, stateIds },
      errors,
    )
  }
  return errors
}

/** Parses the front matter of a page's Markdown, or undefined without any. */
function frontMatter(markdown) {
  const match = markdown
    .replace(/\r\n?/gu, '\n')
    .match(/^---\n([\s\S]*?)\n---\n/u)
  if (!match) return undefined
  const data = parse(match[1])
  return isMapping(data) ? data : undefined
}

const NOT_PAGES = new Set(['README.md', 'index.md', 'entry-point.md'])

/** The pages of a components directory as `{ file, slug, data }`. */
export function readPages(componentsDir) {
  return readdirSync(componentsDir)
    .filter((file) => file.endsWith('.md') && !NOT_PAGES.has(file))
    .sort()
    .flatMap((file) => {
      const data = frontMatter(readFileSync(join(componentsDir, file), 'utf8'))
      return data ? [{ file, slug: basename(file, '.md'), data }] : []
    })
}

/** The pages as `ref` has them (git ls-tree and git show), like readPages. */
export function pagesAtRef(ref, repoRoot) {
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: repoRoot,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    })
  return git('ls-tree', '--name-only', ref, 'components/')
    .split('\n')
    .filter((path) => path.endsWith('.md') && !NOT_PAGES.has(basename(path)))
    .sort()
    .flatMap((path) => {
      const data = frontMatter(git('show', `${ref}:${path}`))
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
