/**
 * Loads a feature file for running: its targets, background, scenarios and
 * invariants.
 */

import { checkFeature, formatProblem } from './check.mjs'
import { parseFeature } from '@pathableai/behaviour-specification'
import { createRunner } from './runner.mjs'
import { targetTags } from './target.mjs'
import { registry } from './registry.mjs'
import { patternKinds } from './steps.mjs'
import { targets as declaredTargets } from './targets.mjs'
import { walkKeys } from './walk-plan.mjs'

const kinds = patternKinds(registry)

/**
 * Every Background and Scenario of a feature, Rules included. A Rule's
 * Background steps follow the feature's.
 */
function collect(children, inherited, out) {
  let background = inherited
  for (const child of children) {
    if (child.background) {
      background = [...background, ...child.background.steps]
    }
  }
  for (const child of children) {
    if (child.rule) collect(child.rule.children, background, out)
    if (child.scenario) out.push({ scenario: child.scenario, background })
  }
}

/**
 * Parses, checks and loads a feature. Throws, listing every problem, when the
 * feature fails the lint, the step check or the target contract.
 *
 * @param {string} text
 * @param {string} file
 * @param {import('./target.mjs').Target[]} [targets]
 */
export function loadFeature(text, file, targets = declaredTargets) {
  const problems = checkFeature(text, file, { targets })
  if (problems.length > 0) {
    throw new Error(
      `the feature ${file} cannot run:\n${problems.map(formatProblem).join('\n')}`,
    )
  }
  const { feature } = parseFeature(text, file).document
  const runner = createRunner()
  const named = targetTags(feature).map(({ name }) => name)
  const found = []
  collect(feature.children, [], found)
  const toStep = (step) => ({ text: step.text, line: step.location.line })
  const scenarios = []
  const invariants = []
  for (const { scenario, background } of found) {
    const isInvariant = scenario.tags.some((tag) => tag.name === '@invariant')
    const steps = scenario.steps.map(toStep)
    if (!isInvariant) {
      scenarios.push({
        name: scenario.name,
        line: scenario.location.line,
        background: background.map(toStep),
        steps,
      })
      continue
    }
    // An optional first step of kind given names the example the invariant
    // holds for; checkFeature has already rejected any other non-assertion.
    const first = steps[0] && runner.match(steps[0].text)
    const given = first && kinds.get(first.pattern) === 'given'
    const example = given
      ? first.args.find((arg) => arg.parameterType.name === 'example')
      : undefined
    invariants.push({
      name: scenario.name,
      line: scenario.location.line,
      example: example ? example.getValue(null) : null,
      steps: given ? steps.slice(1) : steps,
    })
  }
  return {
    file,
    name: feature.name,
    targets: named.map((name) =>
      targets.find((target) => target.name === name),
    ),
    walkKeys: walkKeys(feature.tags),
    scenarios,
    invariants,
  }
}
