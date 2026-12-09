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

## Subagents per tier

| Work            | Subagents per review round                                                              |
| --------------- | --------------------------------------------------------------------------------------- |
| High            | Code review, scope review, verification; visual review when the classifier requires one |
| Standard, Light | Code review, scope review; visual review when the classifier requires one               |

Visual-only styles work (`.agents/git-workflow.md#visual-only-styles-work`)
always gets the visual reviewer, whatever the capture's verdict. If the
session's disk allowance runs low, run the verifier and the capture script one
after the other.

## Delegating implementation

The shared skill's build step sets what you keep and what you delegate. In
styles you also keep the code behind a High trigger yourself: keyboard, focus
and ARIA behaviour, and removed or renamed public API and entry points. Code
you write still goes through a fresh checker.

For a change the classifier marks as rendering, the brief's `acceptance:`
field names, as they bear on the change:

- text at 200 % at 375, 768 and 1280 px without loss or overlap;
- text contrast;
- a visible focus indicator in every state, including checked and tinted
  states, with at least 3:1 contrast against what it sits on;
- the rules in `fixtures/README.md` for any fixture changed;
- any other item in Priorities in `docs/engineering/visual-review.md` that
  bears on the change.

## Stop points

The shared skill's stop points apply. Styles adds these, and says how two of
the shared ones apply here:

