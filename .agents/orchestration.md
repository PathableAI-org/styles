# Orchestration: rules for the lead

The orchestrate lead follows this file beside the shared
`pathable-engineering:orchestrate` skill, this repository's profile
(`.agents/orchestration.yml`) and its local skill
(`.agents/skills/orchestrate/SKILL.md`). The shared skill owns the loop: what
the lead keeps and delegates, its stop points, the rules every loop keeps, and
each role's model, effort and stepping up. This file holds only what styles
adds to them; never restate a shared rule here. Tiers, branches, merges and
corrections are in `.agents/git-workflow.md`; claims and channels in
`.agents/verification-harness.md`. Paths are from the repository root. The
reasons behind these rules are explained for people in
`docs/engineering/orchestration.md`; read it only when a person or a task
asks.

## Plugin version

This guidance is written for `pathable-engineering` **1.18.0**. At the start of
every task, right after you load the shared `orchestrate` skill, compare that
with the version your session loaded: the `version` in
`.claude-plugin/plugin.json`, two folders above the base directory the skill
names when it loads.

- **Different major version:** stop for the person before you do anything
  else. Name both versions, and say that the guidance was written for another
  one.
- **A version you cannot read:** stop for the person in the same way. Name the
  version this guidance is written for and the path you could not read.
- **Different minor or patch version:** note both versions in the round
  summary and the Evidence section, and continue.
- **Same version:** continue.

`.claude/settings.json` pins the whole `pathable` marketplace, and so every
plugin in it, to one reviewed commit:

- The pin needs Claude Code 2.1.324 or later. An older version cannot load the
  marketplace at all.
- Anthropic-hosted cloud sessions do not follow the pin. They use the copy of
  the plugin synced from claude.ai, which a maintainer updates there. A local
  session also uses that copy when the plugin is not installed from the
  marketplace for this repository. To install it, open this repository in
  Claude Code and trust it, so that the marketplace is added, then run
  `claude plugin install pathable-engineering@pathable --scope local` once in
  it. Project scope rewrites `.claude/settings.json`, and user scope installs
  the plugin for every repository.
