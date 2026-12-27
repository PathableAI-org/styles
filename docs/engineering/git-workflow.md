# Git workflow

This document explains to people how a change moves through Git and GitHub
here: how a consumer need reaches a release, why work is split into risk tiers,
why some pull requests merge on their own and others wait for a person, and
what CI runs. The rules agents follow are stated in
[`.agents/git-workflow.md`](../../.agents/git-workflow.md), which wins where
this page differs. The checks to run before committing are in
[`AGENTS.md`](../../AGENTS.md#before-committing).

## How a consumer need flows

Open delivery issues are the backlog; there is no roadmap file. An
organization-level GitHub Project orders them alongside consumer work in other
PathAble repositories.

1. **File it here.** A consumer that cannot do something with the released
   packages files an issue. A maintainer runs `/pathable-engineering:to-epic` on it
   to make it an epic
   that states the outcome, links the consumer's own issue or pull request and
   proposes a [risk tier](#risk-tiers). [Planning](planning.md) explains how
   larger plans become epics. Issues
   [#262](https://github.com/PathableAI-org/styles/issues/262) (router-aware
   links) and [#264](https://github.com/PathableAI-org/styles/issues/264)
   (blocking modal) are examples.
2. **Land it source-first.** Visual behaviour, classes, tokens and assets land
   in `packages/styles` first. Styling belongs to the styles classes, and the
   React public API and consumer guidance change only when an issue puts them
   in scope.
3. **Record the release.** A pull request that changes anything a published
   package ships carries a changeset, written with the
   [`changeset` skill](../../.agents/skills/changeset/SKILL.md).
4. **Release it.** On `main`, [`publish.yml`](../../.github/workflows/publish.yml)
   opens or updates the `ci: version packages` pull request. When it merges, the
   publish job waits in the protected `npm` environment and publishes after a
   person approves. Merges that release nothing never wait. The publish job
   first runs the accessibility claims check, publishes nothing if it fails or
   writes no report, and attaches the report to the styles GitHub release.
5. **Adopt it.** Renovate in the consuming repository opens the version bump,
   and the consumer uses the new contract, guided by the updated agent guidance.

## What "done" means

A consumer need is done when a published version of `@pathableai/styles` or
`@pathableai/react` contains it, not when its pull request merges, because
merged but unreleased work is invisible to consumers. That is why such a pull
request normally says `Contributes to` rather than `Closes`, and the issue is
closed by hand once the release is published. Adoption in the consumer
repository is tracked in the issue's Completion evidence, not here.

## Pull requests

One pull request carries one independently reviewable change, and its title
becomes the squash commit on `main`, so the title is the durable history. The
body opens with **Decisions for the reviewer**, so a person does not have to dig
a tradeoff, contract change, accepted limitation or outstanding manual check out
of the evidence. A child issue's pull request says `Closes #<n>`. When the
issue has a milestone, the pull request gets it in the request right after the
one that opens it, before any further push or any review or CI result is read.
The
[pull request template](../../.github/pull_request_template.md) lays it out.

## Risk tiers

Process weight follows risk. Each delivery issue and pull request has one tier,
**High**, **Standard** or **Light**, which decides what evidence the work needs
and whether a maintainer must accept the issue before work starts. Agents
propose a tier and may raise one; only the maintainer sets or lowers it.

- **High** work can break a consumer that already depends on the packages, such
  as removing or renaming public API, changing keyboard, focus or ARIA
  behaviour, or reversing consumer guidance. Work that changes the rules agents
  work under (a [guardrail path](#guardrail-changes)) or how a check runs or
  what it accepts is High too, because an agent should not approve changes to
  its own rules or gates. High work gets numbered claims, an independent
  verifier and always a person's approval.
- **Standard** work adds to the public contract or changes what a consumer
  sees, and gets named stories, the accessibility run, screenshots and a
  changeset.
- **Light** work changes nothing a consumer can see.

When in doubt the higher tier applies. A High trigger does not by itself mean a
`major` changeset: a compatible keyboard fix is High with a `patch`. Both
packages are below 1.0.0, so breaking changes currently ship as `minor` with a
breaking-change label and migration notes, as the
[`changeset` skill](../../.agents/skills/changeset/SKILL.md) defines. For
example, [#264](https://github.com/PathableAI-org/styles/issues/264) changes
focus and ARIA behaviour, so it is High, while
[#262](https://github.com/PathableAI-org/styles/issues/262) is Standard if the
existing props and link semantics are untouched and High if the design changes
them.

A class in the styles internal folder is the exception: it belongs to an
internal implementation, which consumers never name, so removing or renaming
it is not High. Moving one out of that folder makes it public, so it is
released on purpose, with a changeset.

[Risk tiers](../../.agents/git-workflow.md#risk-tiers) and
[Process by tier](../../.agents/git-workflow.md#process-by-tier) hold the
triggers, evidence and labels.

### Visual-only styles work

Work that changes only how `packages/styles` renders is judged by what it looks
like, so the [visual review](visual-review.md) runs at every tier for it, and a
change that failed to render is reported as missing rather than passing
silently. A change that also adds React API or behaviour is not visual-only.

## Merge timing

The repository squash-merges, with the pull request title as the commit
subject, through GitHub's merge queue, which `main` requires. A pull request is
either routine or needs a person, and either way it is approved for its head
before it enters the queue. Work that needs a person is exactly High work.
Routine work is approved by the session coordinating its lead, or by the lead
itself when none does, after confirming the tier is not High, review is clean,
CI passed on that head and nothing holds it.

Agent sessions act on GitHub as the code owner's own account, so GitHub cannot
record an approving review from them and enforces none; the written rules are
the only approval gate. For High work, one session asks the person once,
naming the head SHA, and no session re-posts the question; a coordinating
session may send one reminder when the answer blocks other work. The person
answers on the pull request with a review on that head: an approving review
where GitHub allows one, or, because GitHub refuses an approving review from the
pull request's author and agents open pull requests under the person's own
account, a review or comment by that author whose whole body is
`approve <head SHA>`. The lead reads it on GitHub itself, so no session needs
to relay it, and a review on an older head approves nothing unless only merges
of `main` with trivial conflicts came after it. An answer given in a session, or relayed word
for word, still counts. Earlier, a person also approved any pull request that
touched a component-wide rule, carried an unaccepted design decision or
followed an escalation. An unaccepted contract change and an escalation no
documented rule settles still stop for the person, but the person's answer
settles them; it is no longer a second merge approval. A tradeoff the lead has
a recommendation for is decided and listed under "Decided without asking",
and the High approval request asks the person to approve the named head
including those decisions. A
release pull request, the `hold` label and a person's request to wait are
vetoes no agent merges past.

The profile also opts in to the plugin's plan-approved merging, with its mode
`on`. Routine work is approved as above. High work whose plan a person
approved before it started, marked with the `merge:agent` label and a
`Plan approval:` line on its issue or epic, merges without the person's
approval at its head when the plugin's six items hold: the work stayed in
scope, its evidence is intact and nothing stopped for the person. Some High
work always needs the person: the plugin's default person-only classes (among
them guardrail-path changes, new runtime dependencies, contract changes the
issue did not accept and release pull requests), plus changes to how a check
runs and pull requests that need a major changeset. The Oracle guard's
`oracle-approved` label is still a person's.
[Merge timing](../../.agents/git-workflow.md#merge-timing) states the rules.

The lead that owns a pull request enqueues it itself and follows it until it
merges or the queue drops it, so no session orders merges for another. The
queue's request takes no head SHA, so it cannot pin the approved head. The lead
checks the head on GitHub immediately before the request, and a head change
after enqueueing drops the pull request. The few seconds between check and
request stay open; that is the trade-off for merging through the queue at all.
A hook denies any other merge command, as
[Merging in the agent guardrails](../../.agents/guardrails.md#merging)
describes, and whether that hook gets a session in Auto mode past its
classifier is not yet known, so such a session may still need a person to
enqueue. The lead does not poll the queue; it checks back about every 30
minutes, one check-in at a time, which is the one exception to the rule against
rescheduling check-ins. [Merging](../../.agents/git-workflow.md#merging) gives
the exact forms.

- A person may add the `hold` label to keep a pull request from merging.
- Renovate's automerge (configured in [`renovate.json5`](../../renovate.json5))
  is the maintainer's standing exception for dependency updates. It never
  automerges major upgrades, or `react`, `react-dom`, `next` or `@uswds/uswds`,
  so High-tier dependency changes still wait for a person.
- Merging the `ci: version packages` pull request starts publishing to npm,
  which then waits for a person to approve the `npm` environment deployment. A
  person decides both, at every tier.

## Guardrail changes

A pull request that changes the rules agents work under is High, so it waits for
a person: agent instructions and skills, the agent hooks, lint, format and
type-check configuration, `.github/`, Renovate and changeset configuration, the
root `package.json` and the pnpm workspace configuration, `pnpm-workspace.yaml`.
The list lives in code, in `guardrailPaths` in
[`scripts/guardrail-paths.mjs`](../../scripts/guardrail-paths.mjs);
[`.github/CODEOWNERS`](../../.github/CODEOWNERS) lists the same paths and must
change with it. [`.agents/git-workflow.md`](../../.agents/git-workflow.md#guardrail-paths)
states the list for agents.

The behaviour oracle is on that list: the behaviour specifications, the step
registry and definitions, the walk bounds, the target declarations and
contract, the shared axe rules, and (once they exist) the mutation-testing
configuration and contract-check rules. They define what every interactive
implementation is judged against, so a person reviews them. A change that
touches the oracle and the behaviour code it judges in one pull request is the
case where an agent could move the goalposts to fit its code, so the Oracle
guard also blocks it until a person adds the `oracle-approved` label after the
latest push, and the pull request carries `oracle-change`, which makes it need
a person at [Merge timing](#merge-timing).

## The flow

One lead session does the work and runs the reviews as subagents, all on local
commits, as [Orchestration](orchestration.md) explains. It pushes and opens the
pull request only when the reviews are clean, gets the approval its tier needs,
enqueues it and follows it until it merges. It updates from `main` only when it
must ([Keeping up to date](#keeping-up-to-date)).

## Keeping up to date

Updating from `main` changes the head SHA. Rather than re-review and re-approve
every update, an approval and the earlier clean review keep covering the pull
request when every later commit is a merge of `main` and each conflict in them
was trivial. Any other conflict resolution gets a review round and a new
approval, and High work that merges `main` in is verified again, because a
verification result is an observation of one SHA. Merges are made locally and
checked, never through GitHub's "Update branch" button.
[Approval and review across merges of `main`](../../.agents/git-workflow.md#approval-and-review-across-merges-of-main)
states the rule.

Updating every open pull request on each move of `main` would repeat the merge,
the checks and CI for each of them every time one merges, and GitHub's queue
already tests each against `main`. So a pull request updates only when GitHub
reports a conflict, when the queue drops it, or when the queue refuses a branch
that is behind. [Keeping up to date](../../.agents/git-workflow.md#keeping-up-to-date)
states the rule, and [Parallel delivery](orchestration.md#parallel-delivery)
explains the queue.

### Checks after a merge

A merge of `main` brings in every change `main` made, so routing the check pass
by all the changed paths made it almost a full pass: over 4.5 hours on pull
request #1613, before the slow checks were made faster. Yet each of those
changes had already passed its own full CI, and the merge group runs every job
on the branch merged with `main` before anything lands. The new risk is where
the two sides meet. So after a merge the local pass runs the fast checks and
the builds, and a slower check only for files both sides changed, files with a
conflict or a hand edit in the merge, and the branch's own new work. A script
computes the files, so no one judges by hand what the merge could affect.
Hot-spot `README.md` files change on both sides of almost every merge and no
slower check reads them, so they do not count. The styles Storybook tests are in
no CI job, so nothing later would find what they miss: they always run, and take
about two minutes. The fast checks and builds always run too, whatever the paths. That costs a few minutes even on a branch that
changes only documentation, whose own checks are shorter.

The rule gives up some local coverage. When `main`'s change and the branch's
change break each other through files only one side touched, the local pass
does not see it. The pull request's own CI, which tests the branch merged with
`main`, finds it when the branch's paths select the job, and otherwise the
merge group does. A failure found only in the group drops the pull request,
costs a new enqueue and can hold up the other entries in the group, up to five
in all.
[Check pass after a merge](../../.agents/git-workflow.md#check-pass-after-a-merge)
states the rule.

## CI checks

`ci-full.yml` runs on every pull request to `main` (and on demand), and
`docs-deploy.yml` and `publish.yml` on pushes to `main` only. `ci-full.yml`
also runs for each merge-queue merge group, where every job runs, because the
queue needs `CI result` on the merge group itself. It calls
`mutation-testing.yml` and `storybook-quality.yml` as jobs, so they run as part
of it.

- `ci-full.yml`: ESLint and the repository tooling tests, Markdownlint,
  stylelint with the token lint, and Prettier, each (except Markdownlint) only
  when its paths change. Its accessibility claims jobs (see
  [Accessibility claims](../testing/accessibility-claims.md)) run when a pull
  request changes component pages, fixtures or styles source, and on every
  manual run and push to `main`; on a pull request they check only the
  components the change affects, and on a push, manual run or merge group every
  one. Its `fixtures-*` jobs run every fixture check once, in parallel, when
  the fixtures' inputs change ([Fixtures in CI](../testing/fixtures.md#in-ci)).
  `CI result` requires them and treats a skip as passing.
- The `Oracle guard` job of `ci-full.yml`, on every pull request to `main`
  and merge group. A pull request to another branch is not guarded; the pull
  request that later brings its changes to `main` is. It fails a pull request that changes the behaviour oracle and
  behaviour code together until a person's `oracle-approved` label, added after
  the latest push, is on it; the decision is
  `packages/behaviour-harness/oracle-guard.mjs`. A label event starts no CI
  Full run, so `oracle-guard.yml` ("Oracle guard label") waits for the head's
  CI Full run to finish when `oracle-approved` is added or removed, then
  re-runs only that job and the jobs that need it. A person can also re-run
  the failed jobs by hand.
- The `Mutation testing` job: `mutation-testing.yml`, called by CI Full on every
  pull request to `main`, merge group and manual run
  ([Mutation testing](../testing/mutation-testing.md)). The workflow runs on
  its own only for a pull request based on another branch.
- The `Storybook quality` job: `storybook-quality.yml`, called by CI Full on
  the same events, runs the styles Storybook build when anything it is built
  from changes (and always on a merge group or manual run). A pass proves the
  documentation builds, not that it is accessible: axe runs on the fixture HTML
  in `fixtures-axe`.
- `docs-deploy.yml`: on `main`, the token lint and the styles Storybook build,
  published to GitHub Pages with the `/styles/` base path.

A few checks stay off with `if: false`, each with its reason beside it in the
workflow: the component-page checks in `storybook-quality.yml` (they pass, and
stay off until a maintainer turns them on), the accessibility test run and
records-cache steps in `docs-deploy.yml`, and the folders in
`AXE_DEFERRED_FOLDERS` that `fixtures-axe` skips, each with a maintainer's
acceptance and a tracking issue.

The `@pathableai/react` public API and consumer guidance are not changed unless
an issue puts them in scope (see "Retained but deferred" in
[GLOSSARY.md](../../GLOSSARY.md), which says why React is no longer
deferred). CI still runs its checks in `ci-full.yml`:
`agent-guidance`, `bundler-smoke`, `react-inventory`, `react-unit` (including
the [supported React versions tests](../testing/README.md#react-unit-tests))
and `react-parity` ([the parity check](../testing/fixtures.md#the-parity-check),
[the server-safe check](../testing/fixtures.md#the-server-safe-check) and
[the CSS coverage check](../testing/fixtures.md#the-css-coverage-check)). The
workflow lists the paths that trigger each, and `CI result` requires them.

The `main` ruleset requires one check, the aggregate job `CI result`, which
covers every other job in `ci-full.yml`, including `Oracle guard`,
`Mutation testing` and `Storybook quality`, and treats skipped jobs as
passing. The jobs it leaves out run after a merge and cannot gate one (Docs
Deploy and Publish), or are kept disabled by a maintainer (the Component pages
job of `storybook-quality.yml`). The guard, mutation and Storybook jobs keep
their own skip rules. Required code-owner review is off.

## Corrections

A decision discovered during implementation goes back to its owner: private
implementation details to the pull request, a public contract or verification
claim to the delivery issue (updated before work continues), and scope to the
maintainer. This keeps product decisions out of implementation diffs, where a
reviewer would miss them. A merge renews no approval or evidence; the
[corrections table](../../.agents/git-workflow.md#corrections) says what is
repeated.