- A pull request that needs a person (High,
  `.agents/git-workflow.md#merge-timing`) is ready for review: ask for the
  person's approval, naming the head SHA. A routine pull request is not a
  stop point: once CI passes on its head, get its
  [approval](git-workflow.md#approval) from your coordinating session, or
  give it yourself when none coordinates you, enqueue it
  ([Merging](git-workflow.md#merging)) and tell the person once it merged.
- A design or product decision the delivery issue did not already accept: a
  `Contract change`, or a `Tradeoff` that chooses between designs, in
  Decisions for the reviewer. The person's answer accepts it; it is not a
  separate merge approval.
- The `ci: version packages` release pull request is open after a merge with
  a changeset. Report which packages and bumps it carries; only a person
  merges it.
- High new behaviour whose delivery issue no maintainer has accepted.
- An escalation in any reviewer's reply, including a delivery-issue
  correction under `.agents/git-workflow.md#corrections` and a disagreement
  you do not accept.
- Two documented guarantees (for example two component pages) that conflict
  before briefing, when settling them needs a design trade-off.
- A delivery-scope discovery or a tier change.
- The capture script writing no manifest twice in a row. A manifest that
  reports errors is not a stop point: pass it to the visual reviewer.

A person's approval reaches you as the person's message, relayed word for
word by an orchestrating session, or as an approving review on the pull
request. Enqueue a pull request that needs a person only while the person's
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

- Expect merge conflicts in shared hot spots (the `AGENTS.md` routing table,
  root `package.json` scripts, `packages/styles/src/pathable-components.scss`,
  `packages/react/src/index.ts`, the Storybook contracts rollout ledger, the
  consumer agent guidance); resolve them by merging `origin/main`.
- Schedule a check-in with `send_later` in cloud sessions. A pull request in
  the merge queue is the one exception to the shared skill's single check-in:
  follow it with one check-in about 30 minutes out at a time until it merges
  or is dropped, as [Merging](git-workflow.md#merging) sets.
- Run short lookups (a git or `gh` command, a quick read of a check's output)
  yourself. Start a lookup subagent only to read and digest a lot of
  material.

## Parallel delivery

The [`orchestrate-spec`](../.claude/commands/orchestrate-spec.md) and
[`orchestrate-milestone`](../.claude/commands/orchestrate-milestone.md)
commands deliver several issues at once within a session budget,
`max-sessions=N`. Each command owns its argument, its allocation and the
prompts it sends; this section owns the rules both follow and the rules a lead
session follows when one of them coordinates it.

### Session budget

- The budget counts the sessions in the whole orchestration tree that are
  actively working towards landing a pull request: lead sessions building,
  reviewing, waiting on CI or a person, or following their pull request in
  GitHub's merge queue. A lead whose pull request is enqueued keeps counting
  until it merges or is dropped. Coordinating sessions (a milestone or spec
  session) do not count.
- The orchestrator may **park** a lead session so other work can go first,
  but only before its pull request is enqueued; never park a lead while its
  pull request is in the merge queue. A parked session stops counting even if
  its pull request is open: it ends its turn and leaves its branch as it is.
  Resuming it takes a free slot, like starting a new session.
- A milestone frees a spec's slots by lowering its budget, never by parking
  the spec session. A spec session whose budget drops below its working lead
  sessions parks the not-yet-enqueued ones furthest from merging until it is
  within the new budget, waits for enqueued ones to merge or be dropped when
  that is not enough, and reports the freed slots to the milestone.
- When the top-most orchestrator's budget is `max-sessions=1`, only one lead
  session works at a time. It gets its approval, enqueues and updates from
  `main` by the same rules as every other lead.

### When to parallelise

Two issues may run at once only when:

- neither blocks the other, directly or through other issues; and
- the orchestrator does not expect them to touch the same files or a known
  hot spot: the hot spots in [Concurrency](#concurrency), a shared component,
  or the lockfile.

Otherwise they run one after the other. When it announces the order, the
orchestrator states its grouping and the reason for each. Two independent
issues are not an ambiguous order to ask the person about; a dependency cycle
or an open blocker outside the spec or milestone still is.

### Merge queue

- `main` requires GitHub's merge queue, and it is the only merge queue. Each
  lead enqueues its own pull request as soon as it is ready, with exactly
  `gh api -X PUT repos/PathableAI-org/styles/pulls/<number>/merge-async -f merge_action=merge_queue`
  as the whole command, which runs without a permission prompt, as
  [Merging](git-workflow.md#merging) sets; the pinned merge there is only
  the fallback for a `main` without a queue. No session keeps a queue of its
  own, orders merges or tells a lead when to merge.
- A coordinating session approves its leads' routine pull requests, as
  [Approval](git-workflow.md#approval) sets: on a lead's approval request it
  confirms the four items there and replies `approved <head SHA>`, or says
  which item fails. It approves no pull request that needs a person; it
  relays those to the person.

### Lead sessions in the merge queue

When an orchestrator started you:

1. Take the pull request to ready: every local review round clean and CI
   passed on its own head ([Merging](git-workflow.md#merging)).
2. Ask for its [approval](git-workflow.md#approval), naming the head SHA:
   for a pull request that needs a person, from the person, routed as your
   prompt says; otherwise from the coordinating session your prompt names,
   with the pull request URL, head SHA, tier and that every local review
   round is clean with no escalation open. Record a routine approval in the
   pull request body. End your turn while you wait.
3. Enqueue it and follow it until it merges or is dropped, as
   [Merging](git-workflow.md#merging) sets. Merge `origin/main` only as
   [Keeping up to date](git-workflow.md#keeping-up-to-date) sets.
4. Report "merged", with the pull request URL and each trivial conflict and
   its resolution, as [Trivial conflicts](#trivial-conflicts) sets, to the
   session that started you. Report "dropped from the queue and not
   recoverable", with the reason, to the same session.

### Trivial conflicts

A lead session judges and resolves trivial conflicts as
[Approval and review across merges of `main`](git-workflow.md#approval-and-review-across-merges-of-main)
sets. Getting them to the person works the same in every orchestrated run:

- Every "merged" report a lead session sends to an orchestrating session
  names each trivial conflict it resolved while merging `main` into the pull
  request, with its resolution, or says there were none. A spec session's
  report that its work is done carries its children's.
- The spec or milestone session that receives such a report passes the
  conflicts and their resolutions on to the person in its next update, each
  pull request's once, even when a second report repeats them. It does not
  wait for an answer, and nothing waits on one: the conflict was already
  resolved under that rule.
- The spec session lists every trivial conflict its children reported again
  when it relays the spec audit, and the milestone session lists every one
  reported in the milestone again when it relays the milestone review. The
  conflicts are not on the pull requests, so where a report is lost after
  context compaction, read it again from the reporting session's transcript
  (`list_events`) before listing them.

### Archiving finished child sessions

A spec or milestone session archives the child sessions it started
(`archive_session`) once their work is done, so finished sessions stop
holding containers and cluttering the person's session list. It does so in
these cases only:

- A spec session archives a lead session once it has confirmed on GitHub that
  the lead's pull request is merged and its issue is closed, and its audit
  session once it has relayed the audit to the person.
- A milestone session archives a standalone issue session once that issue is
  closed, and a spec session once the person has closed the spec.

It asks for no extra approval: a merged pull request already carries the
approval [Merge timing](git-workflow.md#merge-timing) requires, and a spec is
closed only by the person.

It archives only the sessions it started itself, never their children: a
milestone leaves the spec's lead and audit sessions to the spec session. It
never archives a parked child, a child waiting on a person, or a failed or
stalled child; it reports those to the person instead. Before archiving, read
the child's state with `get_session`: archive it only when its
`status_bucket` is neither `working`, `blocked` nor `failed`. A child still
working (finishing its wrap-up) is archived at the next turn or check-in at
which it has stopped, without polling for it; when it puts an archive off and
has no check-in scheduled, it schedules one about two hours out for it, as
[Concurrency](#concurrency) allows. After context compaction, find
the children with `list_sessions` (`children: true`).

It lists each session it archived, by title and ID, in its next update to the
person. A person who needs one back can unarchive it.

## Other agents and Copilot

- Work from Codex, OpenCode or Cursor enters the loop only as local commits
  that you send through the reviewing subagents before you push.
- Copilot's pull request review is advisory, never a gate. Answer each Copilot
  finding as accepted, rejected with a reason, or waiting on a person. Never
  pass Copilot's comments to a subagent.

## Notifications

Send a push notification when you reach a stop point, when you have merged a
routine pull request, and when you are blocked or a subagent failed or hit a
usage limit. Each message is one line that leads with what to act on. Every
notification that waits on the person ends with each question put to the
person and not yet answered.

## Models and effort

The shared skill's `models-and-effort.md` sets every role's model and effort,
when a role steps up, and the implementer's ladder. Styles follows it, with
these additions:

- **Visual reviewer:** `opus` at `high`, and it never steps up. This is the
  one override of the shared table, recorded in the profile's `models` key
  and set in `.claude/agents/visual-reviewer.md`; change the two together.
- **Verifier:** the repository agent `.claude/agents/verifier.md` carries the
  shared verifier row in its frontmatter. Keep it in step with that row unless
  the profile's `models` key records an override.
- **Drift review:** `claude-opus-5-5` at `high`.