- Nothing updates the pin automatically. Update it by hand, in one pull
  request that changes the pinned commit, the version named above, the links
  to the plugins that name the same commit (in `.agents/git-workflow.md`, and
  to the `effect` plugin's source in `AGENTS.md` and `.agents/effect.md`) and
  any guidance the new version affects. Ask a maintainer to update the
  claude.ai copy to the same version just before it merges.

## Subagents per tier

| Work            | Subagents per review round                                                              |
| --------------- | --------------------------------------------------------------------------------------- |
| High            | Code review, scope review, verification; visual review when the classifier requires one |
| Standard, Light | Code review, scope review; visual review when the classifier requires one               |

Every tier also gets the plugin's comment reviewer when the diff changes a file
its `paths` in the profile match, as the shared skill's `specialists.md` says.

Visual-only styles work (`.agents/git-workflow.md#visual-only-styles-work`)
always gets the visual reviewer, whatever the capture's verdict. If the
session's disk allowance runs low, run the verifier and the capture script one
after the other.

## Delegating implementation

The shared skill's build step sets what you keep and what you delegate. In
styles you also keep the code behind a High trigger yourself: keyboard, focus
and ARIA behaviour, and removed or renamed public API and entry points.

For a change the classifier marks as rendering, the brief's `acceptance:`
field names, as they bear on the change:

- text at 200 % at 375, 768 and 1280 px without loss or overlap;
- text contrast;
- a visible focus indicator in every state, including checked and tinted
  states, with at least 3:1 contrast against what it sits on;
- the rules in `fixtures/README.md` for any fixture changed;
- any other item in the visual-reviewer skill's
  [Priorities](skills/visual-reviewer/priorities.md) that bears on the change.

## Stop points

The shared skill's reasons to ask and its stop points apply, and so does its
line between asking and deciding (its "Decided without asking"). Styles adds
only the stop points below, which the profile's `stop-points` name, and says
how the shared ones apply here. Stop for the person when:

- The loaded `pathable-engineering` plugin has a different major version from
  the one this guidance names, or its version cannot be read
  ([Plugin version](#plugin-version)).
- A pull request that needs a person (High,
  `.agents/git-workflow.md#merge-timing`), and that
  [plan approval](git-workflow.md#plan-approval) does not approve, is ready
  for review: the person's
  approval of the named head SHA, including the Evidence section's
  `Decided without asking` entries, is asked once, by one session, as
  [Approval](git-workflow.md#approval) sets. Before asking, record the
  `Plan approval: would self-merge no` Evidence line with the first failing
  item ([Plan approval](git-workflow.md#plan-approval)); once the person
  answers, add whether they changed anything. A High pull request that plan
  approval approves is not a stop point: it is approved and enqueued like a
  routine one. A routine pull request is not a
  stop point: once CI passes on its head, get its
  [approval](git-workflow.md#approval) from your coordinating session, or
  give it yourself when none coordinates you, enqueue it
  ([Merging](git-workflow.md#merging)) and, once it merged, tell your
  coordinating session, or the person when none coordinates you.
- A `Contract change` the delivery issue did not already accept, in
  Decisions for the reviewer. The person's answer accepts it; it is not a
  separate merge approval.
- A delivery-scope discovery: work the delivery issue's accepted scope does
  not cover, or a delivery-issue correction that the
  [Corrections](git-workflow.md#corrections) table gives to the maintainer.
- Two documented guarantees (for example two component pages) that conflict
  before briefing, when settling them needs a design trade-off.
- The `ci: version packages` release pull request is open after a merge with
  a changeset. Report which packages and bumps it carries; only a person
  merges it.
- High new behaviour whose delivery issue no maintainer has accepted.
- An escalation in a reviewer's reply that you cannot settle under a
  documented rule, including a reviewer's disagreement you do not accept.
- Lowering a tier. Only the maintainer lowers one
  ([Recording and changing a tier](git-workflow.md#recording-and-changing-a-tier)).
- The capture script writing no manifest twice in a row. A manifest that
  reports errors is not a stop point: pass it to the visual reviewer.

Decide these yourself and record each under `Decided without asking` in the
Evidence section, with its category, your reason and how to reverse it; the
approver reads them once, in the merge approval:

- A `Tradeoff` you have a recommendation for (`wording` or `other`). When it
  is also a tradeoff the reviewer should weigh, list it once in Decisions for
  the reviewer as well.
- Raising a tier, with the trigger that matched (`other`).
- An edit to a [guardrail path](git-workflow.md#guardrail-paths) the
  delivery issue's scope names (`scope-file`).
- A tamper flag that is a moved test, a changed test path, a stricter
  assertion or regenerated output the task's claims predict (`test-move` or
  `regenerated-output`), as the
  [Check request](skills/orchestrate/SKILL.md#check-request) sets. A flag
  that deletes, skips or loosens a test, check or accessibility claim, or
  adds a test-only branch in source, is still asked (`weakens-check`).

Log every stop on the Evidence section's `Stops for the person` line, with
its category and whether the person's answer changed what shipped.

A person's approval reaches you as the person's message, relayed word for
word by an orchestrating session, or as a review or comment on the named
head that you read on GitHub yourself, as
[Approval](git-workflow.md#approval) sets: an approving review on that head,
or, since GitHub refuses one from the pull request's author, the author's
`approve <head SHA>`. A review on an older head approves the current one only
when
[Approval and review across merges of `main`](git-workflow.md#approval-and-review-across-merges-of-main)
lets it stand. Enqueue a pull request that needs a person only while the person's
approval covers its head. An answer at any other stop point is not a merge
approval.

## Defects found along the way

When you or a subagent find a defect unrelated to the change (the base
already has it, and the change neither causes it nor touches the code or
story that shows it), file a bug issue and carry on. Never fix it in the
current pull request or report it as a finding on it.

1. **Confirm it.** Reproduce it at the base SHA or on `main` with a story, a
   command or a measurement. Drop anything you cannot reproduce.
2. **Look for an existing issue** with
   `gh api -X GET search/issues -f q='repo:PathableAI-org/styles is:issue is:open <key words>'`.
   When one matches, comment with the new evidence instead of filing.
3. **File it** from `.github/ISSUE_TEMPLATE/bug.md` with
   `gh api repos/{owner}/{repo}/issues -f title=… -f body=…`, the `bug` label
   and one package label (`package:styles` or `package:react`). A defect in
   both packages is two linked issues. For a component defect, name its
   component-page slug and apply the repository's component label when one
   exists; never invent a label. Use `tokens`, `utilities`, `packaging` or
   `documentation` for a styles defect with no component. The title is a plain
   sentence naming the component or area and the defect. The body gives:
   - **Observed** and **expected**, with the story ID, viewport and condition,
     or the file and line;
   - **How to reproduce**, and the SHA it was seen on;
   - **Proposed risk tier** with its trigger or condition; add no `risk:`
     label;
   - **Found by**: the role and the pull request or branch;
   - for a Section 508 failure, the WCAG criterion it fails.
4. **Mention it** by issue number in the reply or round summary. Never add it
   to the current pull request's scope.

Filing a bug issue is the one GitHub write every contributor role may make
without further approval. Use only synthetic content.

## Concurrency

The shared skill's rules every loop keeps cover one lead per task, who
commits and pushes, and no polling. Styles adds:

- Expect merge conflicts in the shared hot spots the profile lists under
  `parallel.hot-spots`; resolve them by merging `origin/main` as
  [Keeping up to date](git-workflow.md#keeping-up-to-date) sets.
- Schedule a check-in with `send_later` in cloud sessions. A pull request in
  the merge queue is the one exception to the shared skill's single check-in:
  follow it with one check-in about 30 minutes out at a time until it merges
  or is dropped, as [Merging](git-workflow.md#merging) sets.
- Run short lookups (a git or `gh` command, a quick read of a check's output)
  yourself. Start a lookup subagent only to read and digest a lot of
  material.

## Parallel delivery

The `pathable-engineering:orchestrate-epic` and
`pathable-engineering:orchestrate-milestone` skills deliver several issues at
once within a session budget. The shared skill's `parallel-delivery.md` owns
the rules both follow: the budget, when to parallelise, trivial conflicts,
archiving and waiting. Its `merging.md` owns approving a lead's pull request,
and its `coordinated-lead.md` what a lead does under a coordinating session.
Styles adds only what the profile sets:
`merge-route: queue` (each lead enqueues its own pull request, as
[Merging](git-workflow.md#merging) sets), the `parallel.hot-spots` two issues
delivered at once must not both change, and the `parallel.audit-checks` an epic
audit or milestone review runs.

## Other agents and Copilot

- Work from Codex, OpenCode or Cursor enters the loop only as local commits
  that you send through the reviewing subagents before you push.
- Copilot's pull request review is advisory, never a gate. Answer each Copilot
  finding as accepted, rejected with a reason, or waiting on a person. Never
  pass Copilot's comments to a subagent.

## Notifications

The shared skill's `parallel-delivery.md` owns what a coordinating session
tells the person, when it sends a push notification and its one reminder
("Reporting to the person"). Styles adds only when you, as a lead, send one:

- when you put a question to the person yourself, at a stop point;
- only if no coordinating session started you: when you are blocked, when a
  subagent failed or hit a usage limit, and when your routine pull request has
  merged. Under a coordinating session, report these to that session instead.

Each is one line that leads with what to act on, sent once. Never repeat a
question the person has not answered, in a later notification or message, and
never send a reminder yourself.

## Models and effort

The shared skill's `models-and-effort.md` sets every role's model and effort,
when a role steps up, and the implementer's ladder. Styles follows it, with
these additions:

- **Visual reviewer:** `opus` at `high`, and it never steps up. This override
  of the shared table is recorded in the profile's `models` key and set in
  `.claude/agents/visual-reviewer.md`; change the two together.
- **Comment reviewer:** `sonnet` at `medium`, the values the plugin's own agent
  sets, and it never steps up. The profile's `models` key records them because
  the shared table's row for static reviewers differs.
- **Verifier:** the repository agent `.claude/agents/verifier.md` carries the
  shared verifier row in its frontmatter. Keep it in step with that row unless
  the profile's `models` key records an override.
- **Drift review:** `opus` at `high`.
