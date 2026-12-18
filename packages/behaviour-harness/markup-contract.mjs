/**
 * The markup contract: every DOM state an implementation reaches, on every
 * target, must be markup the component's canonical fixtures contain.
 *
 * - A class token must appear in the component's fixtures and in the styles
 *   class list (the compiled manifest's module classes and the classes of the
 *   component's internal stylesheet).
 * - An attribute named `role`, `hidden`, `aria-*` or `data-*` must appear in
 *   the fixtures. Names only: a value is the behaviour's to change.
 * - A `style` attribute is never allowed.
 *
 * Only the component's own elements are checked: each element with a root
 * class of the fixtures, and its descendants. A state with no such element
 * fails. The rules (`allowedFor`, `checkMarkup`) are pure; the service
 * (`createMarkupContract`) reads the fixtures and the built styles and checks
 * a page. A person approves a change to these rules.
 */

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

import {
  attributeNamesIn,
  classesIn,
  classesInCss,
  classOwners,
  rootClassesIn,
} from '@pathableai/component-docs/css-modules'
import { readFixtures } from '@pathableai/fixtures'

const require = createRequire(import.meta.url)

/** The attribute names the contract governs besides `style`. */
const GOVERNED = /^(?:role|hidden|aria-[\w-]+|data-[\w-]+)$/u

/**
 * What the fixtures allow: the class tokens in `fixtures` (markup strings)
 * that are also in `stylesClasses`, the governed attribute names, and the
 * root classes.
 *
 * @param {{ fixtures: string[], stylesClasses: Set<string> }} input
 * @returns {{ classes: Set<string>, attributes: Set<string>, rootClasses: Set<string> }}
 */
export function allowedFor({ fixtures, stylesClasses }) {
  const classes = new Set()
  const attributes = new Set()
  const rootClasses = new Set()
  for (const html of fixtures) {
    for (const name of classesIn(html)) {
      if (stylesClasses.has(name)) classes.add(name)
    }
    for (const name of attributeNamesIn(html)) {
      if (GOVERNED.test(name)) attributes.add(name)
    }
    for (const name of rootClassesIn(html)) rootClasses.add(name)
  }
  return { classes, attributes, rootClasses }
}

/**
 * A reached state's component elements, read in the page. It runs in the
 * browser, so it uses nothing from outside.
 *
 * @param {string[]} rootClasses
 * @returns {{ tag: string, id: string, classes: string[], attributes: string[], style: boolean }[]}
 */
export function snapshotComponent(rootClasses) {
  const selected = new Set()
  for (const root of document.querySelectorAll(
    rootClasses.map((name) => `.${CSS.escape(name)}`).join(','),
  )) {
    selected.add(root)
    for (const child of root.querySelectorAll('*')) selected.add(child)
  }
  return [...selected].map((element) => ({
    tag: element.localName,
    id: element.id,
    classes: [...element.classList],
    attributes: element.getAttributeNames(),
    style: element.hasAttribute('style'),
  }))
}

/** How a problem names an element: `<tag id="x" class="a b">`. */
function nameOf({ tag, id, classes }) {
  const id_ = id ? ` id="${id}"` : ''
  const class_ = classes.length > 0 ? ` class="${classes.join(' ')}"` : ''
  return `<${tag}${id_}${class_}>`
}

/**
 * The problems of a reached state: `elements` as `snapshotComponent` returns
 * them. An empty list means the state is markup the fixtures contain.
 *
 * @param {ReturnType<typeof snapshotComponent>} elements
 * @param {ReturnType<typeof allowedFor>} allowed
 * @returns {string[]}
 */
export function checkMarkup(elements, allowed) {
  if (elements.length === 0) {
    return [
      `no element with a root class of the component's fixtures (${[...allowed.rootClasses].map((name) => `.${name}`).join(', ')}) is on the page`,
    ]
  }
  const problems = []
  for (const element of elements) {
    for (const name of element.classes) {
      if (!allowed.classes.has(name)) {
        problems.push(
          `the class "${name}" is not in the fixtures and the styles class list, on ${nameOf(element)}`,
        )
      }
    }
    for (const name of element.attributes) {
      if (GOVERNED.test(name) && !allowed.attributes.has(name)) {
        problems.push(
          `the attribute "${name}" is not in the fixtures, on ${nameOf(element)}`,
        )
      }
    }
    if (element.style) {
      problems.push(`a style attribute is not allowed, on ${nameOf(element)}`)
    }
  }
  return problems
}

/** The classes of the compiled manifest's modules plus the slug's internal stylesheet. */
function readStylesClasses(slug) {
  const manifest = JSON.parse(
    readFileSync(
      require.resolve('@pathableai/styles/css/manifest.json'),
      'utf8',
    ),
  )
  const classes = new Set(classOwners(manifest).keys())
  let internal
  try {
    internal = require.resolve(`@pathableai/styles/dist/internal/${slug}.css`)
  } catch {
    internal = undefined
  }
  if (internal !== undefined) {
    for (const name of classesInCss(readFileSync(internal, 'utf8'))) {
      classes.add(name)
    }
  }
  return classes
}

/**
 * The markup contract of the component `slug`, from its canonical fixtures
 * and the built styles. A slug with no fixtures is an error. `.check(page)`
 * throws, listing the problems, when the page's current state breaks it.
 *
 * @param {string} slug The component page slug, such as `accordion`.
 */
export function createMarkupContract(slug) {
  const [record] = readFixtures(undefined, { folders: [slug] })
  if (!record || record.fixtures.size === 0) {
    throw new Error(
      `the markup contract needs canonical fixtures for "${slug}" (fixtures/${slug}/*.html); none were found`,
    )
  }
  const allowed = allowedFor({
    fixtures: [...record.fixtures.values()].map(({ html }) => html),
    stylesClasses: readStylesClasses(slug),
  })
  const rootClasses = [...allowed.rootClasses]
  return {
    allowed,
    async check(page) {
      const elements = await page.evaluate(snapshotComponent, rootClasses)
      const problems = checkMarkup(elements, allowed)
      if (problems.length > 0) {
        throw new Error(
          `the markup contract found ${problems.length} problem(s):\n${problems.join('\n')}`,
        )
      }
    },
  }
}

/** The markup contract of a loaded feature: its file's basename is the slug. */
export function contractForFeature(model) {
  const slug = model.file
    .split('/')
    .pop()
    .replace(/\.feature$/u, '')
  return createMarkupContract(slug)
}
