# Orchestration

This document explains to people how a delivery issue is delivered: one
**lead session** reads the accepted issue, settles its design and hands the
code to an **implementer** subagent; a **checker** subagent with a fresh
context runs the checks; and the lead runs every independent check as a
**subagent** with a clean context: the code review, the scope review, the
verification and the visual review. All of this happens on local commits. The
lead pushes and opens the pull request only when every review is clean. Once
CI passes and the pull request is approved (by a person for High work,
otherwise by the session coordinating the lead, or by the lead itself), the
lead enqueues it in GitHub's merge queue and follows it until it merges
([Merge timing](git-workflow.md#merge-timing)).

It explains why the loop is built this way, its roles, its stop points and
the reasons behind each role's model and effort, and it records the
maintainer's decisions. The rules agents follow live elsewhere, and win where
this document differs:

- the procedure: the shared `orchestrate` skill in the `pathable-engineering`
  plugin, this repository's profile
  [`.agents/orchestration.yml`](../../.agents/orchestration.yml) and its
  [`orchestrate` skill](../../.agents/skills/orchestrate/SKILL.md) (intake from
  a delivery issue, the styles brief and check request fields, the visual
  capture, release and wrap-up);
- the lead's rules: [`.agents/orchestration.md`](../../.agents/orchestration.md)
  (delegation, stop points, filing defects, concurrency, parallel delivery,
  notifications, models and effort);
- tiers, branches, merges and corrections:
  [`.agents/git-workflow.md`](../../.agents/git-workflow.md);
- each core role's rules: the plugin's role skills and the addenda in
  [`.agents/roles/`](../../.agents/roles/);
- claims and channels:
  [`.agents/verification-harness.md`](../../.agents/verification-harness.md).

[Code review session](code-review.md), [Visual review session](visual-review.md)
and [Verification harness](verification-harness.md) explain those roles.

## Why subagents, not sessions

Earlier, each role ran as its own cloud session, started and briefed by an
orchestrator session. That meant five or six sessions per feature for a
person to follow. Subagents give the same independence with one session:

- **Clean context.** A subagent started from an agent definition
  begins with only its definition and the prompt it is given. It never sees
  the lead session's conversation. It is never a fork.
- **Fixed brief.** Each role's instructions live in its definition, its role
  skills and its addendum, with its model, effort and tools. The lead passes
  only the request fields, never a description of the change, its intent,
  what to check or another reviewer's findings, because a reviewer handed the
  author's hypothesis tends to confirm it.
- **Same model rules.** A definition's `model` and `effort` apply for the
  subagent's whole run, with no ceiling from the lead session's own model, so
  a reviewer runs on a stronger model than the one that wrote the code it
  reviews.
- **Same hooks and permissions.** The suppression and guardrail hooks and the
  permission rules in `.claude/settings.json` apply to subagents' tool calls
  as to the lead's.
- **Replies only.** Every subagent replies to the lead session and nothing
  else. Pull request comments are never a channel between roles. The lead
  answers each finding itself, and writes the pull request body for the human
  reviewer.

## Roles

| Role          | Runs as                                                                                                                                                           | Writes                                                                |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Lead          | The one session for the delivery issue                                                                                                                            | Branches, commits, briefs, lead-written code, push, pull request body |
| Implementer   | Plugin `implementer` subagent, with [its addendum](../../.agents/roles/implementer.md)                                                                            | Uncommitted edits in the lead's working tree, for one delegated task  |
| Checker       | Plugin `checker` subagent, with [its addendum](../../.agents/roles/checker.md)                                                                                    | Nothing but build output; its reply only                              |
| Code review   | Plugin `code-reviewer` subagent, with [its addendum](../../.agents/roles/code-reviewer.md)                                                                        | Its reply only                                                        |
| Scope review  | Plugin `scope-reviewer` subagent, with [its addendum](../../.agents/roles/scope-reviewer.md)                                                                      | Its reply only                                                        |
| Verification  | Repository [`verifier`](../../.claude/agents/verifier.md) subagent, which preloads the plugin's role skills, with [its addendum](../../.agents/roles/verifier.md) | Its reply, and a private screenshots page for visual claims           |
| Visual review | [`visual-reviewer`](../../.claude/agents/visual-reviewer.md) subagent                                                                                             | Its reply, and a private screenshots page                             |
| Drift review  | Its own scheduled or person-started session, outside any delivery issue                                                                                           | Drift issues                                                          |

The core roles (implementer, checker, code review, scope review and
verification) take their rules from the `pathable-engineering` plugin's role
skills, which every agent playing one preloads, so a change to a core rule
reaches this repository with no copying. This repository adds its own rules
for each role in an addendum under [`.agents/roles/`](../../.agents/roles/),
named in the profile's `roles` key. It keeps its own agent definition only
where a role needs different tools: the verifier, which publishes a
screenshots page. Every core role ends its reply with a `core:` line naming
its role skill, and the lead discards a reply without it, so a role that ran
without the core rules is caught.

The reviewing subagents are read-only on every branch, each in its own
detached worktree at the local SHAs it was given. The implementer is the one
subagent that edits files. The checker runs in the lead's working tree,
because it checks uncommitted work, but writes only build output and its own
scratchpad.

## The loop by tier

The [risk tier](git-workflow.md#risk-tiers) decides the phases. Every tier
gets a code review and a scope review; High work adds the verifier; a visual
review joins when `visual-capture.mjs --classify` says the change renders
differently, and always for
[visual-only styles work](git-workflow.md#visual-only-styles-work), so a
change that failed to render is reported as missing.
[When a visual review runs](visual-review.md#when-a-visual-review-runs)
explains the classifier.

Each round builds (implementer, then a fresh checker), reviews (the selected
subagents in the background, on the committed local head), answers every
finding, and repeats until clean; then the lead pushes, waits for CI, and
merges or hands off. The shared skill owns the steps.

## Delegating implementation

The lead runs on a more expensive setting than the implementer and the
checker, so it spends that on judgment and hands the code to cheaper
subagents. Smaller models do well on work whose scope is clear and less well
on work that is ambiguous, so the lead first makes the work clear (it reads
the issue and failing checks, settles the design and writes the brief), then
delegates it. The checker always runs with a fresh context separate from the
edit and build, so the code is never judged only by the context that wrote
it. The lead keeps the work that needs judgment: the issue decisions and pull
request body, open design, the code behind a High trigger, and answering
findings. [Delegating implementation](../../.agents/orchestration.md#delegating-implementation)
states the rules, including the brief's `acceptance:` field, which lets the
implementer write to the visual reviewer's Section 508 and defect checks and
the checker probe them before a reviewer has to.

## Stop points

The lead stops for the person where an agent's own judgment is not enough: a
pull request that needs a person, a release pull request, an escalation from
a reviewer, a blocking finding still open in round three, a fix that needs a
design trade-off, a scope discovery or tier change, a check that keeps
failing after the lead took it back, or a subagent that keeps failing.
[Stop points](../../.agents/orchestration.md#stop-points) lists them exactly.
The three-round limit means a pull request never enters a fourth round for a
blocking finding without a person seeing it.

## Defects found along the way

An agent that finds a defect unrelated to its change files a bug issue for it
and carries on, rather than widening the pull request or reporting it as a
finding there. Consumer agents using an installed package and contributor
agents working here produce the same evidence through the shared
[bug template](../../.github/ISSUE_TEMPLATE/bug.md). An external consumer
agent files only when its environment and person authorize GitHub writes;
otherwise it prepares the report for the person.
[Defects found along the way](../../.agents/orchestration.md#defects-found-along-the-way)
gives the procedure contributor agents follow.

## Other agents and Copilot

The loop runs only in Claude Code, because the project's hooks and the
permission rules in `.claude/settings.json` run only there. Codex, OpenCode
and Cursor stay available to a person outside the loop; their work enters it
only as local commits a Claude Code lead sends through the reviewers. Copilot's
pull request review stays advisory, on its
[path-scoped instructions](../../.github/instructions/). A push notification
reaches a phone only while the session has Remote Control connected.

## Parallel delivery

The `orchestrate-spec` and `orchestrate-milestone` commands start one lead
session per issue. Running those sessions strictly one at a time left
independent issues waiting, so both commands take a session budget,
`max-sessions=N` (default 3), and run issues that neither block each other nor
are expected to touch the same files at the same time. `max-sessions=1` keeps
the old one-at-a-time behaviour as a fallback.

- **The budget counts working sessions.** Coordinating sessions only relay and
  schedule, so they do not count. A session the orchestrator parks so other
  work can go first stops counting, so parking frees a slot without closing
  the pull request. A lead whose pull request is in the merge queue is never
  parked and keeps counting until it merges or is dropped, because it alone
  follows that pull request through the queue.
- **One milestone budget.** A milestone hands each spec a share of its budget
  and can move freed slots between specs, so the whole tree stays within the
  number the person chose. Without a budget, the milestone may suggest one
  after looking at how much of its work can run in parallel.
- **One merge queue.** Pull requests that run in parallel all need to merge
  into the same `main`. If each one updated on every move of `main`, every
  merge would cost every other open pull request a merge, a check pass and a
  CI run. GitHub's native merge queue on `main` solves this: it tests each
  pull request against `main` and the entries ahead of it in a merge group.
  So each lead enqueues its own pull request as soon as it is ready and
  approved, and updates from `main` only on a conflict or when the queue
  drops it. An earlier design had the top-most orchestrating session keep
  its own first-ready, first-merged queue and tell one lead at a time that it
  was next; it duplicated what GitHub's queue does and left ready pull
  requests waiting on messages, so it was removed.
- **Approval without a person for routine work.** Only High work needs a
  person's approval. The coordinating session approves its leads' routine
  pull requests against a short checklist (not High, review clean, CI passed
  on the head, nothing holding it), and a lead with no coordinator approves
  its own. Agent sessions act on GitHub as the code owner's own account, so
  this is a recorded approval in the pull request body, not a GitHub review.

[Parallel delivery](../../.agents/orchestration.md#parallel-delivery) states
the rules, and each command states its own argument and prompts.

## Models and effort

The roles split three ways. Work whose scope is unclear goes to the lead on
Opus. Work that only judges, the code, scope and visual reviews, runs on Opus
at `high`, a fixed setting. Work whose scope is clear goes to Sonnet or Haiku
and starts low: Sonnet does work written to a brief, and Haiku does lookups.
[Models and effort](../../.agents/orchestration.md#models-and-effort) holds
the table, the one place each role's setting is recorded.

A role that starts low is raised only when a result shows it needs more, and
the lead first asks why the result missed: a wrong brief is fixed in the
brief, a role that did too little gets one step more effort, and a role that
knew too little loses the task to the lead. Reviewers never step up, because a
review that does too little passes what it should have flagged and no failed
round would ever show it.

A person starts the lead session at its row:
`claude --model claude-opus-5-5 --effort medium`, or the model and effort
pickers in the app.

### Revisiting the table

Revisit a row when these measures move:

- verification rounds to a passing result for High pull requests
- reviewer findings accepted versus dismissed (closures `fixed` against
  `justified` and `withdrawn` in the reviewers' replies)
- visual review findings accepted versus dismissed, and visible regressions
  found after a merge that the visual review passed
- defects that escaped to `main` or were first found in human review, and
  merged pull requests that a person later reverted or corrected
- usage-limit pressure: subagents or lead sessions stopped by limits
- review rounds per pull request
- reviewer cost per round, in tokens from each subagent's completion
- checker passes per commit, from the round summaries
- step-ups per role and their causes, from the round summaries. A role that
  steps up in most issues starts too low; raise its row. A brief that keeps
  being the cause means the implementer brief needs work, not a bigger model

## Wrap-up

When the pull request has merged, the lead session wraps up as the
`orchestrate` skill's [Release and wrap-up](../../.agents/skills/orchestrate/SKILL.md#release-and-wrap-up)
sets out.

## Decisions

The maintainer decided these on 2026-11-17, unless a row says otherwise.
Change one by editing its row and the documents it links in the same pull
request.

| Decision                   | Outcome                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Models and effort          | Changed 2026-11-25: Opus leads and runs the code, scope and visual reviews at `high`; Sonnet implements at `low` and Sonnet and Haiku do other clearly scoped work, and they [step up](#models-and-effort) on evidence. Changed 2026-11-29: the lead runs at `medium`. Revisit using [the measures](#revisiting-the-table)                                                                                                                                                                                                                                                                                                                                                                                                   |
| Implementer and capture    | Decided 2026-11-22: the `implementer` subagent was added; see Delegation and checks for its use. Changed 2026-11-25: the lead runs the capture script in the background; the `visual-capture` subagent was removed, as a script run needs no clean context and a background command costs no tokens                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Delegation and checks      | Decided 2026-11-25. The lead diagnoses and decides and delegates the code to the `implementer`, apart from the exceptions in [Delegating implementation](#delegating-implementation); a fresh `checker` subagent runs every check pass                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Delivery record            | The issue owns the accepted outcome, scope, contract impact, claims and implementation approach; the pull request owns the implementation and evidence ([Risk tiers](git-workflow.md#risk-tiers))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Pull request shape         | One pull request per independently reviewable change. Oversized work is split into separately releasable delivery issues rather than an in-repository specification stack                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Drift review               | Not started. The skill and [areas](../../.agents/drift-review.md#areas) are ready; the `drift` label, the tracking issue and any scheduled task are not created                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Screenshots                | The verifier and the visual reviewer may publish screenshots as a private page and name its URL in their reply ([Screenshots for visual claims](verification-harness.md#screenshots-for-visual-claims))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Evidence from consumers    | In-repository only. Consumer impact is an approved limitation plus a linked delivery issue in the consumer's repository ([Known limits](verification-harness.md#known-limits))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Labels                     | `risk:high`, `risk:standard` and `risk:light` exist. `package:styles` and `package:react` mark which package a bug affects; nothing reads them. A person may use `hold` to mark a pull request not to merge; an agent does not merge one that has it                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Ready without a prompt     | Changed 2026-11-25: the lead opens the pull request ready for review, after every review is clean; no hook gates it. The lead never marks a release pull request ready                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Shared tooling package     | None                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Agent merge                | Dropped 2026-11-25 (decided 2026-11-19). Changed 2026-11-27, confirmed 2026-11-29. Changed 2026-12-01: an agent merges its own routine pull request once review is clean and CI has passed; one that needs a person merges after a person approves its head ([Merge timing](git-workflow.md#merge-timing)). Changed 2026-12-08: see Merge queue and approval. Auto-merge stays denied, and only a person merges a release pull request                                                                                                                                                                                                                                                                                       |
| Review rounds              | Decided 2026-11-25. Repeat rounds review only what changed since the last review; advisory findings are batched; a blocking finding open in round three or later, or one that needs a design trade-off, stops for the person ([The loop by tier](#the-loop-by-tier), [Stop points](#stop-points))                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Local review, replies only | Decided 2026-11-25. Every review runs on local commits before the first push and replies to the lead only; nothing posts records, notes or findings on GitHub, and the pull request opens only when the reviews are clean. The scope reviewer was added                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Subagents over sessions    | Decided 2026-11-19, changed 2026-11-25. One lead session per delivery issue; every independent role runs as a clean-context subagent from a `.claude/agents/` definition and replies to the lead only, replacing the orchestrator and per-role sessions                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Visual review trigger      | Decided 2026-11-27. `scripts/visual-capture/classify.mjs` replaced the rendering-path list, with `--classify`, a lockfile and manifest content rule, an output pre-check and the zero-difference verdict. Revisit by comparing visual reviews skipped with visible regressions found after merge. Changed 2026-11-29: the capture is Storybook-free; the gate admits only styles source, build scripts, manifest, lockfile and fixture HTML, and captures fixture files chosen by changed HTML or changed compiled module rules (#963).                                                                                                                                                                                      |
| Agent rules split          | Decided 2026-12-05. The rules agents follow for tiers, merges and the lead live in `.agents/git-workflow.md` and `.agents/orchestration.md`, stated directly; this document and [Git workflow](git-workflow.md) keep only explanation for people                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Parallel delivery          | Decided 2026-12-06 (#1214). `orchestrate-spec` and `orchestrate-milestone` take a session budget, `max-sessions=N` (default 3; `1` is the old one-at-a-time run), and run independent issues in parallel; the top-most orchestrating session owns one merge queue, and only its next pull request updates from `main` ([Parallel delivery](#parallel-delivery)). Changed 2026-12-08: see Merge queue and approval                                                                                                                                                                                                                                                                                                            |
| Merge queue and approval   | Decided 2026-12-08 (#1284). Each lead enqueues its own ready, approved pull request in GitHub's merge queue on `main` with the exact `merge-async` request, follows it with one check-in about 30 minutes out at a time until it merges or is dropped, and updates from `main` only on a conflict or a drop; the session-level queue and its queue owner were removed. Only High work needs a person's approval; guardrail-path and check-changing work became High triggers; routine work is approved by the coordinating session, or the lead with none. A release pull request, `hold` and a person's request to wait stay vetoes ([Parallel delivery](#parallel-delivery), [Merge timing](git-workflow.md#merge-timing)) |
