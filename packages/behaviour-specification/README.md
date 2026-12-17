# Behaviour specification

`@pathableai/behaviour-specification` is a private leaf workspace. It reads
behaviour specifications (the Gherkin `<slug>.feature` files beside
interactive component pages). It depends on no other workspace, so both the
docs generator and the behaviour harness can depend on it without a cycle.

## Interface

One entry point, `@pathableai/behaviour-specification`:

- `parseFeature`, `featureSteps`, `invariantScenarios`, `featureTags`,
  `lintDocument` and `lintFeature`: the parsing and linting the behaviour
  harness uses.
- `behaviourOf(text, file)`: reads a specification for documentation and
  returns `{ name, scenarios, invariants, deviations }`. `scenarios` are the
  non-`@invariant` scenarios (Rules included) and `invariants` the
  `@invariant` ones, each `{ name, steps: [{ keyword, text }] }` in file
  order, Background steps excluded. It throws an error naming `file` when the
  text does not parse.

## Deviations paragraph

`deviations` come from the Feature description paragraph that starts exactly
`Deviations from the references, each with its reason:`. Each hyphen bullet
with its indented continuation lines, joined by single spaces, is one
deviation. Without the paragraph the list is empty.

## Tests

`pnpm --filter @pathableai/behaviour-specification test`.
