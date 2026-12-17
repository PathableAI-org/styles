/**
 * The generated Behaviour section of a React-only page: the scenarios,
 * invariants and deviations of its behaviour specification, written from the
 * plain object `behaviourOf` (`@pathableai/behaviour-specification`) returns.
 * The function is pure so the Storybook target can reuse it.
 */

const stepLines = (steps) =>
  steps.map((step) => `  - ${step.keyword} ${step.text}`)

const entries = (items) =>
  items.flatMap((item) => [`- **${item.name}**`, ...stepLines(item.steps)])

/**
 * The `### Behaviour` section for the page `slug`, from
 * `{ scenarios, invariants, deviations }`. The deviations subsection is
 * written only when there is at least one deviation.
 */
export function renderBehaviour(slug, behaviour) {
  const deviations = behaviour.deviations ?? []
  return [
    '### Behaviour',
    `The behaviour specification, \`${slug}.feature\`, states this behaviour; each package's implementation is verified against it.`,
    '#### Scenarios',
    entries(behaviour.scenarios ?? []).join('\n'),
    '#### Invariants',
    entries(behaviour.invariants ?? []).join('\n'),
    ...(deviations.length > 0
      ? [
          '#### Deviations from the references',
          deviations.map((deviation) => `- ${deviation}`).join('\n'),
        ]
      : []),
  ].join('\n\n')
}
