/**
 * What a component page says about each package it is implemented in: the
 * `implementations` front matter field, `{ <package>: { behaviour, visibility } }`.
 * Every check, renderer and gate asks these helpers about its own package; none
 * reads the page's kind to answer a per-package question.
 *
 * Each helper takes a page record (`{ data }`) and is safe on malformed data: it
 * answers false (or `undefined`) rather than throwing.
 */

/** A page record as far as these helpers read it. */
export type ImplementationsPage = { readonly data?: unknown } | null | undefined

/** One package's entry under `implementations`, as the page declares it. */
export interface Implementation {
  behaviour: unknown
  visibility: unknown
}

/** Whether `value` is a mapping: an object that is not a list. */
export const isMapping = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const dataOf = (page: ImplementationsPage): Record<string, unknown> =>
  isMapping(page?.data) ? page.data : {}

/** Whether `page` is a component page: the kind that declares `implementations`. */
export const isComponentPage = (page: ImplementationsPage): boolean =>
  dataOf(page)['kind'] === 'component'

/** The implementations of a component page as `[package, entry]` pairs; none when malformed. */
const entriesOf = (
  page: ImplementationsPage,
): Array<[string, Record<string, unknown>]> => {
  const implementations = dataOf(page)['implementations']
  return isComponentPage(page) && isMapping(implementations)
    ? Object.entries(implementations).filter(
        (pair): pair is [string, Record<string, unknown>] => isMapping(pair[1]),
      )
    : []
}

/** The `{ behaviour, visibility }` of `page` in package `pkg`, or `undefined` when it has none. */
export const implementationOf = (
  page: ImplementationsPage,
  pkg: string,
): Implementation | undefined => {
  const entry = entriesOf(page).find(([name]) => name === pkg)?.[1]
  return entry === undefined
    ? undefined
    : { behaviour: entry['behaviour'], visibility: entry['visibility'] }
}

/** Whether the component is static and public in package `pkg`. */
export const isStaticPublic = (
  page: ImplementationsPage,
  pkg: string,
): boolean => {
  const found = implementationOf(page, pkg)
  return found?.behaviour === 'static' && found.visibility === 'public'
}

/** Whether the component has a public implementation in package `pkg`. */
export const isPublicIn = (page: ImplementationsPage, pkg: string): boolean =>
  implementationOf(page, pkg)?.visibility === 'public'

/**
 * Whether the page's fixture folder is an official component folder: static
 * and public in styles, with a public React implementation to cover each
 * fixture with an example.
 */
export const needsReactExamples = (page: ImplementationsPage): boolean =>
  isStaticPublic(page, 'styles') && isPublicIn(page, 'react')

/**
 * The fixture states the page declares that only the client part reaches after
 * hydration (`react.client-only`): a fixture of one needs no React example.
 * Empty when the page declares none.
 */
export const clientOnlyStates = (page: ImplementationsPage): Array<string> => {
  const react = dataOf(page)['react']
  const declared = isMapping(react) ? react['client-only'] : undefined
  return Array.isArray(declared)
    ? declared.filter((state) => typeof state === 'string')
    : []
}

/** Whether the component is interactive in package `pkg`. */
export const isInteractiveIn = (
  page: ImplementationsPage,
  pkg: string,
): boolean => implementationOf(page, pkg)?.behaviour === 'interactive'

/** Whether the component is interactive in any package. */
export const isInteractiveAnywhere = (page: ImplementationsPage): boolean =>
  entriesOf(page).some(([, entry]) => entry['behaviour'] === 'interactive')

/** The packages in which the component is interactive, in the order declared. */
export const interactivePackages = (page: ImplementationsPage): Array<string> =>
  entriesOf(page)
    .filter(([, entry]) => entry['behaviour'] === 'interactive')
    .map(([name]) => name)

/** Whether the component page has at least one implementation, all of them internal. */
export const isInternalOnly = (page: ImplementationsPage): boolean => {
  const entries = entriesOf(page)
  return (
    entries.length > 0 &&
    entries.every(([, entry]) => entry['visibility'] === 'internal')
  )
}

/**
 * Whether the page's React and Storybook outputs show its Behaviour section:
 * its React implementation is public and interactive. A React-only page is one
 * such page; so is a page whose styles implementation is static and public.
 */
export const showsReactBehaviour = (page: ImplementationsPage): boolean =>
  isPublicIn(page, 'react') && isInteractiveIn(page, 'react')

/**
 * Whether the page's styles output notes that its behaviour is React only: the
 * styles implementation is static and public, and the page shows a React
 * Behaviour section.
 */
export const notesReactBehaviour = (page: ImplementationsPage): boolean =>
  isStaticPublic(page, 'styles') && showsReactBehaviour(page)

/**
 * Whether the page is a React-only page: its React implementation is public
 * and interactive and its styles implementation is internal, so the styles
 * package ships no page for it.
 */
export const isReactOnly = (page: ImplementationsPage): boolean =>
  showsReactBehaviour(page) &&
  implementationOf(page, 'styles')?.visibility === 'internal'
