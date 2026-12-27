---
name: orchestrate
description: Lead one PathAble design-system delivery issue through local implementation, independent local review and verification appropriate to its risk tier, and a single pull request, which the lead enqueues in the merge queue once it is approved, by a person for High work and otherwise by its coordinating session or itself.
---

# Lead a delivery issue

The loop itself is the shared `orchestrate` skill from the `pathable-engineering`
plugin. Load it (`pathable-engineering:orchestrate`) and follow it, with this
repository's profile at [`.agents/orchestration.yml`](../../orchestration.yml).
This file holds only what the shared skill leaves to this repository: how a
delivery issue becomes the confirmed task, the styles fields in the brief and
requests, the visual capture, and release and wrap-up.

Read the lead's rules in [`.agents/orchestration.md`](../../orchestration.md)
and the tier and merge rules in [`.agents/git-workflow.md`](../../git-workflow.md)
first. The delivery issue owns the accepted outcome, scope, contract impact,
claims and implementation approach. The shared skill owns the loop: the
round's steps, delegation, the stop points, the common request fields, the
findings format, the Evidence section, when to resume an implementer and each
role's model and effort. `.agents/orchestration.md` holds only the styles
additions to those, and how to file defects.

## Start

From the person, take the delivery issue number. This is the profile's
`intake`. First compare the loaded plugin's version with the one this
repository's guidance names, and stop or continue as
[Plugin version](../../orchestration.md#plugin-version) says.

1. Read the issue and its risk tier. When it is a child issue (it has a
   `parent` in `gh api repos/PathableAI-org/styles/issues/<n>`, or a "##
   Parent" link), read the parent epic too: its Outcome, Out of scope and
   Contract impact are accepted scope context, and the child's "What to build",
   Contract impact subset and Acceptance criteria define what this pull request
   must deliver; a parent item assigned to another child is not owed here.
   The filed issue is confirmed scope: check yourself, without asking the
   person, that its outcome, scope, contract impact, dependencies, claims and
   implementation approach are sufficient. Draft any claims it lacks from its
   acceptance criteria and record them under `Decided without asking` as
   `drafted-claims`; stop only for an outcome, scope or acceptance criterion
   the issue does not state, as the shared skill's Start says. For High new
   behaviour, stop unless
   a maintainer has accepted the issue. Raise an understated tier and record
   it under `Decided without asking`; never lower one. For a component that
   embeds another component or is embedded in one, read both component pages
   in `components/`; settle any conflict between
   their guarantees before briefing, or stop at the
   [stop point](../../orchestration.md#stop-points) when
   settling it needs a design trade-off.
2. Find an existing pull request linked to the issue and resume it, or branch
   from current `origin/main` as `<type>/<short-slug>`.
3. Tell the person which tier row applies and which subagents run.

When you propose a split, never create a specification stack inside the
repository.

## Round

Follow the shared skill's Round. These are the styles additions to its steps:

- **Build.** Name each checker pass in the round summary, in one short clause.
- **Select.** The verifier runs for High work, as the profile's
  `task-properties` sets. The visual reviewer is decided by the
  [visual capture](#visual-capture), never by hand.
- **Push.** The Evidence section also lists each seam check with its
  red-on-base and green-on-head result, or its not-applicable reason, and the
  visual capture verdict line for each round. Open the pull request with the
  matching risk label.
- **Merge or hand off.** Decide whether the pull request is routine or needs
  a person (High), as
  [Merge timing](../../git-workflow.md#merge-timing)
  defines, and record it with the trigger that matched under Tier in the pull
  request body; when unsure, it is High. Once every CI check on the head has
  passed, get its [approval](../../git-workflow.md#approval): for High, from
  the person, naming the head SHA and covering its `Decided without asking`
  entries (a stop point), asked once by one session and answered by the
  person's review on that head or their relayed answer; otherwise from the
  coordinating session your prompt names, or give it yourself when none
  coordinates you, after the same confirmations, and record it in the body.
  Then enqueue it yourself straight away with the exact `merge-async`
  request, which runs without a permission prompt, and follow it until it
  merges or is dropped, as [Merging](../../git-workflow.md#merging) sets.
  Under a coordinating session, also follow "Leading under a coordinating
  session" in the shared skill's `parallel-delivery.md`.
  Merge `origin/main` only as
  [Keeping up to date](../../git-workflow.md#keeping-up-to-date) sets; this
  replaces "Keeping up to date" in the shared skill's `merging.md`. Once it
  has merged, give its URL to your coordinating session, or to the person when
  none coordinates you.

## Requests

The shared skill's common fields, plus:

- **Visual reviewer**: `task`, `capture: <manifest path>` and, from round 2,
  `previous capture: <path to the previous round's manifest, or none>`.
- **Comment reviewer**: the common fields only. Leave out `task`, which it does
  not take.
- **Verifier**: take its `claims` from the accepted issue.

## Visual capture

The visual reviewer's `prepare` step. Never judge by hand whether a diff needs
a visual review; the classifier (`scripts/visual-capture/classify.mjs`) owns
the rule. Run
`node scripts/visual-capture.mjs --base <base SHA> --head <local head SHA> --classify`
first (no build, about a second) and quote its verdict line in the round
summary. On exit 3, no review is required: record the verdict and stop, with
no capture and no visual reviewer, for any work. On exit 0, run the capture
script yourself; no subagent takes the screenshots. Run it in the background,
with its output sent to a log file:

```sh
mkdir -p <scratchpad>/visual-capture
node scripts/visual-capture.mjs --base <base SHA> --head <local head SHA> \
  --out <scratchpad>/visual-capture/round-<n> \
  > <scratchpad>/visual-capture/round-<n>.log 2>&1
```

When it finishes, read only the script's summary lines (the manifest path, the
`Verdict:` line, the counts and any error lines) from the end of the log.
Never read the screenshots, the manifest's contents or the full log. The
script exits non-zero whenever the manifest has any `errors` entry, so a
non-zero exit is not a failed run. When it writes a manifest, pass it to the
visual reviewer even if it reports errors: a head that does not build is the
reviewer's blocking finding, and a single capture error is a
`missing-capture` finding you answer by re-running the capture. Re-run once
only when the script writes no manifest; a second run with no manifest is a
stop point.

You may narrow or override the automatic selection with `--fixture` and
`--viewport`, stating why in the round summary. Answer a `missing-capture`
finding by re-capturing for the next round with `--fixture` naming the
automatic selection plus the named file, or with a justification.

Start the visual reviewer when the verdict line says `review`, or by your own
choice for any other verdict. For visual-only styles work you always make that
choice, whatever the verdict: the visual review is its evidence, so a verdict
other than `review` there means the expected change did not render, and the
reviewer reports it as `missing`. Otherwise, on `no-render-change` and
`no-difference`, record the verdict and the capture summary as the round's
visual evidence and start no reviewer.

## Implementer brief

The shared skill's brief, plus these fields (the profile's `brief-extras`):

```text
acceptance: <Section 508 and defect checks the visual reviewer applies that bear on the change, for a rendering path; or none>
seam: <the seam under test, from the delivery issue's agreed verification seams, or none (with why)>
```

For `acceptance:`, name the rules that bear on the change from
[Priorities](../visual-reviewer/priorities.md) and
[Delegating implementation](../../orchestration.md#delegating-implementation).
`quick checks` never name a full Storybook suite or a full fixture or
component-page run: those stay with the checker.

## Check request

The shared skill's check request, plus `acceptance` and `tamper` (the
profile's `request-extras`):

```text
branch: <checked-out branch>
checks: <every check AGENTS.md routes for the changed paths and every check the tier's evidence list requires, as commands in order>
stages: <the same checks sorted into the profile's checks.stages, fast to slow, each stage marked together or in order>
acceptance: <the brief's acceptance items, each with the fixture folders or story IDs to probe it on; or none>
tamper: node scripts/test-changes.mjs --base <base SHA>
red on base: <the script's --base, --build, --check and paths, or not applicable: <reason>, with the seam checks to run with --expect green>
```

Pick `checks` from both lists the profile's `checks.routing` names: the checks
[`AGENTS.md`](../../../AGENTS.md#before-committing) "Before committing" routes
for the changed paths, plus every check the work's tier requires in
[Evidence by tier](../../git-workflow.md#evidence-by-tier) (for example `pnpm --filter @pathableai/react check:package`
and `check:types` for Standard React changes).

`stages` sorts those checks into the profile's `checks.stages`: fast checks
that need no build (lint, typecheck, tooling and component pages workspace
tests), then builds and package checks (with the React unit tests, which
import the built styles CSS), then the browser suites: the fixture checks
and the accessibility claims tests together, then the accessibility claims
check (`check:claims:sharded`) alone, because its shards use every vCPU, then
the styles Storybook tests alone, because they rebuild the styles package, and last the
React behaviour walks alone, because they read the builds, use every vCPU and
take the longest. It never adds or drops a check. The checker runs every check of a stage even after one
fails; when any of them fails, it starts no later stage and reports each
check of every later stage `not run`. For example, a change to
`packages/styles/src/**/*.scss` routes `pnpm lint` in the first stage;
`pnpm build` and `pnpm check:agent-guidance` in the second; the fixtures
`check` and `test` and the claims tests, `test:claims`, in the third; the
claims check, `check:claims:sharded`, in the fourth;
`pnpm test:storybook-styles` in the fifth; and the React behaviour
walks in the sixth. A lint failure there stops the pass before any browser
suite starts.

The first full pass on a branch takes every check routed for the whole task
diff. Once a full pass has passed every check on a commit, each later pass,
such as one for an answer to findings or an advisory fix, is a fix round:
route `checks` and `stages` for the paths changed since that full pass's
commit, as the shared skill's scoped fix rounds say, and carry the other
checks' results forward. A tier's check from Evidence by tier runs in a fix
round only when those paths route it, by its `AGENTS.md` row or, with no
row, by the condition its item names, as that section says. A fix that touches
only Markdown guidance therefore routes only `pnpm lint` and re-runs no browser
suite, unless an `AGENTS.md` row lists its path: a Markdown file in
`packages/behaviour-harness/`, for example, routes the React behaviour walks.
After merging `origin/main` in, run a merge pass instead of a full pass: take
`checks` and `stages` from `node scripts/merge-pass.mjs --full-pass <SHA>` as
[Check pass after a merge](../../git-workflow.md#check-pass-after-a-merge)
sets, and record the checks it carries forward. Run a full pass again when the
branch changes the stages or the routing.

`tamper` is the tamper flag, sent on every check request, fix rounds
included, always with the branch's base, and never listed in `checks`. The
checker runs it with the first stage. The checker reports its flags on its own reply line. A flag is a
question, not a failed check, and the shared skill's line between asking and
deciding answers it:

- A moved test, a changed test path, a stricter assertion, or a changed
  snapshot or fixture that is regenerated output the task's claims predict,
  is decided without asking: record it under `Decided without asking` as
  `test-move` or `regenerated-output`.
- A deleted, skipped or loosened test, check or accessibility claim, and any
  other change that weakens protected evidence, is put to the person once
  (`weakens-check`). A test-only branch in source counts as weakening: the
  tests then observe code that behaves differently from what ships. A new
  runtime dependency is decided or asked as the shared skill's dependency
  rules say.

Record each flag on the Evidence section's `Test changes:` line, with the
person's answer or "decided without asking". A flag already answered for the
same change is not asked again.

`red on base` is required whenever the work adds or changes a check at an
agreed seam (a fixture check, a CSS or Storybook contract test, a
component-page check or a unit test). `--base` is the branch's base SHA. The
paths are the new or changed test and fixture paths only, never the
implementation. Seams observed by screenshot stay with the visual reviewer.

## Release and wrap-up

After a changeset pull request merges, report any open `ci: version packages`
pull request. When the pull request has merged, summarize the review results
and checks, and name
the [drift review](../../drift-review.md#areas) areas the merged
diff touched, by matching its changed paths against each area's pathspecs, so
a person can choose whether to review one early. File nothing.
