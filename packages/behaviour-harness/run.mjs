/**
 * Runs a loaded feature: its scenarios against each target, then its
 * invariants as walks.
 */

import { createAxeChecker } from './a11y.mjs'
import { contractForFeature } from './markup-contract.mjs'
import { createRunner, dismissFileChoosers } from './runner.mjs'
import { walkBounds } from './walk-config.mjs'
import { walkFeature } from './walk.mjs'

/**
 * Runs every non-invariant scenario against each target of the feature:
 * Background steps, then the scenario's, in order. A failing step fails its
 * scenario, naming file:line, the step and the target. After every step the
 * markup contract checks the state; a state that breaks it fails the scenario
 * the same way and names the example. Returns one message per failing
 * scenario.
 *
 * @param {any} page A Playwright page.
 * @param {ReturnType<import('./feature.mjs').loadFeature>} model
 * @param {ReturnType<typeof createRunner>} [runner]
 * @param {{ check(page: any): Promise<void> }} [contract] The markup contract
 *   (default: the one of the feature's component).
 * @returns {Promise<string[]>}
 */
export async function runScenarios(
  page,
  model,
  runner = createRunner(),
  contract = contractForFeature(model),
) {
  dismissFileChoosers(page)
  const failures = []
  for (const target of model.targets) {
    for (const scenario of model.scenarios) {
      const world = { page, target, example: undefined }
      for (const step of [...scenario.background, ...scenario.steps]) {
        try {
          await runner.run(world, step.text)
        } catch (error) {
          failures.push(
            `${model.file}:${step.line}: the scenario "${scenario.name}" failed at the step "${step.text}" on the target "${target.name}": ${error.message}`,
          )
          break
        }
        try {
          await contract.check(page)
        } catch (error) {
          failures.push(
            `${model.file}:${step.line}: the scenario "${scenario.name}" reached a state that breaks the markup contract after the step "${step.text}" on the target "${target.name}", example "${world.example}": ${error.message}`,
          )
          break
        }
      }
    }
  }
  return failures
}

/**
 * Runs a loaded feature: the scenarios, then the walks. Returns every
 * failure; an empty list means the feature passes.
 *
 * @param {any} page A Playwright page.
 * @param {ReturnType<import('./feature.mjs').loadFeature>} model
 * @param {{ bounds?: ReturnType<typeof walkBounds>, axe?: ReturnType<typeof createAxeChecker>, contract?: { check(page: any): Promise<void> } }} [options]
 * @returns {Promise<string[]>}
 */
export async function runFeature(
  page,
  model,
  {
    bounds = walkBounds(),
    axe = createAxeChecker(),
    contract = contractForFeature(model),
  } = {},
) {
  const runner = createRunner()
  return [
    ...(await runScenarios(page, model, runner, contract)),
    ...(await walkFeature(page, model, bounds, { runner, axe, contract })),
  ]
}
