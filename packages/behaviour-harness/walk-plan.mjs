/**
 * The pure part of a walk: which action sequences to try and which
 * configurations to draw. No browser, no clock, no global randomness: the same
 * inputs give the same output.
 */

/**
 * A small seeded generator (mulberry32). Returns a function that gives the
 * next number in [0, 1).
 *
 * @param {number} seed
 */
export function mulberry32(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The keys every walk presses. */
export const DEFAULT_WALK_KEYS = Object.freeze([
  'Enter',
  'Space',
  'Tab',
  'Shift+Tab',
])

/** The name of a `@walk-keys:<key>,<key>` tag, or of a bare `@walk-keys`. */
export const WALK_KEYS_TAG = /^@walk-keys(?::|$)/

/**
 * The keys that a feature's `@walk-keys:<key>,<key>` tags add to its walks: those
 * of every tag, in the order written, without repeats. `check.mjs` refuses the
 * keys that may not be declared.
 *
 * @param {{ name: string }[]} tags The feature-level tags.
 * @returns {string[]}
 */
export function walkKeys(tags) {
  const declared = tags
    .filter((tag) => WALK_KEYS_TAG.test(tag.name))
    .flatMap((tag) => tag.name.replace(WALK_KEYS_TAG, '').split(','))
  return [...new Set(declared)]
}

/**
 * The keys a walk presses after the default ones: Escape when a step presses
 * it, then the declared keys, a declared Escape not added a second time.
 *
 * @param {{ escape: boolean, keys: string[] }} needs
 * @returns {string[]}
 */
export function addedKeys({ escape, keys }) {
  return [...new Set([...(escape ? ['Escape'] : []), ...keys])]
}

/** The patterns of the steps that press a key. */
const KEY_PATTERNS = new Set([
  'I press {key}',
  'I press {key} on the {string} button',
  'I press {key} on the {string} {element}',
])

/** The patterns of the steps that hover over an owner of a tooltip. */
const HOVER_PATTERNS = new Set([
  'I hover over the {string} button',
  'I hover over the {string} link',
])

/**
 * What a feature's scenarios, their Background steps included, need of its
 * walks beyond the default: Escape in the alphabet when a step presses it, the
 * hover steps when a step hovers over a button or a link, and a narrow walk of
 * each example a step names at a narrow viewport.
 *
 * @param {Array<{ background: Array<{ text: string }>, steps: Array<{ text: string }> }>} scenarios
 * @param {(text: string) => { pattern: string, args: any[] }} match The
 *   runner's step matching.
 * @returns {{ escape: boolean, hover: boolean, narrow: Set<string> }}
 */
export function walkNeeds(scenarios, match) {
  const needs = { escape: false, hover: false, narrow: new Set() }
  for (const { background, steps } of scenarios) {
    for (const { text } of [...background, ...steps]) {
      const { pattern, args } = match(text)
      const first = args[0]?.getValue(null)
      if (KEY_PATTERNS.has(pattern) && first === 'Escape') needs.escape = true
      if (HOVER_PATTERNS.has(pattern)) needs.hover = true
      if (pattern === 'the {example} example at a narrow viewport') {
        needs.narrow.add(first)
      }
    }
  }
  return needs
}

/**
 * Walks an alphabet that each state recomputes: every sequence up to
 * `maxLength`, shortest first and in the alphabet's order within one length,
 * each next action taken from the alphabet of the state its prefix reaches.
 * `play` runs one sequence and resolves to its `failure`, or to the `alphabet`
 * of the state it reached (empty to try nothing longer). `initial` is the
 * alphabet of the first state. Resolves to the first failure, or null.
 *
 * @template F
 * @param {string[]} initial
 * @param {number} maxLength
 * @param {(sequence: string[]) => Promise<{ failure?: F | null, alphabet?: string[] }>} play
 * @returns {Promise<F | null>}
 */
export async function walkGrowing(initial, maxLength, play) {
  let frontier = [{ sequence: [], alphabet: initial }]
  for (let length = 1; length <= maxLength; length += 1) {
    const next = []
    for (const { sequence, alphabet } of frontier) {
      for (const action of alphabet) {
        const longer = [...sequence, action]
        const { failure, alphabet: reached = [] } = await play(longer)
        if (failure) return failure
        next.push({ sequence: longer, alphabet: reached })
      }
    }
    frontier = next
  }
  return null
}

/**
 * The buttons and links a walk hovers over: each node that is not ignored, has
 * the role button or link and is one of `ownerIds`, in the tree's order.
 *
 * @param {Parameters<typeof pressableButtonNames>[0]} nodes
 * @param {number[]} ownerIds The backend DOM node ids of the elements that a
 *   tooltip describes.
 * @returns {{ role: string, name: string }[]}
 */
export function tooltipOwners(nodes, ownerIds) {
  const owners = new Set(ownerIds)
  return nodes
    .filter(
      (node) =>
        !node.ignored &&
        ['button', 'link'].includes(node.role?.value) &&
        owners.has(node.backendDOMNodeId),
    )
    .map((node) => ({ role: node.role.value, name: node.name?.value ?? '' }))
}

/**
 * The accessible names of the buttons a walk presses: each node that is not
 * ignored, has the role button and either has an `expanded` or a `pressed`
 * property, has an ancestor that is a header cell of a table head (a sort
 * button) or is one of `openerIds` (it controls a dialog), in the tree's order.
 *
 * @param {Array<{
 *   nodeId?: string,
 *   parentId?: string,
 *   backendDOMNodeId?: number,
 *   ignored?: boolean,
 *   role?: { value?: string },
 *   name?: { value?: string },
 *   properties?: Array<{ name: string }>,
 * }>} nodes The nodes of CDP's `Accessibility.getFullAXTree`.
 * @param {number[]} [headerCellIds] The backend DOM node ids of the `th`
 *   elements in a `thead`.
 * @param {number[]} [openerIds] The backend DOM node ids of the elements whose
 *   `aria-controls` names a dialog.
 * @returns {string[]}
 */
export function pressableButtonNames(
  nodes,
  headerCellIds = [],
  openerIds = [],
) {
  const openers = new Set(openerIds)
  const byId = new Map(nodes.map((node) => [node.nodeId, node]))
  const headerCells = new Set(headerCellIds)
  const inHeaderCell = (node) => {
    let parent = node
    while (parent.parentId !== undefined) {
      parent = byId.get(parent.parentId)
      if (!parent) return false
      if (headerCells.has(parent.backendDOMNodeId)) return true
    }
    return false
  }
  return nodes
    .filter(
      (node) =>
        !node.ignored &&
        node.role?.value === 'button' &&
        (node.properties?.some(
          (property) =>
            property.name === 'expanded' || property.name === 'pressed',
        ) ||
          inHeaderCell(node) ||
          openers.has(node.backendDOMNodeId)),
    )
    .map((node) => node.name?.value ?? '')
}

/**
 * How many seeded random runs a target gets: a configurable target's examples
 * take a drawn configuration, and any other gets none.
 *
 * @param {{ configurable?: boolean }} target
 * @param {{ runs: number }} bounds
 */
export function randomRunCount(target, bounds) {
  return target.configurable ? bounds.runs : 0
}

/**
 * How many non-empty sequences up to `maxLength` there are over `alphabetSize`
 * actions: the sum of alphabetSize^k for k from 1 to maxLength.
 */
export function countSequences(alphabetSize, maxLength) {
  let total = 0
  for (let length = 1, each = alphabetSize; length <= maxLength; length += 1) {
    total += each
    each *= alphabetSize
  }
  return total
}

/**
 * Every non-empty sequence over `alphabet` up to `maxLength`, shortest first,
 * and in the alphabet's order within one length.
 *
 * @template T
 * @param {T[]} alphabet
 * @param {number} maxLength
 * @returns {Generator<T[]>}
 */
export function* sequences(alphabet, maxLength) {
  for (let length = 1; length <= maxLength; length += 1) {
    yield* sequencesOfLength(alphabet, length)
  }
}

/**
 * Every sequence of exactly `length` actions over `alphabet`, in the
 * alphabet's order.
 *
 * @template T
 * @param {T[]} alphabet
 * @param {number} length
 * @returns {Generator<T[]>}
 */
export function* sequencesOfLength(alphabet, length) {
  if (alphabet.length === 0) return
  const indexes = new Array(length).fill(0)
  for (;;) {
    yield indexes.map((index) => alphabet[index])
    let place = length - 1
    while (place >= 0 && indexes[place] === alphabet.length - 1) {
      indexes[place] = 0
      place -= 1
    }
    if (place < 0) return
    indexes[place] += 1
  }
}

/**
 * Draws one configuration from `random`: which example to walk, how many
 * panels (1 to `maxPanels`) and which start open. An example named in
 * `maxOpen` starts with at most that many panels open. Only configuration
 * varies; the actions of a walk do not.
 *
 * @param {() => number} random
 * @param {{ examples: string[], maxPanels: number, maxOpen?: Record<string, number> }} choices
 * @returns {{ example: string, panels: number, open: number[] }}
 */
export function drawConfiguration(
  random,
  { examples, maxPanels, maxOpen = {} },
) {
  const example = examples[Math.floor(random() * examples.length)]
  const panels = 1 + Math.floor(random() * maxPanels)
  const open = []
  for (let section = 1; section <= panels; section += 1) {
    if (random() < 0.5) open.push(section)
  }
  const limit = Object.hasOwn(maxOpen, example) ? maxOpen[example] : Infinity
  while (open.length > limit) {
    open.splice(Math.floor(random() * open.length), 1)
  }
  return { example, panels, open }
}
