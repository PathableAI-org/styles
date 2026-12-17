/**
 * Reads a behaviour specification for documentation.
 */

import { parseFeature } from './parse.mjs'

const DEVIATIONS_HEADING =
  'Deviations from the references, each with its reason:'

/**
 * @typedef {{ keyword: string, text: string }} BehaviourStep
 * @typedef {{ name: string, steps: BehaviourStep[] }} BehaviourScenario
 */

/**
 * Every Scenario of a feature in file order, Rules included.
 *
 * @param {any[]} children
 * @returns {any[]}
 */
function scenariosIn(children) {
  const found = []
  for (const child of children) {
    if (child.rule) found.push(...scenariosIn(child.rule.children))
    if (child.scenario) found.push(child.scenario)
  }
  return found
}

/**
 * The bullets of the description paragraph that starts with the deviations
 * heading: each `- ` bullet with its continuation lines joined by single
 * spaces.
 *
 * @param {string} description
 * @returns {string[]}
 */
function deviationsIn(description) {
  const paragraphs = description.split(/\r?\n[ \t]*\r?\n/).map((paragraph) =>
    paragraph
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line !== ''),
  )
  const lines = paragraphs.find((each) => each[0] === DEVIATIONS_HEADING)
  if (!lines) return []
  const bullets = []
  for (const line of lines.slice(1)) {
    if (line.startsWith('- ')) bullets.push(line.slice(2).trim())
    else if (bullets.length > 0) bullets[bullets.length - 1] += ` ${line}`
  }
  return bullets
}

/**
 * Reads a specification's text for documentation. Throws an error naming the
 * file when the text does not parse.
 *
 * @param {string} text
 * @param {string} file
 * @returns {{ name: string, scenarios: BehaviourScenario[], invariants: BehaviourScenario[], deviations: string[] }}
 */
export function behaviourOf(text, file) {
  const { document, problems } = parseFeature(text, file)
  if (!document?.feature) {
    const reasons =
      problems.map((problem) => problem.message).join('; ') ||
      'the file holds no Feature'
    throw new Error(
      `${file}: cannot read the behaviour specification: ${reasons}`,
    )
  }
  const { feature } = document
  const scenarios = []
  const invariants = []
  for (const scenario of scenariosIn(feature.children)) {
    const entry = {
      name: scenario.name,
      steps: scenario.steps.map((step) => ({
        keyword: step.keyword.trim(),
        text: step.text,
      })),
    }
    const invariant = scenario.tags.some((tag) => tag.name === '@invariant')
    ;(invariant ? invariants : scenarios).push(entry)
  }
  return {
    name: feature.name,
    scenarios,
    invariants,
    deviations: deviationsIn(feature.description ?? ''),
  }
}
