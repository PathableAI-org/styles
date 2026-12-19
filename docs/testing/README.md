# Component testing

This documentation describes how this project tests components.

## Start here

- [Tooling and structure](tooling-and-structure.md) describes Storybook, its
  browser tests, and the repository layout.
- [HTML fixtures](fixtures.md) describes the canonical per-state HTML in
  `fixtures/`, the checks that validate it, and the React examples
  paired with it.
- [Accessibility claims](accessibility-claims.md) describes the claims a static
  component page declares, the families they fall into, how each is decided
  and how to run the check.
- [Behaviour specifications](behaviour-specifications.md) describes how to
  write a feature file for an interactive component, declare a target, add a
  step and run the behaviour harness.
- [Mutation testing](mutation-testing.md) describes the `Mutation testing`
  check that validates the React unit tests: its units, triggers, kill rule,
  time limits and job summary.
- [Bundler smoke builds](bundler-smoke.md) describes the Vite and webpack
  builds of the packed packages and the CSS they must emit.

## The testing model

The project uses several complementary forms of evidence:

| Evidence                       | Primary question                                                                |
| ------------------------------ | ------------------------------------------------------------------------------- |
| Fixed Storybook stories        | Does every supported state have a deterministic example?                        |
| Storybook `play` tests         | Can a user operate the component and observe the expected result?               |
| Shared behavior validations    | Do equivalent implementations preserve the same contract?                       |
| Automated accessibility checks | Does the rendered fixture or story contain detectable accessibility violations? |
| Package-specific tests         | Does the framework API and implementation work correctly?                       |
| Application E2E tests          | Can a user complete a product workflow?                                         |

No single row replaces the others. Use the smallest test layer that can prove
the requirement without coupling the test to irrelevant implementation detail.
The shared `plan-verification` and `review-evidence` skills, from the
`pathable-engineering` plugin, hold the general practice for choosing and
judging evidence; this repository's evidence channels are in the
[`.agents/verification-harness.md`](../../.agents/verification-harness.md#evidence-channels).

## React unit tests

The `react-unit` job in CI Full runs `pnpm --filter @pathableai/react test:unit`
after `pnpm --filter @pathableai/styles build`. It is the check for the
**Supported React versions** guarantee in
[`components/react/guarantees.md`](../../components/react/guarantees.md),
next to the checks for the other React guarantees in
[React examples](fixtures.md#react-examples). Its supported-version tests check
that the React version the package README states matches the `react` and
`react-dom` peer ranges and the README's peer dependency list. The whole suite
runs against the single React version in the lockfile; no test yet checks that
version against the declared range.

It runs when a pull request changes the React package (source, tests,
manifest or test configuration), the styles package (the React source imports
its built CSS), `fixtures/`, the root manifest, the lockfile, the workspace
file, the shared setup action, the Node version file (`.node-version`) or the
workflow, and on every manual (`workflow_dispatch`) run and merge-queue (`merge_group`) run. `CI result`
requires it, and treats it as passing when the path filter skips it. A merge
group skips no job by path: the queue needs `CI result` on the merge group
itself.
