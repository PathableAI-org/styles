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
const literal = (text: string) => text.replace(/[\\*_`]/gu, String.raw`\$&`)

/** One scenario or invariant of a behaviour specification. */
export interface BehaviourEntry {
  readonly name: string
  readonly steps: ReadonlyArray<{
    readonly keyword: string
    readonly text: string
  }>
}

/** A behaviour specification, as far as the section reads it. */
export interface Behaviour {
  readonly scenarios?: ReadonlyArray<BehaviourEntry> | undefined
  readonly invariants?: ReadonlyArray<BehaviourEntry> | undefined
  readonly deviations?: ReadonlyArray<string> | undefined
}

const stepLines = (steps: BehaviourEntry['steps']) =>
  steps.map((step) => `  - ${step.keyword} ${literal(step.text)}`)

const entries = (items: ReadonlyArray<BehaviourEntry>) =>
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
  slug: string,
  behaviour: Behaviour,
  { reactOnlyVerified = false }: { reactOnlyVerified?: boolean } = {},
): string {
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
