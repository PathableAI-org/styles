# Git workflow

This document explains to people how a change moves through Git and GitHub
here: how a consumer need reaches a release, why work is split into risk
tiers, why some pull requests merge on their own and others wait for a
person, and what CI runs. The rules agents follow (branches, pull requests,
the tier triggers and evidence, merge timing, guardrail paths, keeping up to
date, corrections) are stated in
[`.agents/git-workflow.md`](../../.agents/git-workflow.md); where this
document and that file differ, that file wins. The checks to run before
committing are in [`AGENTS.md`](../../AGENTS.md#before-committing).

## How a consumer need flows

Open delivery issues in this repository are the backlog; there is no roadmap
file. An organization-level GitHub Project orders them, alongside consumer work
in other PathAble repositories.

1. **File it here.** A consumer that needs something it cannot do with the
   released packages files an issue in this repository. A consumer may file a plain issue; a
   maintainer runs `/to-spec` on it (the
   [`to-spec` skill](../../.agents/skills/to-spec/SKILL.md)) to make it a
   spec. [Planning milestones and draft specs](planning.md) explains, for
   people, how a milestone is planned into draft specs and how each becomes a
   spec. The spec states the outcome, links the consumer's own issue or pull request, and
   proposes a [risk tier](#risk-tiers). Issues
   [#262](https://github.com/PathableAI-org/styles/issues/262) (router-aware
   links) and [#264](https://github.com/PathableAI-org/styles/issues/264)
   (blocking modal) are examples: each describes current behaviour in a named
   release, the consumer's use case, and what "done" looks like.
2. **Land it source-first.** New visual behaviour, classes, tokens and assets
   land in `packages/styles` first.
   React is deferred during the current refactor and changes only when an issue
   explicitly puts it in scope. In that separate scope, an adapter change still
   begins from the existing styles contract; a change that only adds React
   ergonomics over that contract can land in `packages/react` alone.
3. **Record the release.** A pull request that changes anything a published
   package ships carries a changeset, written with the
   [`changeset` skill](../../.agents/skills/changeset/SKILL.md).
4. **Release it.** On `main`, [`publish.yml`](../../.github/workflows/publish.yml)
   opens or updates the `ci: version packages` pull request. Once that pull
   request merges, the workflow's publish job waits in the protected `npm`
   environment, and publishes the new versions to npm when a person approves
   it. Merges that release nothing never wait for approval. The publish job
   first runs the accessibility claims check and publishes nothing when it
   fails or writes no report, and it attaches the report to the styles GitHub
   release.
5. **Adopt it.** Renovate in the consuming repository opens the version bump.
   The consumer then uses the new contract, guided by the updated agent
   guidance.

## What "done" means

A consumer need is done when a published version of `@pathableai/styles` or
`@pathableai/react` contains it, not when its pull request merges. Merged but
unreleased work is invisible to consumers. The issue's Completion evidence
section names the release and the stories or checks that prove the behaviour;
adoption in the consumer repository is tracked there, not here. That is why a
pull request for a consumer need normally says `Contributes to` rather than
`Closes`, and the issue is closed by hand once the release is published.

## Pull requests

One pull request carries one independently reviewable change, and its title
becomes the squash commit on `main`, so the title is the durable history. The
body opens with **Decisions for the reviewer**: a short list of what the
reviewer has to decide or accept (a tradeoff, a contract change, an accepted
limitation, work beyond scope, an evidence substitution or an outstanding
manual check), so a person does not have to dig it out of the evidence. The
[pull request template](../../.github/pull_request_template.md) lays the body
out.

## Risk tiers

Process weight follows risk. Each delivery issue and each pull request has one
tier, **High**, **Standard** or **Light**, which decides what evidence the work
needs and whether a maintainer must accept the delivery issue before work
starts. Agents propose a tier and may raise one; only the maintainer sets or
lowers it.

- **High** work can break a consumer that already depends on the packages:
  it removes or renames public API (a token, a class, a React export or prop,
  an entry point), changes a dependency range in a breaking way, changes
  keyboard, focus or ARIA behaviour, reverses consumer agent guidance, or
  needs a major changeset. Work that changes the rules agents work under
  (a [guardrail path](#guardrail-changes)) or how a check runs or what it
  accepts is High too, because an agent should not approve changes to its own
  rules or gates. High work gets numbered claims, an independent verifier
  and always a person's approval; new High behaviour also needs the
  maintainer to accept its claims and approach before work starts.
- **Standard** work adds to the public contract or changes what a consumer
  sees. It gets named stories, the Storybook accessibility run, screenshots
  and a changeset.
- **Light** work changes nothing a consumer can see: documentation, tests,
  tooling, CI, dependency updates and refactors inside a contract.

When in doubt the higher tier applies. A High trigger does not by itself mean
a `major` changeset: a compatible keyboard fix is High with a `patch`. Both
packages are below 1.0.0, so breaking changes currently ship as `minor` with a
breaking-change label and migration notes, as the
[`changeset` skill](../../.agents/skills/changeset/SKILL.md) defines.

Examples: [#264](https://github.com/PathableAI-org/styles/issues/264) (a
non-dismissible Modal with an inert background) changes focus and ARIA
behaviour, so it is High. [#262](https://github.com/PathableAI-org/styles/issues/262)
(router-aware `Link`) adds a composition point; it is Standard if the existing
props and link semantics are untouched, and High if the design changes them.

The trigger table, the minimum tier each changeset bump sets, the evidence
each tier needs and the labels are in
[Risk tiers](../../.agents/git-workflow.md#risk-tiers) and
[Process by tier](../../.agents/git-workflow.md#process-by-tier).

### Visual-only styles work

Work that changes only how `packages/styles` renders, and no behaviour, is
judged by what it looks like. Its evidence is the
[visual review](visual-review.md), which runs at every tier for such work, so
a change that failed to render is reported as missing rather than passing
silently. A change that also adds React API or behaviour is not visual-only,
and source-first sequencing asks for the visual part to land first when it
can.

## Merge timing

The repository squash-merges, with the pull request title as the commit
subject, through GitHub's merge queue, which `main` requires. A pull request
is either **routine** or **needs a person**, and either way it is approved
for its head before it enters the queue. Work that needs a person is exactly
High work, and waits for a person's approval. Routine work is approved by
the session coordinating its lead (a spec or milestone session), or by the
lead itself when none does, after confirming the tier is not High, review is
clean, CI passed on that head and nothing holds it. Either approval keeps
covering the pull request while the only later commits are merges of `main`
with trivial conflicts or none.

Agent sessions act on GitHub as the code owner's own account, so GitHub
cannot record an approving review from them and enforces none; the written
rules are the only approval gate. Earlier, a person also approved any pull
request that touched a component-wide rule, carried an unaccepted design
decision or followed an escalation. Those questions still stop for the
person, but the person's answer settles them; it is no longer a second,
separate merge approval. A release pull request, the `hold` label and a
person's request to wait are vetoes no agent merges past.
[Merge timing](../../.agents/git-workflow.md#merge-timing) states the rules.

Once a pull request is ready and approved, the lead session that owns it
enqueues it itself with one exact `merge-async` request, which runs without a
permission prompt, and follows it until it merges or the queue drops it. No
session orders merges for another: GitHub's queue does that. That request
takes no head SHA, so it cannot pin the approved head. The lead re-reads the
head on GitHub and checks it equals the approved SHA immediately before the
request, the queue builds a merge group and reruns the required checks, and a
head change after enqueueing drops the pull request from the queue. The few
seconds between the check and the request remain open; that is the
trade-off for merging through the queue at all. A hook denies any other
command either merge allow rule could match and any MCP merge call that is
not a squash merge in this repository, and deny rules in
`.claude/settings.json` block auto-merge, as
[Merging in the agent guardrails](../../.agents/guardrails.md#merging)
describes. Whether that hook gets a Claude Code session in Auto mode past its
classifier is not yet known, so such a session may still need a person to
enqueue.

The lead does not poll the queue. It ends its turn and checks back about
every 30 minutes, at most one check-in at a time, until the pull request
merges or is dropped; that is the one exception to the rule against
rescheduling check-ins. GitHub's timeline records `removed_from_merge_queue`
both when a pull request merges and when it is dropped, so a drop is that
event with the pull request not merged. The pinned merge, which names the
head SHA, remains only as the fallback for a `main` without a queue.
[Merging](../../.agents/git-workflow.md#merging) gives the exact forms.

- A person may add the `hold` label to keep a pull request from merging.
- Renovate's automerge (configured in [`renovate.json5`](../../renovate.json5))
  is the maintainer's standing exception for dependency updates. It never
  automerges major upgrades, or `react`, `react-dom`, `next` or `@uswds/uswds`,
  so High-tier dependency changes still wait for a person.
- Merging the `ci: version packages` pull request starts publishing to npm,
  which then waits for a person to approve the `npm` environment deployment.
  A person decides both, at every tier.

## Guardrail changes

A pull request that changes the rules agents work under is High, so it waits
for a person: agent instructions and skills (`.claude/`, `.agents/`,
every `AGENTS.md` and `CLAUDE.md`, and these process documents), the agent
hooks, lint, format and type-check configuration, `.github/`, Renovate and
changeset configuration, and the root `package.json`. The list lives in code,
in `guardrailPaths` in
[`scripts/guardrail-paths.mjs`](../../scripts/guardrail-paths.mjs);
[`.github/CODEOWNERS`](../../.github/CODEOWNERS) lists the same paths and must
change with it. [`.agents/git-workflow.md`](../../.agents/git-workflow.md#guardrail-paths)
states the list for agents.

## The flow

One lead session does the work and runs the reviews as subagents, all on
local commits, as [Orchestration](orchestration.md) explains. It branches from
`main`, has an implementer subagent build the change and a fresh checker
subagent check it, commits, and runs the code, scope and (when needed) visual
reviews, plus a verifier for High work. It answers every finding and repeats
the round until the reviews are clean, and only then pushes and opens the
pull request with its `risk:` label. Once CI passes it gets the pull
request's approval (from the person for High work, otherwise from its
coordinating session or itself), enqueues it in GitHub's merge queue and
follows it until it merges. It updates from `main` only when it must
([Keeping up to date](#keeping-up-to-date)).

## Keeping up to date

Updating from `main` changes the head SHA. Rather than re-review and
re-approve every update, an approval and the earlier clean code review keep
covering
the pull request when every later commit is a merge of `main` and each
conflict in them was trivial: resolved without touching either change's
intent, such as ordering two paragraphs added at the same place. The session
that merged `main` names those conflicts in its report, not on the pull
request. Any other conflict resolution gets a review round of its own and a
new approval. Every merge from `main` is made locally, checked and pushed only
when clean, never through GitHub's "Update branch" button. A verification
result is an observation of one SHA, so High work that merges `main` in is
verified again.
[Approval and review across merges of `main`](../../.agents/git-workflow.md#approval-and-review-across-merges-of-main)
states the rule.

Updating every open pull request on each move of `main` would repeat the
merge, the checks and CI for each of them every time one merges, and GitHub's
merge queue already tests each pull request against `main` in its merge
group. So a pull request updates from `main` only when GitHub reports a
conflict, when the queue drops it (a failed merge group or a conflict with an
entry ahead), or when the queue refuses a branch that is behind. The rule is
the same for every lead, orchestrated or not.
[Keeping up to date](../../.agents/git-workflow.md#keeping-up-to-date) states
the rule, and [Parallel delivery](orchestration.md#parallel-delivery)
explains the queue.

## CI checks

`ci-full.yml` and `storybook-quality.yml` run on every pull request to `main`
(and on demand), and `docs-deploy.yml` on pushes to `main` only.
`ci-full.yml` also runs for each merge-queue merge group (`merge_group`),
where every job runs, as on a manual run, because the queue needs
`CI result` on the merge group itself:

- `ci-full.yml`: ESLint and the repository tooling tests, Markdownlint,
  stylelint (on a pull request, only the changed `.scss` files) with the
  token lint, and Prettier. Each job but Markdownlint runs only when its
  paths change.
  Its claims jobs (see
  [Accessibility claims](../testing/accessibility-claims.md)) run when a pull
  request changes the component pages, fixtures, styles source or build, on
  every manual run and on every push to `main`, where only they run and
  nothing gates the push. `accessibility-claims-affected` first chooses the
  enrolled components to check: on a pull request only those the change
  affects, found by comparing the compiled CSS of the base and the head with
  the changed paths, and on a push, manual run or merge group every one.
  Then `accessibility-claims-declarations` (the runner
  tests, the declarations and the removed-declaration check), a matrix of
  `accessibility-claims (<shard>)` jobs, each running one group of browser
  conditions (skipped when nothing is affected), and `accessibility-claims-report`, which merges their reports
  into the `accessibility-claims-report` artifact. `CI result` requires them
  and treats a skip as passing.
  Its four `fixtures-*` jobs run every fixture check once, in parallel, when
  a pull request changes the fixtures' inputs: `fixtures-static` (markdownlint
  and Prettier on `fixtures/`, the CSS module build tests, html-validate),
  `fixtures-harness` (the harness tests and the contract check),
  `fixtures-axe` and `fixtures-modules`; see
  [Fixtures in CI](../testing/fixtures.md#in-ci). `CI result` requires them.
- `storybook-quality.yml`: the styles Storybook build only, when anything
  the HTML Storybook is built from changes. A pass proves the documentation
  builds, not that it is accessible: axe runs on the fixture HTML in
  the `fixtures-axe` job of `ci-full.yml`.
- `docs-deploy.yml`: on `main`, the token lint and the styles Storybook
  build, which it publishes to GitHub Pages with the `/styles/` base path.

A few checks stay off with `if: false`, each with its reason beside it in the
workflow:

- In `storybook-quality.yml`, the component-page checks
  (`check:component-pages` and `check:component-pages:executed`) and the
  `component-pages` job. Both checks pass: every component page agrees with
  the compiled CSS, and the guarantee check requires every guarantee id a
  story executed to name a guarantee on a page, not every guarantee to have a
  citing test (no story cites one yet). They stay off until a maintainer
  decides to turn them on. In `docs-deploy.yml`, the accessibility test run on
  `main` and the records-cache steps it feeds stay off with them, and also
  need Playwright and an unprefixed Storybook build before they can pass
  there.
- In the `fixtures-axe` job of `ci-full.yml`, axe skips the folders in `AXE_DEFERRED_FOLDERS`, each
  with a maintainer's acceptance and a tracking issue.

The `@pathableai/react` package is retained but deferred (see
[GLOSSARY.md](../../GLOSSARY.md)). CI runs its checks in `ci-full.yml`, in the
`agent-guidance`, `bundler-smoke` and `react-inventory` jobs, which also cover
the styles package or the component pages, and in the two React jobs below;
`fixtures-harness` also builds it for the contract check on React examples. The `react-unit` job builds the styles package and runs the
React unit tests, including the supported React versions tests
([React unit tests](../testing/README.md#react-unit-tests)). It runs when a
pull request touches `packages/react/`, `packages/styles/`, `fixtures/`, the
root manifest, the lockfile, the workspace file, the shared setup action, the
Node version file (`.node-version`) or the workflow, and on every manual run
and merge group, and `CI result` requires it. The
`react-parity` job builds the styles and React packages and runs the parity
check, the server-safe check and
the CSS coverage check for every React example ([the parity check](../testing/fixtures.md#the-parity-check),
[the server-safe check](../testing/fixtures.md#the-server-safe-check),
[the CSS coverage check](../testing/fixtures.md#the-css-coverage-check)). It runs when a
pull request touches `packages/react/`, `fixtures/`, `components/`, the
lockfile, the shared setup action, the Node version file (`.node-version`) or
the workflow, and on every manual run and merge group, and `CI result`
requires it.

The `main` ruleset requires one check, the aggregate job `CI result`, which
covers every other job in `ci-full.yml`, the React jobs included, and treats
skipped jobs as passing. `Storybook result` aggregates
`storybook-quality.yml` the same way but is not required: that workflow runs
on pull requests only, so requiring it would also need a `merge_group`
trigger, or every merge group would wait for it until the queue times out.

## Corrections

A decision discovered during implementation goes back to its owner: private
implementation details to the pull request, a public contract or verification
claim to the delivery issue (updated before work continues), and scope to the
maintainer. This keeps product decisions out of implementation diffs, where a
reviewer would miss them. A merge renews no approval or evidence; the
[corrections table](../../.agents/git-workflow.md#corrections) says what is
repeated.
