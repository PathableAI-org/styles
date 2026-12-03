# Component testing

This documentation describes how this project tests components.

## Start here

- [Tooling and structure](tooling-and-structure.md) describes Storybook, its
  browser tests, and the repository layout.
- [HTML fixtures](fixtures.md) describes the canonical per-state HTML in
  `fixtures/`, the checks that validate it, and the React examples
  paired with it.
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

## React unit tests

The `react-unit` job in CI Full runs `pnpm --filter @pathableai/react test:unit`
after `pnpm --filter @pathableai/styles build`. It is the check for the
**Supported React versions** guarantee in
[`components/react/guarantees.md`](../../components/react/guarantees.md): the
unit tests include the tests that each supported React version is declared and
tested.

It runs when a pull request changes the React package (source, tests,
manifest or test configuration), `fixtures/`, the lockfile, the workspace
file, the shared setup action or the workflow, and on every manual
(`workflow_dispatch`) run. `CI result` requires it, and treats it as passing
when the path filter skips it.
