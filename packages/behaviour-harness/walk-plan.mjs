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

/**
 * The accessible names of the buttons a walk presses: each node that is not
 * ignored, has the role button and either has an `expanded` or a `pressed`
 * property or has an ancestor that is a header cell of a table head (a sort
 * button), in the tree's order.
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
 * @returns {string[]}
 */
export function pressableButtonNames(nodes, headerCellIds = []) {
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
          inHeaderCell(node)),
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
