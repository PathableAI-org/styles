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
 */

import { VIEWPORTS } from './definitions.mjs'
import { contractForFeature } from './markup-contract.mjs'
import { dismissFileChoosers } from './runner.mjs'
import {
  drawConfiguration,
  mulberry32,
  pressableButtonNames,
  randomRunCount,
  sequences,
} from './walk-plan.mjs'

/** The key steps every walk may use, besides one press per button below. */
const KEY_STEPS = [
  'I press Enter',
  'I press Space',
  'I press Tab',
  'I press Shift+Tab',
]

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
 * The action alphabet of the rendered page: a press step for each button with
 * aria-expanded or aria-pressed and each button inside a `th` of a `thead` (by
 * accessible name, as the browser computes it), then the key steps.
 */
export async function actionAlphabet(page) {
  const cdp = await page.context().newCDPSession(page)
  try {
    const { nodes } = await cdp.send('Accessibility.getFullAXTree')
    const names = pressableButtonNames(nodes, await headerCellIds(cdp))
    return [
      ...names.map((name) => `I press the "${name}" button`),
      ...KEY_STEPS,
    ]
  } finally {
    await cdp.detach()
  }
}

/**
 * Renders `example` of `target` in `page`, in the default viewport, and returns
 * the world. The scenarios run first on the same page, so a narrow one must not
 * leave its width behind.
 */
async function render(page, target, example, options) {
  const world = { page, target, example: undefined }
  dismissFileChoosers(page)
  await page.setViewportSize(VIEWPORTS.default)
  await target.examples[example](page, options)
  world.example = example
  return world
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
 * Returns the failure, with the 1-based step it came after, or null.
 *
 * @returns {Promise<{ sequence: string[], step: number, message: string } | null>}
 */
export async function runSequence(world, sequence, context) {
  for (const [index, text] of sequence.entries()) {
    try {
      await context.runner.run(world, text)
    } catch (error) {
      return {
        sequence: sequence.slice(0, index + 1),
        step: index + 1,
        message: `the step "${text}" failed: ${error.message}`,
      }
    }
    try {
      await checkState(world, context)
    } catch (error) {
      return {
        sequence: sequence.slice(0, index + 1),
        step: index + 1,
        message: error.message,
      }
    }
  }
  return null
}

/**
 * Walks one configuration: checks the initial state, then every sequence up
 * to `length`, shortest first. Returns the first failure, or null.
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
}) {
  const applicable = invariants.filter(
    (invariant) => invariant.example === null || invariant.example === example,
  )
  const context = { invariants: applicable, runner, axe, contract }
  let world = await render(page, target, example, options)
  try {
    await checkState(world, context)
  } catch (error) {
    return { sequence: [], step: 0, message: error.message }
  }
  const alphabet = await actionAlphabet(page)
  for (const sequence of sequences(alphabet, length)) {
    world = await render(page, target, example, options)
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
 * Walks every target of a feature: the exhaustive walk of each example, then,
 * for a configurable target, the seeded random runs. Returns one formatted failure per failing walk.
 *
 * @param {any} page A Playwright page.
 * @param {ReturnType<import('./feature.mjs').loadFeature>} model
 * @param {ReturnType<import('./walk-config.mjs').walkBounds>} bounds
 * @param {{ runner: any, axe: any, contract?: { check(page: any): Promise<void> } }} services
 *   The contract defaults to the one of the feature's component.
 * @returns {Promise<string[]>}
 */
export async function walkFeature(
  page,
  model,
  bounds,
  { runner, axe, contract = contractForFeature(model) },
) {
  const failures = []
  for (const target of model.targets) {
    const examples = Object.keys(target.examples)
    const shared = {
      page,
      target,
      invariants: model.invariants,
      runner,
      axe,
      contract,
    }
    for (const example of examples) {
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
    const random = mulberry32(bounds.seed)
    const runs = randomRunCount(target, bounds)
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
