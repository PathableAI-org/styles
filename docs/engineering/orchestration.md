# Orchestration

This document explains to people why a delivery issue is delivered the way it
is. One **lead session** reads the accepted issue, settles its design and hands
the code to an **implementer** subagent. A **checker** subagent with a fresh
context runs the checks. The lead runs every independent review as a
clean-context subagent: code review, scope review, comment review, verification
and visual review. All of this happens on local commits, and the lead pushes and opens the
pull request only when every review is clean. After CI passes and the pull
request is approved, the lead enqueues it in GitHub's merge queue and follows
it until it merges ([Merge timing](git-workflow.md#merge-timing)).

The rules agents follow live elsewhere and win where this page differs:

- the procedure: the `orchestrate` skill in the `pathable-engineering` plugin,
  this repository's profile
  [`.agents/orchestration.yml`](../../.agents/orchestration.yml) and its
  [`orchestrate` skill](../../.agents/skills/orchestrate/SKILL.md);
- the lead's rules: [`.agents/orchestration.md`](../../.agents/orchestration.md);
- tiers, branches, merges and corrections:
  [`.agents/git-workflow.md`](../../.agents/git-workflow.md);
- each core role: the plugin's role skills and the addenda in
  [`.agents/roles/`](../../.agents/roles/);
- claims and channels:
  [`.agents/verification-harness.md`](../../.agents/verification-harness.md).

[Code review](code-review.md), [Visual review](visual-review.md) and
[Verification harness](verification-harness.md) explain those roles.

## Why subagents, not sessions

Earlier, each role ran as its own cloud session, briefed by an orchestrator
session. That meant five or six sessions per feature for a person to follow.
Subagents give the same independence with one session:

- **Clean context.** A subagent starts with only its definition and its
  prompt, never the lead's conversation.
- **Fixed brief.** The lead passes request fields only, never a description of
  the change, its intent or another reviewer's findings, because a reviewer
  handed the author's hypothesis tends to confirm it.
- **A stronger reviewer.** A definition's model applies for the whole run with
  no ceiling from the lead's, so a reviewer can run on a stronger model than
  the one that wrote the code.
- **Same hooks.** The guardrail hooks and permission rules apply to subagents
  as to the lead.
- **Replies only.** Every subagent replies to the lead and nothing else, so
  pull request comments are never a channel between roles. The lead answers
  each finding and writes the pull request body for the human reviewer.

Every core role ends its reply with a `core:` line naming its role skill, so a
role that ran without the shared rules is caught. The core roles take their
rules from the plugin, so a change to a core rule reaches this repository with
no copying. The repository adds an addendum per role and keeps its own agent
definition only where a role needs different tools: the verifier, which
publishes a screenshots page.

Reviewers are read-only, each in its own detached worktree at the local SHAs
it was given. The implementer is the one subagent that edits files.

## The loop by tier

The [risk tier](git-workflow.md#risk-tiers) decides the phases. Every tier gets
a code review and a scope review, High work adds the verifier, and a visual
review joins when the change renders differently and always for
[visual-only styles work](git-workflow.md#visual-only-styles-work), so a change
that failed to render is reported as missing.
[When a visual review runs](visual-review.md#when-a-visual-review-runs)
explains the classifier. A comment review joins when a `.ts`, `.tsx` or
`.mjs` file changes, because a comment that disagrees with the code misleads the next
agent, and most such comments are wrong from the day they are written. It
blocks on a comment it can prove false, never on a missing one. Each round builds, reviews, answers every finding and
repeats until clean. The shared skill owns the steps.

## Delegating implementation

The lead runs on a more expensive setting than the implementer and checker, so
it spends that on judgment. Smaller models do well on work whose scope is clear
and less well on work that is ambiguous, so the lead first makes the work clear
and then delegates it. The checker runs with a fresh context apart from the
edit and build, so code is never judged only by the context that wrote it. The
lead keeps what needs judgment: issue decisions, the pull request body, open
design, code behind a High trigger and answering findings.
[Delegating implementation](../../.agents/orchestration.md#delegating-implementation)
states the rules.

## Staged check passes

Without the React behaviour walks, the browser suites take 20 to 25 minutes,
while lint, the type check and the unit tests take a minute or two. A serial
pass that ran everything even after lint failed spent that time on a head that
could not be committed, and every fix round paid it again for a one-word prose
fix. So a check pass runs in stages: checks that need no build, then the builds
and package checks, then the browser suites, and last the React behaviour
walks. Among the browser suites the accessibility claims check runs alone,
because it runs its six shards at once and uses every vCPU
([Sharded run on one machine](../testing/accessibility-claims.md#sharded-run-on-one-machine)).
The walks run alone because they read the Storybook build and use every
vCPU, and last because they take the longest: 44 minutes on 4 workers and 4
vCPUs, against 3 hours on 1 worker (measured on the 94 tests of the pull
request #1613 branch, 2026-12-26; the count grows with each component). A
failed stage stops the pass, independent checks in a stage run at once, and
once a full pass is green a fix round runs only the checks routed for the fix
diff, carrying the rest forward. Stages only sort the checks the routing
chooses; they never add or drop one. A pass after merging `main` has its own
rule ([Checks after a merge](git-workflow.md#checks-after-a-merge)).
The profile's `checks.stages` lists the stages, and the
[check request](../../.agents/skills/orchestrate/SKILL.md#check-request) says
how the lead fills it.

## Stop points

The lead stops for a person only where the person's answer could change what
ships and the lead cannot stand behind one answer, such as an unaccepted
contract change, an escalation no documented rule settles, a design trade-off
or a blocking finding that survives repeated rounds. The round limit means a
pull request never enters a late round for a blocking finding without a person
seeing it.

Everything else the lead decides itself and records under "Decided without
asking" in the pull request, with a reason and how to reverse it: a tradeoff
it has a recommendation for, raising a tier, an edit to a guardrail path the
issue names, and a moved, path-changed or stricter test or regenerated output
the claims predict. Each stop that waits on a person costs hours, and most such
questions had one defensible answer, so the person now reads these decisions
once, at the High merge approval, instead of answering each one as it comes
up. A test that is deleted, skipped or loosened is still asked, because it
weakens what the claims rest on. The `Stops for the person` line logs each
stop with whether the answer changed what shipped, which is the evidence for
moving the line between asking and deciding later.
[Stop points](../../.agents/orchestration.md#stop-points) lists both.

## Defects found along the way

An agent that finds an unrelated defect files a bug issue and carries on,
rather than widening the pull request. Consumer and contributor agents produce
the same evidence through the shared
[bug template](../../.github/ISSUE_TEMPLATE/bug.md). An external consumer
agent files only when its environment and person authorize GitHub writes;
otherwise it prepares the report for the person.
[Defects found along the way](../../.agents/orchestration.md#defects-found-along-the-way)
gives the procedure.

## Other agents and Copilot

The loop runs only in Claude Code, because the hooks and permission rules run
only there. Other agents work outside the loop, and their work enters it only
as local commits a Claude Code lead sends through the reviewers. Copilot's pull
request review stays advisory.

## Parallel delivery

The `pathable-engineering` plugin's `orchestrate-epic` and
`orchestrate-milestone` skills start one lead session per issue. Running them one at a time left independent issues waiting,
so both take a session budget, `max-sessions=N` (default 3). `max-sessions=1`
keeps the old behaviour as a fallback.

- **The budget counts working sessions.** Coordinators only relay, so they do
  not count. A parked session stops counting, but a lead whose pull request is
  in the merge queue never parks, because it alone follows that pull request.
- **One merge queue.** If every open pull request updated on each move of
  `main`, every merge would cost every other one a merge, a check pass and a CI
  run. GitHub's queue tests each pull request against `main` and the entries
  ahead of it, so each lead enqueues its own and updates only on a conflict or
  a drop. An earlier design had the top session keep its own queue and tell one
  lead at a time it was next. It duplicated GitHub's queue and left ready pull
  requests waiting on messages, so it was removed.
- **Approval without a person for routine work.** Only High work needs a
  person. Agent sessions act as the code owner's own account, so a routine
  approval is a recorded entry in the pull request body, not a GitHub review.

The shared skill's `parallel-delivery.md` states the rules, and its `merging.md`
those for approval; the profile adds this repository's merge route, hot spots
and audit checks
([Parallel delivery](../../.agents/orchestration.md#parallel-delivery)).

## Models and effort

Work whose scope is unclear goes to the lead, work that only judges (the
reviews) runs on a strong model at a fixed setting, and clearly scoped work
goes to cheaper models that start low. The plugin's `models-and-effort.md`
owns the settings, and the profile's `models` key records the two exceptions:
the visual reviewer, and the comment reviewer, which keeps the cheaper setting
the plugin's own agent has.

A low-starting role is raised only when a result shows it needs more, and the
lead first asks why it missed: a wrong brief is fixed in the brief, a role that
did too little gets one step more effort, and a role that knew too little loses
the task to the lead. Reviewers never step up, because a review that does too
little passes what it should have flagged and no failed round would show it.

Revisit the settings when these measures move:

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
- step-ups per role and their causes, from the round summaries

A role that steps up in most issues starts too low. A brief that keeps being
the cause means the brief needs work, not a bigger model.

## Wrap-up

After the merge, the lead wraps up as the `orchestrate` skill's
[Release and wrap-up](../../.agents/skills/orchestrate/SKILL.md#release-and-wrap-up)
sets out.

## Decisions

The maintainer decided these on 2026-11-17, unless a row says otherwise.
Change one by editing its row and the documents it links in the same pull
request.

| Decision                                  | Outcome                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Models and effort                         | Changed 2026-11-25: Opus leads and runs the reviews, and cheaper models do clearly scoped work, raised on evidence ([Models and effort](#models-and-effort)). Changed 2026-11-29: the lead runs at `medium`. Changed 2026-12-09: the plugin's `models-and-effort.md` owns the settings; this repository overrides only the visual reviewer. Changed 2026-12-26: the profile also records the comment reviewer's setting                                                                                                                                                                                                                                                                                                                                                    |
| Implementer and capture                   | Decided 2026-11-22: the `implementer` subagent was added; see [Delegating implementation](#delegating-implementation). Changed 2026-11-25: the lead runs the capture script in the background; the `visual-capture` subagent was removed, as a script run needs no clean context and a background command costs no tokens                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Delegation and checks                     | Decided 2026-11-25. The lead diagnoses and decides and delegates the code to the `implementer`, apart from the exceptions in [Delegating implementation](#delegating-implementation); a fresh `checker` subagent runs every check pass. Changed 2026-12-13 (#1381): a check pass runs in the profile's stages, fast checks first, and stops at a failed stage; a fix round runs only the checks routed for the fix diff ([Staged check passes](#staged-check-passes))                                                                                                                                                                                                                                                                                                      |
| Delivery record                           | The issue owns the accepted outcome, scope, contract impact, claims and implementation approach; the pull request owns the implementation and evidence ([Risk tiers](git-workflow.md#risk-tiers))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Pull request shape                        | One pull request per independently reviewable change. Oversized work is split into separately releasable delivery issues rather than an in-repository specification stack                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Drift review                              | Not started. The skill and [areas](../../.agents/drift-review.md#areas) are ready; the `drift` label, the tracking issue and any scheduled task are not created                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Screenshots                               | The verifier and the visual reviewer may publish screenshots as a private page and name its URL in their reply ([Screenshots for visual claims](verification-harness.md#why-the-verifier-works-this-way))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Evidence from consumers                   | In-repository only. Consumer impact is an approved limitation plus a linked delivery issue in the consumer's repository ([Known limits](verification-harness.md#known-limits))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Labels                                    | `risk:high`, `risk:standard` and `risk:light` exist. `package:styles` and `package:react` mark which package a bug affects; nothing reads them. A person may use `hold` to mark a pull request not to merge; an agent does not merge one that has it. The `merge:agent` label marks an issue approved for plan-approved merging; only planning skills set it, and it lets High work under it merge by plan approval                                                                                                                                                                                                                                                                                                                                                        |
| Ready without a prompt                    | Changed 2026-11-25: the lead opens the pull request ready for review, after every review is clean; no hook gates it. The lead never marks a release pull request ready                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Shared tooling package                    | None                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Agent merge                               | Dropped 2026-11-25 (decided 2026-11-19). Changed 2026-11-27, confirmed 2026-11-29. Changed 2026-12-01: an agent merges its own routine pull request once review is clean and CI has passed; one that needs a person merges after a person approves its head ([Merge timing](git-workflow.md#merge-timing)). Changed 2026-12-08: see Merge queue and approval. Auto-merge stays denied, and only a person merges a release pull request                                                                                                                                                                                                                                                                                                                                     |
| Review rounds                             | Decided 2026-11-25. Repeat rounds review only what changed since the last review; advisory findings are batched; a blocking finding open in round three or later, or one that needs a design trade-off, stops for the person ([The loop by tier](#the-loop-by-tier), [Stop points](#stop-points))                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Local review, replies only                | Decided 2026-11-25. Every review runs on local commits before the first push and replies to the lead only; nothing posts records, notes or findings on GitHub, and the pull request opens only when the reviews are clean. The scope reviewer was added                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Subagents over sessions                   | Decided 2026-11-19, changed 2026-11-25. One lead session per delivery issue; every independent role runs as a clean-context subagent from a `.claude/agents/` definition and replies to the lead only, replacing the orchestrator and per-role sessions                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Visual review trigger                     | Decided 2026-11-27. `scripts/visual-capture/classify.mjs` (now `classify.ts`) replaced the rendering-path list, with `--classify`, a lockfile and manifest content rule, an output pre-check and the zero-difference verdict. Revisit by comparing visual reviews skipped with visible regressions found after merge. Changed 2026-11-29: the capture is Storybook-free; the gate admits only styles source, build scripts, manifest, lockfile and fixture HTML, and captures fixture files chosen by changed HTML or changed compiled module rules (#963).                                                                                                                                                                                                                |
| Agent rules split                         | Decided 2026-12-05. The rules agents follow for tiers, merges and the lead live in `.agents/git-workflow.md` and `.agents/orchestration.md`, stated directly; this document and [Git workflow](git-workflow.md) keep only explanation for people                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Parallel delivery                         | Decided 2026-12-06 (#1214). `orchestrate-spec` and `orchestrate-milestone` take a session budget, `max-sessions=N` (default 3; `1` is the old one-at-a-time run), and run independent issues in parallel; the top-most orchestrating session owns one merge queue, and only its next pull request updates from `main` ([Parallel delivery](#parallel-delivery)). Changed 2026-12-08: see Merge queue and approval                                                                                                                                                                                                                                                                                                                                                          |
| Merge queue and approval                  | Decided 2026-12-08 (#1284). Each lead enqueues its own ready, approved pull request in GitHub's merge queue on `main` with the exact `merge-async` request, follows it with one check-in about 30 minutes out at a time until it merges or is dropped, and updates from `main` only on a conflict or a drop; the session-level queue and its queue owner were removed. Only High work needs a person's approval; guardrail-path and check-changing work became High triggers; routine work is approved by the coordinating session, or the lead with none. A release pull request, `hold` and a person's request to wait stay vetoes ([Parallel delivery](#parallel-delivery), [Merge timing](git-workflow.md#merge-timing))                                               |
| Shared issue and parallel delivery skills | Decided 2026-12-12 (#1357). The local `to-spec`, `to-tickets` and `to-milestone` skills and the `orchestrate-spec`, `orchestrate-milestone` and `spec-milestone` commands were replaced by the `pathable-engineering` plugin's shared skills of the same names. What is specific to this repository lives in the Issues section of `.agents/planning.md` (labels, risk tiers, layers, Contract impact and Accessibility boundary sections) and the profile's `merge-route` and `parallel` keys ([Parallel delivery](#parallel-delivery))                                                                                                                                                                                                                                   |
| Approval by review                        | Decided 2026-12-13 (#1379). A High merge approval is asked once, by one session, naming the head SHA, and no session re-posts it. The person answers with a review on that head: an approving review where GitHub allows one, or the author's own review or comment whose body is `approve <head SHA>`, since agents open pull requests under the person's account and GitHub refuses the author's approving review. The lead reads it on GitHub; a review on an older head approves nothing. Relayed answers still count; routine approval is unchanged ([Merge timing](git-workflow.md#merge-timing))                                                                                                                                                                    |
| Plan-approved merging                     | Decided 2026-12-14 (#1436). The profile uses the plugin's plan-approved merging in shadow mode with the `merge:agent` marker. Routine pull requests keep routine approval and High still needs the person's approval and is scored on the six items, with the plugin's default person-only classes, and mode `on` must first decide which High classes stay person-only; the lead records a `Plan approval:` Evidence line so later data can show whether part of High could move to plan approval ([Merge timing](git-workflow.md#merge-timing)). Changed 2026-12-21: mode `on`. High work under a marked plan merges by plan approval when the six items hold; changes to how a check runs and pull requests needing a major changeset were added as person-only classes |
| Epics, plugin pin and version check       | Decided 2026-12-16 (#1453). `pathable-engineering` 1.0.0 removed `to-spec`, `orchestrate-spec` and `spec-milestone`, so the guidance uses `to-epic`, `orchestrate-epic` and `epic-milestone`, and **Epic** and **Draft epic** replace **Spec** and **Draft spec**; older rows keep their wording. `.claude/settings.json` pins the `pathable` marketplace to a reviewed commit, updated by hand, and a lead stops when the loaded plugin has a different major version from the one the guidance names ([Plugin version](../../.agents/orchestration.md#plugin-version)). The repository keeps no requirements or operations expectations, so grilling settles published-contract decisions itself ([No requirements](../../.agents/planning.md#no-requirements))          |
| Reporting and reminders                   | Decided 2026-12-23. The guidance moved to `pathable-engineering` 1.5.0, whose `parallel-delivery.md` owns what an epic or milestone session tells the person, its one reminder and standing decisions. The local rule that repeated every unanswered question in each notification was removed, and a lead under a coordinating session now reports a merge, a block or a failed subagent to that session instead of notifying the person ([Notifications](../../.agents/orchestration.md#notifications))                                                                                                                                                                                                                                                                  |
| Effect conventions                        | Decided 2026-12-26 (#1371). Contributor agents use the four skills of the `effect` plugin, enabled from the pinned `pathable` marketplace, with `effect-lookup` first. [`.agents/effect.md`](../../.agents/effect.md) states only what this repository decides on top of them: Effect v4 only, `effect/cli` for tooling arguments, `@effect/vitest` with test layers, the existing ESLint and Prettier with `@effect-diagnostics` comments counted as suppressions, and that it and a package's own guidance win over the skills. A package's own Effect rules go in its own contributor guidance, which links there                                                                                                                                                       |
| Comment style and review                  | Decided 2026-12-26. The guidance moved to `pathable-engineering` 1.10.0. Whoever builds a `.ts`, `.tsx` or `.mjs` file loads its `code-comments` skill first, and its comment reviewer joins the review round for those files ([The loop by tier](#the-loop-by-tier)). The plugin's rules for spec claims, and its optional test gate, are not used, because this repository keeps no spec ([No spec](../../.agents/verification-harness.md#no-spec))                                                                                                                                                                                                                                                                                                                      |
| Workspace cycle check                     | Decided 2026-12-14 (#1365). pnpm's `disallowWorkspaceCycles` in `pnpm-workspace.yaml` is the repository's cycle check, and the root `pnpm build` relies on pnpm's recursive order; `pnpm-workspace.yaml` is a guardrail path ([Workspaces](../../README.md#workspaces))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Plugin 2.1.0                              | Decided 2027-01-01. The pin and the version check moved to `pathable-engineering` 2.1.0, which cloud sessions already load. 1.20.0 came with the move of requirements and test checking from `formal-specs` to a separate `requirements` plugin, and 2.0.0 counts operations expectations as requirements. The repository keeps neither requirements nor a spec, so it does not enable that plugin and the rules for accepted claims do not apply ([No spec](../../.agents/verification-harness.md#no-spec))                                                                                                                                                                                                                                                               |
