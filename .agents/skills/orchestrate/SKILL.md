---
name: orchestrate
description: Lead one PathAble design-system delivery issue through local implementation, independent local review and verification appropriate to its risk tier, and a single pull request, which the lead merges when it is routine and a person reviews and merges otherwise.
---

# Lead a delivery issue

Read [Orchestration](../../../docs/engineering/orchestration.md) and
[Git workflow](../../../docs/engineering/git-workflow.md) first. The delivery
issue owns the accepted outcome, scope, contract impact, claims and
implementation approach. Orchestration owns the reasons for the loop, its
roles and boundaries, its stop points and each role's model and effort. This
skill owns the procedure: the round's steps, the request, brief and check
request templates, and when to resume an implementer or start a fresh one.

## Boundaries

Work inside the boundaries Orchestration sets:
[clean-context subagents with fixed briefs that reply to you only](../../../docs/engineering/orchestration.md#why-subagents-not-sessions),
[what you keep and what you delegate](../../../docs/engineering/orchestration.md#delegating-implementation),
[one writer, no polling and Stop-hook reminders](../../../docs/engineering/orchestration.md#concurrency),
[the stop points and merging](../../../docs/engineering/orchestration.md#stop-points),
and [each role's model and effort and when it steps up](../../../docs/engineering/orchestration.md#models-and-effort).

## Start

From the person, take the delivery issue number.

1. Read the issue and its risk tier. When it is a child issue (it has a
   `parent` in `gh api repos/PathableAI-org/styles/issues/<n>`, or a "##
   Parent" link), read the parent spec too: its Outcome, Out of scope and
   Contract impact are accepted scope context, and the child's "What to build",
   Contract impact subset and Acceptance criteria define what this pull request
   must deliver; a parent item assigned to another child is not owed here. Confirm the outcome, scope, contract
   impact, dependencies, claims and implementation approach are sufficient.
   For High new behaviour, stop unless a maintainer has accepted the issue.
   Raise an understated tier; never lower one. For a component that embeds
   another component or is embedded in one, read both component pages in
   `components/`; settle any conflict between their guarantees before
   briefing, or stop at the
   [stop point](../../../docs/engineering/orchestration.md#stop-points) when
   settling it needs a design trade-off.
2. Find an existing pull request linked to the issue and resume it, or branch
   from current `origin/main` as `<type>/<short-slug>`.
3. Tell the person which tier row applies and which subagents run.

If the accepted work is too large for one reviewable pull request, stop and
propose separately releasable delivery issues. Do not create a specification
stack inside the repository.

## Round

1. **Build.** Implement only the accepted issue, through the loop in
   [Delegating implementation](../../../docs/engineering/orchestration.md#delegating-implementation),
   which says what you keep and when you may write code yourself:
   - Start the `implementer` with the [brief](#implementer-brief). When it
     replies, start a `checker` with the [check request](#check-request).
     Name each checker pass in the round summary, in one short clause.
   - If anything fails, pass the checker's report as written to the
     implementer that [Resume or start fresh](#resume-or-start-fresh) calls
     for. When the failure shows the design or the brief was wrong, settle it
     yourself and rewrite the brief. When the implementer
     [steps up](../../../docs/engineering/orchestration.md#which-roles-step-up)
     a rung of [the ladder](../../../docs/engineering/orchestration.md#the-ladder),
     its next run is at the new rung's model and effort. Then start the next
     checker.
   - Read and own the diff. Commit only when a checker reports every check and
     acceptance item passed on the tree you commit, and commit all of it: send
     a change you do not accept back to the implementer as a failure. Every
     review then treats that code as yours. When a change needs a changeset,
     whoever writes the code writes the changeset: put it in the brief's
     `files` for an implementer, or write it with your own code.
2. **Review round.** Nothing is pushed yet. On the committed local `HEAD`,
   start in parallel, each in a fresh context with only its
   [request fields](#requests):
   - `code-reviewer`, always;
   - `scope-reviewer`, always;
   - `visual-reviewer`, when the capture's verdict is `review`, or by your
     own choice for any other verdict; for visual-only styles work you always
     make that choice, whatever the verdict. First run
     `node scripts/visual-capture.mjs --base <base SHA> --head <local head SHA> --classify`
     yourself and quote its verdict line in the round summary; exit 0 means a
     visual review is required, exit 3 means it is not. On exit 0, run the
     capture (see Requests); on exit 3, record the verdict and stop;
   - `verifier`, for High work.
3. **Answer.** Read every reply. Answer every finding with a fix, which goes
   through step 1, or a written justification. Start the next review round
   with each reviewer's own previous findings and your answers, plus
   `since: <sha>`, the commit it reviewed last, so it reviews only what
   changed. Repeat steps 2 and 3 until no code, visual or verification finding
   is open as blocking, every scope finding is answered, every advisory
   finding is fixed or justified, and for High work the latest verification
   reply reports every claim `established` and no failing or missing named
   story, as the
   [verification harness](../../../docs/engineering/verification-harness.md)
   requires. Answer an advisory finding with a justification, a follow-up
   issue or a fix, and prefer a justification or a follow-up issue for one
   outside the accepted scope. Put accepted fixes in one batch, and never
   start a round for a single advisory fix. At a
   [stop point](../../../docs/engineering/orchestration.md#stop-points), send
   the person the open findings and your options.
4. **Push.** Only when the loop is clean: bring the pull request body current
   (Change, Evidence, Decisions for the reviewer and Validation), with the
   Evidence section summarising each reviewer's final result and the round
   count, and listing each seam check with its red-on-base and green-on-head
   result, or its not-applicable reason. Push, and open or update one pull request with the matching risk
   label, ready for review and not draft, since all review is done. Post no
   reviewer findings or records on it.
5. **CI.** Fix a CI failure through steps 1 to 3 (fix, checks, a review round
   on the fix commits) before pushing again.
6. **Merge or hand off.** Decide whether the pull request is routine or needs
   a person, as
   [Merge timing](../../../docs/engineering/git-workflow.md#merge-timing)
   defines, and record it with the item that matched under Tier in the pull
   request body; when unsure, it needs a person. Routine: once every CI check
   on the head has passed, with none pending, and the pull request has no
   `hold` label, merge it with that head's SHA and tell the person its URL.
   Needs a person: notify the person. They review and merge, or ask you to
   merge once they have approved the current head. Never enable auto-merge,
   merge with failing or pending CI or merge a release pull request. Keep the branch
   [up to date](../../../docs/engineering/git-workflow.md#keeping-up-to-date)
   with `main` while they review.

## Requests

Pass these fields and nothing else to each reviewer. Reviewers read the local
commits (`git diff <base>...<head>`); nothing has been pushed. Pass full SHAs
from `git rev-parse`.

Code reviewer:

```text
base: <40-character base SHA>
head: <40-character local head SHA>
round: <n>
previous: <its own earlier findings with your answers, or none>
since: <40-character SHA it reviewed last round, or none>
```

Scope reviewer: the same fields, plus
`task: <delivery issue URL or number (a child issue's parent is read from it); with no issue, the person's task text quoted verbatim>`.

Visual reviewer: `base`, `head`, `round`, `previous`, `task` as above, plus
`capture: <manifest path>` and, from round 2,
`previous capture: <path to the previous round's manifest, or none>`.

Verifier: `base`, `head`, `round`, plus
`claims: <the numbered claims from the accepted issue, each with its observation and evidence channel>` and
`run instructions changed: <what, or none>`.

Never judge by hand whether a diff needs a visual review; the classifier
(`scripts/visual-capture/classify.mjs`) owns the rule. Run
`node scripts/visual-capture.mjs --base <base SHA> --head <local head SHA> --classify`
first (no build, about a second). On exit 3, no review is required: record the
verdict and stop, with no capture and no visual reviewer, for any work. On exit 0, run the capture script yourself; no
subagent takes the screenshots. Run it in the background, with its output
sent to a log file:

```sh
mkdir -p <scratchpad>/visual-capture
node scripts/visual-capture.mjs --base <base SHA> --head <local head SHA> \
  --out <scratchpad>/visual-capture/round-<n> \
  > <scratchpad>/visual-capture/round-<n>.log 2>&1
```

When it finishes, read only the script's summary lines (the manifest path, the
`Verdict:` line, the counts and any error lines) from the end of the log. Never read the
screenshots, the manifest's contents or the full log. When the verdict is
`no-render-change` or `no-difference`, nothing else is needed; the script
always removes its worktrees before it exits. The script exits non-zero
whenever the manifest has any `errors` entry, so a non-zero exit is not a
failed run. When it writes a manifest, pass it to the visual reviewer even if
it reports errors: a head that does not build is the reviewer's blocking
finding, a result about the code, and a single capture error is a
`missing-capture` finding the reviewer reports and you answer by re-running
the capture. Re-run once only when the script writes no manifest; a
second run with no manifest is a stop point.

You may narrow or override the automatic selection with `--fixture` and
`--viewport`, stating why in the round summary. Answer a `missing-capture`
finding by re-capturing for the next round with `--fixture` naming the
automatic selection plus the named file, or with a justification.

Start the visual reviewer when the verdict line says `review`, or by your own
choice for any other verdict. For visual-only styles work you always make that
choice, whatever the capture's verdict: the visual review is its evidence, so a
verdict other than `review` there means the expected change did not render, and
the reviewer reports it as `missing`. Otherwise, on `no-render-change` and
`no-difference`, record the verdict and the capture summary as the round's
visual evidence and start no reviewer.

The visual reviewer gets the manifest path plus the common request fields.
From round 2 it also gets `previous capture: <path to the previous round's
capture manifest, or none>`.

## Digest

Keep one digest per delivery issue at `<scratchpad>/digest-<issue>.md`: the
owning documents and anchors, the files involved, the settled decisions and
short quoted excerpts from the component pages. It points to a rule or quotes
it and never paraphrases it. Update it when a decision changes. Only the
implementer brief carries it, as `context`. Never pass it to the checker or a
reviewer, because it carries your reasoning.

## Implementer brief

The implementer gets the full decided task:

```text
branch: <checked-out branch>
task: <bounded behavior to implement>
files: <files to change or add>
constraints: <owning docs, public contracts and explicit exclusions>
acceptance: <Section 508 and defect checks the visual reviewer applies that bear on the change, for a rendering path; or none>
build: <build command to run before replying, or none>
context: <path to the digest for this issue>
seam: <the seam under test, from the delivery issue's agreed verification seams, or none (with why)>
quick checks: <fast, targeted commands the implementer may run before replying, or none>
earlier work: <files holding uncommitted changes from an earlier implementer or from you, each with keep, rework or remove for this task; or none>
report: <the checker failures this task must still fix, quoted as written; or none>
```

`quick checks` are lint, style or format checks on the changed files, one test
file or one fixture folder. Never name a full Storybook suite or a full fixture
or component-page run: those stay with the checker.

Whenever a fresh implementer starts on a tree that still holds uncommitted
work, whether an earlier implementer's or your own, leave that work in place and say under
`earlier work` what to do with each file. Code you write yourself is either
committed after its own checker pass or left uncommitted and listed under
`earlier work`. Under `report`, pass only the
failures that still apply to the new task: all of them on a step-up or after
about three resumes, and none that a rewritten design makes moot. A fresh
implementer that starts from a committed tree gets `earlier work: none`.

For `acceptance:`, name the rules that bear on the change from
[Priorities](../../../docs/engineering/visual-review.md#priorities) and
[Delegating implementation](../../../docs/engineering/orchestration.md#delegating-implementation).

## Resume or start fresh

Run one implementer or one checker at a time, never both: a checker starts
only after the implementer has replied. From the brief until you commit, only
implementers edit the tree, unless you take the task back, which ends the
implementers' part in it.

Resume an implementer only if the tree is as it last saw it, apart from your
commit of its own changes; otherwise start a fresh one with the earlier work
listed. Within that rule, resume the same implementer for follow-up on the
same task, including fixes for a checker's report and answers to its
questions. Start a fresh one with a fresh brief when the task changes, when a
checker failure makes you rewrite the brief, when you step it up (never a
resume of the one that gave up), or after about three resumes, because each
resume carries the whole earlier context.

## Check request

Pass these fields and nothing else to a new `checker`:

```text
branch: <checked-out branch>
checks: <every check AGENTS.md routes for the changed paths and every check the tier's evidence list requires, as commands in order>
acceptance: <the brief's acceptance items, each with the fixture folders or story IDs to probe it on; or none>
red on base: <the script's --base, --build, --check and paths, or not applicable: <reason>, with the seam checks to run with --expect green>
```

`red on base` is required whenever the work adds or changes a check at an
agreed seam (a fixture check, a CSS or Storybook contract test, a
component-page check or a unit test). `--base` is the branch's base SHA. The
paths are the new or changed test and fixture paths only, never the
implementation. A result other than `red` is a failed check, and for
not-applicable work so is a result other than `green`. Work with no behaviour
change names "not applicable" with a reason and runs its seam checks with
`--expect green`. Seams observed by screenshot stay with the visual reviewer.
Never pass the implementer's quick-check results.

Pick `checks` from both lists: the checks
[`AGENTS.md`](../../../AGENTS.md#before-committing) "Before committing" routes
for the changed paths, plus every check the work's tier requires in the
[Process by tier](../../../docs/engineering/git-workflow.md#process-by-tier)
evidence list (for example `pnpm --filter @pathableai/react check:package`
and `check:types` for Standard React changes).

Leave out the task, the brief's reasoning, the implementer's reply and any
expected result. One checker runs every command in the request. Start a new
one for every pass through the checks, and never resume one.

## Release and wrap-up

After a changeset pull request merges, report any open `ci: version packages`
pull request. When the pull request has merged, remove any worktree you or
your subagents left behind, summarize the review results and checks, and name
the [drift review](../../../docs/engineering/drift-review.md) areas the merged
diff touched, by matching its changed paths against each area's pathspecs, so
a person can choose whether to review one early. File nothing.
