/**
 * Invariant walks: action sequences against a rendered example, checking
 * every invariant scenario, the markup contract and axe after every step.
 *
 * - The exhaustive walk tries every sequence over the page's actions up to
 *   the configured length on the example's default rendering.
 * - Seeded random runs, on a configurable target only, draw configurations
 *   (example, panel count, initial open set) and walk each one up to the
 *   random-run length.
 *
 * Each sequence starts from a fresh render. Lengths are tried in increasing
 * order and a configuration stops at its first failure, so the failing
 * sequence reported is the shortest, and the first in the action alphabet's
 * order among those of that length.
 *
 * A feature's scenarios add to the alphabet and to the walks only what they
 * need (`walkNeeds` in walk-plan.mjs), and its `@walk-keys` tag adds keys. An
 * example they name at a narrow viewport is also walked there, with the
 * alphabet recomputed after each step.
 */

import { VIEWPORTS } from './definitions.mjs'
import { contractForFeature } from './markup-contract.mjs'
import { dismissFileChoosers } from './runner.mjs'
import {
  addedKeys,
  DEFAULT_WALK_KEYS,
  drawConfiguration,
  mulberry32,
  pressableButtonNames,
  randomRunCount,
  sequences,
  tooltipOwners,
  walkGrowing,
  walkNeeds,
} from './walk-plan.mjs'

/** The key steps every walk may use, besides one press per button below. */
const KEY_STEPS = DEFAULT_WALK_KEYS.map((key) => `I press ${key}`)

/** How long a walk waits for a button to be reachable, in milliseconds. */
const PRESS_LIMIT = 5000

/** The backend DOM node ids of the header cells of every table head. */
async function headerCellIds(cdp) {
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 })
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', {
    nodeId: root.nodeId,
    selector: 'thead th',
  })
  const cells = await Promise.all(
    nodeIds.map((nodeId) => cdp.send('DOM.describeNode', { nodeId })),
  )
  return cells.map(({ node }) => node.backendNodeId)
}

/**
 * The backend DOM node ids of the elements whose id-reference attribute
 * `attribute` names an element with the role `role`, hidden or not.
 */
async function referrerIds(page, cdp, attribute, role) {
  const ids = await page
    .getByRole(role, { includeHidden: true })
    .evaluateAll((elements) => elements.map((element) => element.id))
  const wanted = new Set(ids.filter(Boolean))
  if (wanted.size === 0) return []
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 })
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', {
    nodeId: root.nodeId,
    selector: `[${attribute}]`,
  })
  const found = await Promise.all(
    nodeIds.map((nodeId) => cdp.send('DOM.describeNode', { nodeId })),
  )
  return found.flatMap(({ node }) => {
    // CDP lists attributes as name, value, name, value.
    const value = node.attributes[node.attributes.indexOf(attribute) + 1]
    return value.split(/\s+/).some((id) => wanted.has(id))
      ? [node.backendNodeId]
      : []
  })
}

// Chromium applies CSS `text-transform` to the names in its accessibility tree,
// and Playwright's `getByRole`, which the step definitions use, does not. The
// ids in `:not` outrank a component's or a utility's own `!important` rule.
const NO_TEXT_TRANSFORM = ['', '::before', '::after']
  .map((pseudo) => `:not(#_#_#_)${pseudo}`)
  .join(', ')

/**
 * Runs `read` with no text transformed on the page, so the names it reads are
 * the ones the step definitions' lookup finds.
 *
 * @template T
 * @param {any} page
 * @param {() => Promise<T>} read
 * @returns {Promise<T>}
 */
export async function withoutTextTransform(page, read) {
  const style = await page.addStyleTag({
    content: `${NO_TEXT_TRANSFORM} { text-transform: none !important; }`,
  })
  try {
    return await read()
  } finally {
    await style.evaluate((element) => element.remove())
  }
}

/**
 * The action alphabet of the rendered page and the names of its dialog openers.
 * The alphabet is a press step for each button with aria-expanded or
 * aria-pressed, each button inside a `th` of a `thead` and each button whose
 * aria-controls names a dialog (by accessible name, as the browser computes
 * it), then the key steps. `needs.escape` adds Escape; `needs.keys` then adds a
 * press of each key the feature declares (see `addedKeys`); `needs.hover` adds
 * a hover step for each button or link a tooltip describes, and moving the
 * pointer away.
 *
 * @param {any} page
 * @param {{ escape?: boolean, hover?: boolean, keys?: string[] }} [needs]
 */
async function readAlphabet(
  page,
  { escape = false, hover = false, keys = [] } = {},
) {
  const cdp = await page.context().newCDPSession(page)
  try {
    const { nodes } = await withoutTextTransform(page, () =>
      cdp.send('Accessibility.getFullAXTree'),
    )
    const openerIds = await referrerIds(page, cdp, 'aria-controls', 'dialog')
    const cellIds = await headerCellIds(cdp)
    const names = pressableButtonNames(nodes, cellIds, openerIds)
    const hovers = hover
      ? [
          ...tooltipOwners(
            nodes,
            await referrerIds(page, cdp, 'aria-describedby', 'tooltip'),
          ).map(({ role, name }) => `I hover over the "${name}" ${role}`),
          'I move the pointer away',
        ]
      : []
    return {
      alphabet: [
        ...names.map((name) => `I press the "${name}" button`),
        ...KEY_STEPS,
        ...addedKeys({ escape, keys }).map((key) => `I press ${key}`),
        ...hovers,
      ],
      opensDialogs: openerIds.length > 0,
    }
  } finally {
    await cdp.detach()
  }
}

