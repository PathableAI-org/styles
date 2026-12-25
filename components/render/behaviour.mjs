/**
 * The generated Behaviour section of a page interactive in React: the scenarios,
 * invariants and deviations of its behaviour specification, written from the
 * plain object `behaviourOf` (`@pathableai/behaviour-specification`) returns.
 * The function is pure so the Storybook target can reuse it.
 */

/**
 * The text with CommonMark's emphasis and code characters escaped, so that the
 * rendered Markdown reads exactly as the specification does.
 */
const literal = (text) => text.replace(/[\\*_`]/gu, String.raw`\$&`)

const stepLines = (steps) =>
  steps.map((step) => `  - ${step.keyword} ${literal(step.text)}`)

const entries = (items) =>
  items.flatMap((item) => [
    `- **${literal(item.name)}**`,
    ...stepLines(item.steps),
  ])

/**
 * The `### Behaviour` section for the page `slug`, from
 * `{ scenarios, invariants, deviations }`. The deviations subsection is
 * written only when there is at least one deviation. With `reactOnlyVerified`
 * the opening names `@pathableai/react` alone: the page's styles
 * implementation is static and outside the specification.
 */
export function renderBehaviour(
  slug,
  behaviour,
  { reactOnlyVerified = false } = {},
) {
  const verified = reactOnlyVerified
    ? 'the `@pathableai/react` implementation is'
    : "each package's implementation is"
  const deviations = behaviour.deviations ?? []
  return [
    '### Behaviour',
    `The behaviour specification, \`${slug}.feature\`, states this behaviour; ${verified} verified against it.`,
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
