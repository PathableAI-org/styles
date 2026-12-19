# Behaviour specifications

A behaviour specification is the Gherkin file `<slug>.feature` that sits beside
an interactive component page in `components/pages/`. It states the
component's behaviour once, in the shared step vocabulary, so that every
implementation can be run against it. The harness that checks and runs these
files is the private `@pathableai/behaviour-harness` workspace
([README](../../packages/behaviour-harness/README.md)). This page is for
contributors who write or change a specification, a target or a step.

## Writing a feature file

- Put the file in `components/pages/`, named after the page: `accordion.md`
  has `accordion.feature`. The component page check fails a page that is interactive in any package
  (`implementations`) without it.
- Tag the feature with one `@target:<name>` for each conformance target it
  governs. The check fails a feature with no target tag or one that names an
  undeclared target.
- Use `Scenario`, `Background` and `Rule`. Do not use `Scenario Outline`,
  `Examples` or data tables; the lint fails them.
- Write each step in the registry's vocabulary. A step that matches no
  registry pattern, or more than one, fails the check.
- A plain scenario is an example: it runs once against each target, with its
  own steps, and names the state it expects. Name the example with
  `Given the "<name>" example`.
- A scenario tagged `@invariant` is a rule that must hold in every state: the
  harness checks it after every step of every walk. It may use only
  `assertion` steps, after an optional first `Given the "<name>" example` that
  limits it to that example.
