# Behaviour harness

`@pathableai/behaviour-harness` is a private workspace package. It parses,
lints and checks [behaviour specifications](../../GLOSSARY.md) (the Gherkin
`<slug>.feature` files beside interactive component pages) against the step
registry and the declared conformance targets. It runs no browser. No
workspace depends on it; root scripts and CI call it.

Terms: [Behaviour specification](../../GLOSSARY.md),
[Conformance target](../../GLOSSARY.md) and
[Step vocabulary](../../GLOSSARY.md).

## Feature-file rules

The lint fails a file that:

- does not hold exactly one `Feature`;
- uses a `Scenario Outline` (or `Scenario Template`) or `Examples`;
- uses a data table;
- is not valid Gherkin.

Doc strings, `Rule` and `Background` are allowed. Every step, `Background`
included, must match exactly one registry pattern; keywords are ignored. A step
that matches none is an undefined step, and one that matches several is
ambiguous.

## The step registry

[`registry.mjs`](registry.mjs) is the one place a step's meaning is documented:
each entry gives a Cucumber-expression pattern and its meaning, and the
parameter types the patterns use. [`definitions.mjs`](definitions.mjs) holds
each step's implementing definition, keyed by pattern. `pnpm check` fails when
an entry has no definition, a definition has no entry, a meaning is empty, a
pattern repeats or is not a valid expression.

To add or change a step, change the entry in `registry.mjs` and its definition
in `definitions.mjs` together. A person approves every new or changed step, in
the pull request, before it merges.

## Targets

A conformance target is `{ name, examples }`, where `examples` maps an example
name to a function that renders it in a page. `defineTarget` in
[`target.mjs`](target.mjs) validates the shape; [`targets.mjs`](targets.mjs)
lists the declared targets.

A feature declares the targets it governs with feature-level
`@target:<name>` tags. The contract check fails when a tag names an undeclared
target, when a feature declares no target, or when a step names an example
(`the "Name" example`) that a declared target does not provide.

## Commands

From the repository root, or with `--filter @pathableai/behaviour-harness`:

- `pnpm --filter @pathableai/behaviour-harness test` runs the package's tests.
- `pnpm --filter @pathableai/behaviour-harness check` checks the registry
  against its definitions. Pass feature file paths after `--` (or run
  `node check.mjs <file>...` here) to also lint them, check their steps and run
  the contract check. It exits 1 and prints `file:line: message` for each
  problem.

Both run in `pnpm test:tooling`.