/** The action alphabet of the rendered page (see `readAlphabet`). */
export async function actionAlphabet(page, needs) {
  return (await readAlphabet(page, needs)).alphabet
}

/**
 * Renders `example` of `target` in `page`, in the given viewport, and returns
 * the world. The scenarios run first on the same page, so a narrow one must not
 * leave its width behind, nor a hover the pointer.
 */
async function render(page, target, example, options, viewport) {
  const world = { page, target, example: undefined }
  dismissFileChoosers(page)
  await page.setViewportSize(viewport)
  await page.mouse.move(0, 0)
  await target.examples[example](page, options)
  world.example = example
  return world
}

/**
 * Whether `text` presses a button that no user can reach now: a visible dialog
 * that does not hold it is open, and it is inert or an open modal dialog does
 * not hold it. A walk does not press it: the click would wait for ever. Every
 * state the rest of such a sequence could reach is also reached without the
 * press. With no dialog open, an inert button is a fault, and is pressed.
 */
async function isBlocked(world, text, runner) {
  const { pattern, args } = runner.match(text)
  if (pattern !== 'I press the {string} button') return false
  const found = world.page.getByRole('button', {
    name: args[0].getValue(null),
    exact: true,
    includeHidden: true,
  })
  if ((await found.count()) !== 1) return false
  const dialogs = await world.page
    .getByRole('dialog')
    .filter({ visible: true })
    .elementHandles()
  return found.evaluate((element, open) => {
    if (open.every((dialog) => dialog.contains(element))) return false
    const modals = [...document.querySelectorAll(':modal')]
    return (
      Boolean(element.closest('[inert]')) ||
      (modals.length > 0 && !modals.some((modal) => modal.contains(element)))
    )
  }, dialogs)
}

/**
 * Fails when `text` presses a shown button that cannot be clicked: the step's
 * own click has no time limit, so the walk would report nothing.
 */
async function assertPressable(world, text, runner) {
  const { pattern, args } = runner.match(text)
  if (pattern !== 'I press the {string} button') return
  const shown = world.page.getByRole('button', {
    name: args[0].getValue(null),
    exact: true,
  })
  if ((await shown.count()) !== 1) return
  await shown.click({ trial: true, timeout: PRESS_LIMIT })
}

/**
 * Checks the current state: every applicable invariant scenario, then the markup contract and axe.
 * Throws an Error naming what failed.
 */
async function checkState(world, { invariants, runner, axe, contract }) {
  for (const invariant of invariants) {
    for (const step of invariant.steps) {
      try {
        await runner.run(world, step.text)
      } catch (error) {
        throw new Error(
          `the invariant "${invariant.name}" failed at the step "${step.text}" (line ${step.line}): ${error.message}`,
          { cause: error },
        )
      }
    }
  }
  await contract.check(world.page)
  await axe.check(world.page)
}

/**
 * Runs `sequence` on a rendered world, checking the state after each step.
 * Resolves to the failure, with the 1-based step it came after, or null, and
 * to whether it stopped at a press that no user can make (`isBlocked`), which
 * is looked for only on a page with a dialog opener.
 */
async function play(world, sequence, context) {
  for (const [index, text] of sequence.entries()) {
    try {
      if (context.opensDialogs) {
        if (await isBlocked(world, text, context.runner)) {
          return { failure: null, blocked: true }
        }
        await assertPressable(world, text, context.runner)
      }
      await context.runner.run(world, text)
    } catch (error) {
      return {
        failure: {
          sequence: sequence.slice(0, index + 1),
          step: index + 1,
          message: `the step "${text}" failed: ${error.message}`,
        },
      }
    }
    try {
      await checkState(world, context)
    } catch (error) {
      return {
        failure: {
          sequence: sequence.slice(0, index + 1),
          step: index + 1,
          message: error.message,
        },
      }
    }
  }
  return { failure: null, blocked: false }
}

/**
 * Runs `sequence` on a rendered world, checking the state after each step.
 * Returns the failure, with the 1-based step it came after, or null.
 *
 * @returns {Promise<{ sequence: string[], step: number, message: string } | null>}
 */
export async function runSequence(world, sequence, context) {
  return (await play(world, sequence, context)).failure
}

/**
 * Walks one configuration: checks the initial state, then every sequence up
 * to `length`, shortest first. In the default viewport the alphabet is that of
 * the initial state; a narrow walk takes each next action from the state the
 * sequence reached. Returns the first failure, or null.
 *
 * @returns {Promise<{ sequence: string[], step: number, message: string } | null>}
 */