- Every state a scenario or walk reaches, on every target, must also be markup
  the component's canonical fixtures contain: no class outside the fixtures
  and the styles class list, no `role`, `hidden`, `aria-*` or `data-*`
  attribute name the fixtures lack, no `style` attribute. The harness checks it
  without a step in the feature; see the markup contract in the
  [harness README](../../packages/behaviour-harness/README.md#running-a-feature).
- Cite references in the feature description, for behaviour and not for code.
- List each deviation from the references in one Feature description paragraph
  that starts exactly `Deviations from the references, each with its reason:`,
  followed by hyphen bullets whose continuation lines are indented. The
  documentation reads that paragraph (`behaviourOf` in
  `@pathableai/behaviour-specification`) and joins each bullet's lines with
  single spaces.

[`components/pages/accordion.feature`](../../components/pages/accordion.feature)
is the worked example.

## What the accordion specification observes

The accordion's toggle rules are observed in both modes, on every target:

- In a single-open accordion, opening a section closes the others, and the
  expanded section can be collapsed.
- In a multiple-open accordion, opening a section leaves the other expanded
  sections open, and closing one collapses and hides only that section: the
  other expanded sections stay expanded and visible, and the collapsed ones
  stay collapsed. Opening it again expands it beside them. A change that
  closes every section, keeps the pressed one open, or closes all but the
  pressed one fails the scenario "Closing a section in a multiple-open
  accordion leaves the others".
- A controlled accordion (the `react-controlled` target) runs the same
  scenarios under a parent that stores each change it reports, so the
  accordion must show each reported change. One that renders its own state
  instead of `expanded`, starting from no expanded section or never updating
  it, fails them.

Behaviour steps observe only what renders, so they cannot see these
differences in `@pathableai/react`'s `Accordion`, which leave the DOM the
same:

- a controlled accordion that also updates its own unused state;
- a single-open accordion whose collapse records an ID that no section has;
- an accordion with no `onExpandedChange` that calls it anyway and throws
  after its state is already set;
- a controlled accordion that renders its own copy of the state, seeded from
  `expanded` and updated with each change it reports: under a parent that
  stores each report, the copy always equals `expanded`. Only a parent that
  refuses or rewrites a change would show it.

They belong to React's own unit tests, which kill a package's mutants without
a browser ([#1512](https://github.com/PathableAI-org/styles/issues/1512)), not
to the specification.

## Declaring a target

A conformance target renders the examples a feature names. Define one with
`defineTarget` in
[`target.mjs`](../../packages/behaviour-harness/target.mjs) as
`{ name, examples, maxOpen?, modules }`, where `examples` maps an example name
to a function that renders it in a Playwright page and `modules` lists the
repository-relative paths of the behaviour modules the target implements (the
`reference` target names none), and add it to
[`targets.mjs`](../../packages/behaviour-harness/targets.mjs). A feature then
opts in with `@target:<name>`. The `reference` target is the harness's
reference accordion behaviour; its examples are named after the canonical
accordion fixtures and render them. A test that needs a faulty target builds
one with `defineTarget` in the test itself and never changes the reference
target or harness code.

## Adding or changing a step

Change the entry in
[`registry.mjs`](../../packages/behaviour-harness/registry.mjs) and its
definition in
[`definitions.mjs`](../../packages/behaviour-harness/definitions.mjs)
together. An entry has a pattern (a Cucumber expression), a meaning and a
kind: `given` names an example, `action` changes the page and `assertion` only
observes it. The runner records every `action` step on the world as
`lastAction`, so an assertion can reason about the action before it. `pnpm
--filter @pathableai/behaviour-harness check` fails an entry with no
definition, a definition with no entry, or a missing meaning or kind.

## Who approves

A person approves every behaviour specification and every new or changed step
before it merges. Code owners enforce this on `components/pages/*.feature`,
[`registry.mjs`](../../packages/behaviour-harness/registry.mjs) and
[`definitions.mjs`](../../packages/behaviour-harness/definitions.mjs).

These and the rest of the behaviour oracle, listed once in
[`oracle.mjs`](../../packages/behaviour-harness/oracle.mjs), are guardrail
paths. The Oracle guard also fails a pull request that changes an oracle path
and behaviour code (the `modules` of the declared targets) together until a
person adds the `oracle-approved` label after the latest push.

## Bounds of the invariant walks

The walks have bounds on sequence length, random runs and panel count, set
with environment variables. The defaults and the cost of raising them are in
the [harness README](../../packages/behaviour-harness/README.md#bounds).

## Strict static analysis

The behaviour code (the `modules` of the declared targets) is held to strict,
type-checked static analysis. The scope is the `files` list of
`packages/react/tsconfig.strict.json`, the single place it is listed. That
tsconfig turns on `strict`, `noUncheckedIndexedAccess` and
`exactOptionalPropertyTypes`, and `eslint.config.js` applies
`typescript-eslint`'s `strictTypeChecked` rules to the same files, beside the
React hooks recommended rules. `pnpm typecheck` runs the strict tsconfig and
`pnpm lint` runs the rules. The harness test `strict-scope.test.mjs` fails when
a declared target's module is missing from the scope, so a new target's modules
must be added to the tsconfig. The behaviour harness's own files are not yet in
the scope ([#1467](https://github.com/PathableAI-org/styles/issues/1467)).

## Running the checks

From the repository root:

- `pnpm --filter @pathableai/behaviour-harness check` checks the step registry
  and every repository behaviour specification, found through the component
  pages' reader. Pass feature file paths after `--` to check only those.
- `pnpm --filter @pathableai/behaviour-harness test` runs the unit tests,
  which launch no browser.
- `pnpm --filter @pathableai/behaviour-harness test:browser` runs the
  `reference` Playwright project (every spec file except `react.spec.mjs`), the
  specifications on the reference target in a real browser, after
  `pnpm --filter @pathableai/styles build`.
- `pnpm --filter @pathableai/behaviour-harness test:browser:react` runs the
  `react` project (`react.spec.mjs`), the specifications on the `react` and
  `react-controlled` targets, after
  `pnpm --filter @pathableai/styles build` and
  `pnpm --filter @pathable/storybook build`.

CI runs the reference target in the "Behaviour harness" job and each React
target in its own job ("Behaviour harness (react target)" and "(react-controlled
target)", about 18 minutes each at the default bounds). `CI result` requires
them all.
