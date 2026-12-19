# Mutation testing

The `Mutation testing` check validates the React unit tests themselves. It
breaks the React source on purpose, one small change at a time (a mutant), and
runs the unit tests. A test that never fails when the code it covers is broken
protects nothing. The check runs in Vitest with jsdom, with no browser, and
every job finishes in minutes.

## The principle

A package's mutation testing is killed by that package's own framework tests,
the tests developers write and run in the package they work in. The Gherkin
behaviour specifications are the definition of behaviour shared across
packages, a parity check. They are not what mutation testing runs against. How
parity testing works is designed separately.

## Units

A **unit** is a folder directly under `packages/react/src/components` or
`packages/react/src/internal` whose `__tests__` folder holds at least one
runtime test. Its source is the folder's files outside `__tests__`, and its
tests are the runtime tests in `__tests__`. The plan reads the units from the
tree on every run; there is no list to keep.

Type tests (`*.types.test.ts`) check types at compile time and can never kill
a mutant, so they are left out of both the triggers and the kill rule. The
package-level tests in `src/__tests__` belong to no unit.

## When the check mutates

The plan job compares the head with its merge base with the pull request's
base and decides one outcome, with its reason:

| Change                                                                                                                                                         | Outcome                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| The mutation configuration (`stryker.config.mjs`, `vitest.mutation.config.ts`), `scripts/mutation/`, the workflow, `vitest.config.ts` or a setup file it names | Every unit, head and base                                                               |
| A unit's source, or its runtime tests, added or changed                                                                                                        | That unit; the base too when its source changed, the head alone when only tests changed |
| Anything else: a lockfile, documentation, type tests, package-level tests, deleted tests                                                                       | Skip, and the summary says why                                                          |
| A `merge_group` run                                                                                                                                            | Skip: the pull request's own run already checked the same change                        |
| A manual `workflow_dispatch` run                                                                                                                               | Every unit on the head, no base run; nothing counts as added or changed                 |

There is no scheduled run. A deleted file never triggers a unit.

## The kill rule

A test case is identified by its test file and its full test name (the
enclosing `describe` names and the test name joined with `>`). A renamed
test is a new test case.

- An **added or changed** test case must kill at least one mutant in its unit.
- An **unchanged** test case that killed at least one mutant on the base must
  still kill one on the head; otherwise it has become irrelevant.
- An unchanged test case that killed nothing on the base is listed in the
  summary and does not fail the check. When there is no base run, an unchanged
  test case that kills nothing on the head is listed the same way.

A test case counts as changed when its own `it(...)` or `test(...)` call
differs from the base. A test whose name cannot be read statically, such as
one made by `it.each`, counts as changed when its file changed.

There is no score threshold and no equivalent-mutant exclusion. Each unit's
score and surviving mutants are reported for information only. Inline
mutation-disable comments are forbidden by the no-suppressions rule in
`AGENTS.md`: they could only remove mutants a test could kill.

The base run restores `packages/react/src` to the merge base in the job's
working copy, keeps the head's configuration, scripts and dependencies, runs
the same mutation and then puts the head's source back.

## Time limits

Every job in the workflow has a hard 20-minute timeout. Each unit job also
measures the wall-clock time of its mutation work (head and base) against a
5-minute soft budget. Going over the budget raises a warning and never fails
the job.

## Reading the job summary

`Mutation testing` is the one check to require. It always reports, and fails
when the plan job failed, a planned unit job failed or left no result, or any
test case fails the kill rule. Its summary starts with the outcome and its
reason. A skip says why nothing was mutated. For each unit it shows:

- the test cases that fail the kill rule, with the reason;
- the unchanged test cases that killed nothing;
- the score, the counts of killed, surviving and uncovered mutants, and the
  surviving mutants (file, line, mutator and replacement);
- the wall-clock time against the soft budget.

## Running it locally

Build the styles package first, because component source imports its compiled
CSS, then name the unit:

```bash
pnpm --filter @pathableai/styles build
cd packages/react
MUTATION_UNIT=components/Accordion pnpm test:mutation
```

Stryker writes its JSON report to `packages/react/reports/mutation/`, which is
not committed. The configuration is `packages/react/stryker.config.mjs`, an
oracle path ([Behaviour specifications](behaviour-specifications.md#who-approves)).
The plan, unit and summary scripts are in `packages/react/scripts/mutation/`.
