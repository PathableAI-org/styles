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

## Mutation testing

StrykerJS mutates the behaviour code (`behaviourCode(targets)`, today the
three `Accordion` modules, never `AccordionItem.tsx`) and runs the
specification against each mutant. Only the behaviour harness kills a mutant:
the scenarios, the exhaustive walk of each example and the seeded random runs
on the `react` and `react-controlled` targets, at the bounds of the
conformance runs (`browser/mutation.spec.mjs`, the `mutation` Playwright
project, stopping at the first failure). No React unit test and no
planted-fault self-test runs, and there is no incremental mode. The run
refuses to start when any bound is below `DEFAULT_BOUNDS` (the seed may
differ); the error names the variable.

Stryker builds the instrumented Storybook once and the page picks the active
mutant from `__stryker__.activeMutant`, which the spec sets from
`__STRYKER_ACTIVE_MUTANT__` before the page loads. It runs in place, from the
repository root, because pnpm's per-package `node_modules` are not copied to a
sandbox. Run it after `pnpm --filter @pathableai/styles build` with
`pnpm --filter @pathableai/behaviour-harness test:mutation`.

The `Mutation testing` workflow:

- A plan (`mutation-scope.mjs`) decides what a pull request mutates. It
  skips, and passes with a job summary saying that no behaviour code or oracle
  path changed, when the pull request changes neither (a rename counts by both
  names). It runs in full, mutating all the behaviour code, when the pull
  request changes an oracle path. It runs scoped, mutating only the mutants on
  the lines the pull request changes (the new side of each hunk; a deleted line
  mutates the line at the deletion point; a renamed file counts as all lines
  changed), when it changes only behaviour code.
- In a merge group it passes: the pull request's run was checked.
- It runs in full every week on `main` and on manual dispatch.
- A run is sharded by mutator kind, and no shard holds more than 15 mutants (a
  shard of 30 hit GitHub's 6-hour job limit; shards of 13 to 17 finished in
  2.5 to 5 hours). The plan counts the run's mutants per mutator name with
  Stryker's own instrumenter (a scoped run counts only mutants wholly inside a
  changed range) and packs the names into groups balanced by mutant count, as
  many as the total and the cap need. It then instruments each group as it
  will run, with every other mutator excluded, because Stryker can then keep a
  few mutants an unsharded run drops. A group whose real count exceeds 15
  gives up mutators to a new group until it fits, and each shard reports its
  real count. A mutator with more than 15 mutants is
  split into shards that each carry only it and line ranges cut where none of
  its mutants crosses, because Stryker keeps a mutant only when its node lies
  wholly inside a mutated range: each mutant then lies in exactly one range.
  Overlapping mutants form a block no cut can divide; a block of more than 15
  gets a shard of its own, the other blocks stay within 15, and the plan's
  reason names the oversized shard and its real count. The plan also gives the run's own
  patterns (the whole behaviour code, or the changed ranges), which the summary
  judges against. Every shard mutates its own patterns and mutators, in its own
  parallel job with two Stryker workers. A scoped run with no mutant on the
  changed lines skips. The shard
  reports are merged into the one `Mutation testing` check, which fails when
  any shard job fails or the merged gate fails. The merge keeps each mutant
  once, the copy a shard ran, and judges only the mutants an unsharded run of
  the run's patterns generates; the summary says how many it dropped as
  outside that set. A scoped run's diff is taken from the merge base, and only
  behaviour files the pull request's file list names keep their ranges.
- The job summary (`mutation-summary.mjs`) says whether the run was full or
  scoped and how many shards it merged, and gives the score, the counts
  (killed, survived, timeout, no coverage, errors), every surviving mutant and
  the wall-clock time, from the plan's start to the merge, against a 20-minute
  budget, over or within. The budget is measured, not enforced by a timeout.
  Measured, one unmutated run took about 30 minutes in CI and a surviving
  mutant costs a full run, so the maintainer chose to scope pull requests that
  change only behaviour code and to shard full runs (issue 1168).

The threshold applies to the mutants each run mutates. The score must stay at
or above `breakThreshold` in
[`stryker.config.mjs`](../../packages/behaviour-harness/stryker.config.mjs).
The maintainer set it to 55 from the first full run (issue 1168), which scored
55.88%. Stryker's own `thresholds.break` stays `null`: the gate is
`mutation-summary.mjs`, which recomputes the score without the equivalent
mutants and exits non-zero below `breakThreshold`, failing the job. Stryker's
own exit still fails a crashed run. The configuration is an oracle path, so a
person approves a change to it. Making the check required is a repository
setting, not part of the workflow.

An equivalent mutant is recorded only in `equivalentMutants` in that
configuration, as `{ file, mutator, replacement, start, end, reason }` that
matches exactly one mutant of Stryker's JSON report. The summary leaves a
matched mutant out of the score and lists it with its reason, and fails when an
entry matches no mutant (a stale entry) or more than one. A scoped run skips
an entry that is still a mutant of the whole behaviour code but outside the
run's changed lines; an entry that is no longer a mutant fails every run. An inline
`Stryker disable` comment is a suppression and is forbidden; a unit test fails
on one in behaviour code and on an entry with no reason.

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
  `reference` Playwright project (every spec file except `react.spec.mjs` and `mutation.spec.mjs`), the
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
