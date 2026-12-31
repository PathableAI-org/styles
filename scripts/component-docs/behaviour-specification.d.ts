/** Types for the plain JavaScript workspace packages/behaviour-specification/, as far as this workspace uses it. */
declare module '@pathableai/behaviour-specification' {
  interface BehaviourScenario {
    name: string
    steps: Array<{ keyword: string; text: string }>
  }
  /** Reads a specification's text for documentation; throws when it does not parse. */
  export const behaviourOf: (
    text: string,
    file: string,
  ) => {
    name: string
    scenarios: Array<BehaviourScenario>
    invariants: Array<BehaviourScenario>
    deviations: Array<string>
  }
}