export async function walkConfiguration({
  page,
  target,
  example,
  options,
  invariants,
  runner,
  axe,
  contract,
  length,
  needs = {},
  narrow = false,
}) {
  const applicable = invariants.filter(
    (invariant) => invariant.example === null || invariant.example === example,
  )
  const viewport = narrow ? VIEWPORTS.narrow : VIEWPORTS.default
  const fresh = () => render(page, target, example, options, viewport)
  const context = { invariants: applicable, runner, axe, contract }
  let world = await fresh()
  try {
    await checkState(world, context)
  } catch (error) {
    return { sequence: [], step: 0, message: error.message }
  }
  const initial = await readAlphabet(page, needs)
  context.opensDialogs = initial.opensDialogs
  if (narrow) {
    return walkGrowing(initial.alphabet, length, async (sequence) => {
      world = await fresh()
      const played = await play(world, sequence, context)
      if (played.failure || played.blocked || sequence.length === length) {
        return played
      }
      const reached = await readAlphabet(page, needs)
      context.opensDialogs ||= reached.opensDialogs
      return { alphabet: reached.alphabet }
    })
  }
  for (const sequence of sequences(initial.alphabet, length)) {
    world = await fresh()
    const failure = await runSequence(world, sequence, context)
    if (failure) return failure
  }
  return null
}

/** Formats a failure so the run can be reproduced from the output alone. */
function formatFailure({ target, example, header, configuration, failure }) {
  const steps =
    failure.sequence.length > 0
      ? failure.sequence.map((text, index) => `  ${index + 1}. ${text}`)
      : ['  (none: the initial state fails)']
  return [
    `walk failed on the target "${target.name}", example "${example}" (${header})`,
    `configuration: ${JSON.stringify(configuration)}`,
    `shortest failing sequence (${failure.sequence.length} step(s)):`,
    ...steps,
    `after step ${failure.step}: ${failure.message}`,
  ].join('\n')
}

/**
 * Walks every target of a feature: the exhaustive walk of each example, then
 * the narrow walk of each example the scenarios name at a narrow viewport,
 * then, for a configurable target, the seeded random runs. Returns one
 * formatted failure per failing walk.
 *
 * @param {any} page A Playwright page.
 * @param {ReturnType<import('./feature.mjs').loadFeature>} model
 * @param {ReturnType<import('./walk-config.mjs').walkBounds>} bounds
 * @param {{ runner: any, axe: any, contract?: { check(page: any): Promise<void> } }} services
 *   The contract defaults to the one of the feature's component.
 * @param {('default' | 'narrow')[]} [widths] The widths to walk. Random runs
 *   are at the default width.
 * @returns {Promise<string[]>}
 */
export async function walkFeature(
  page,
  model,
  bounds,
  { runner, axe, contract = contractForFeature(model) },
  widths = ['default', 'narrow'],
) {
  const failures = []
  const needs = {
    ...walkNeeds(model.scenarios, runner.match),
    keys: model.walkKeys,
  }
  for (const target of model.targets) {
    const examples = Object.keys(target.examples)
    const shared = {
      page,
      target,
      invariants: model.invariants,
      runner,
      axe,
      contract,
      needs,
    }
    for (const example of widths.includes('default') ? examples : []) {
      const failure = await walkConfiguration({
        ...shared,
        example,
        options: undefined,
        length: bounds.length,
      })
      if (failure) {
        failures.push(
          formatFailure({
            target,
            example,
            header: `exhaustive walk up to ${bounds.length} step(s) on the default rendering`,
            configuration: {},
            failure,
          }),
        )
      }
    }
    const narrow = widths.includes('narrow')
      ? examples.filter((example) => needs.narrow.has(example))
      : []
    for (const example of narrow) {
      const failure = await walkConfiguration({
        ...shared,
        example,
        options: undefined,
        length: bounds.length,
        narrow: true,
      })
      if (failure) {
        failures.push(
          formatFailure({
            target,
            example,
            header: `narrow walk up to ${bounds.length} step(s) on the default rendering at ${VIEWPORTS.narrow.width} px`,
            configuration: {},
            failure,
          }),
        )
      }
    }
    const random = mulberry32(bounds.seed)
    const runs = widths.includes('default') ? randomRunCount(target, bounds) : 0
    for (let run = 1; run <= runs; run += 1) {
      const drawn = drawConfiguration(random, {
        examples,
        maxPanels: bounds.maxPanels,
        maxOpen: target.maxOpen,
      })
      const configuration = drawn
      const options = { panels: drawn.panels, open: drawn.open }
      const failure = await walkConfiguration({
        ...shared,
        example: drawn.example,
        options,
        length: bounds.runLength,
      })
      if (failure) {
        failures.push(
          formatFailure({
            target,
            example: drawn.example,
            header: `random run ${run} of ${bounds.runs}, seed ${bounds.seed}, up to ${bounds.runLength} step(s); reproduce with BEHAVIOUR_WALK_SEED=${bounds.seed} BEHAVIOUR_WALK_RUNS=${bounds.runs} BEHAVIOUR_WALK_RUN_LENGTH=${bounds.runLength} BEHAVIOUR_WALK_MAX_PANELS=${bounds.maxPanels}`,
            configuration,
            failure,
          }),
        )
      }
    }
  }
  return failures
}
