---
description: Deliver a spec issue's child issues, independent ones in parallel within a session budget, each in its own cloud session running the orchestrate skill, then audit the result against the spec. Relays every decision to the person.
argument-hint: <spec-issue-url> [model=opus] [effort=medium] [max-sessions=3]
disable-model-invocation: true
---

# Orchestrate a spec

Arguments: `$ARGUMENTS`

The first argument is the spec issue URL. The optional `model=` and `effort=`
arguments set the model and effort of every session this command starts, for
this run only. They default to `model=opus` and `effort=medium`.

The optional `max-sessions=N` argument is the session budget, default 3: at
most N child sessions work at once, under the rules in
[Parallel delivery](../../.agents/orchestration.md#parallel-delivery).
`max-sessions=1` delivers the children one at a time, with no merge queue. When `orchestrate-milestone` started
this session, the milestone sets the budget and may change it by message;
never ask it for more.

The merge queue owner is the milestone session when `orchestrate-milestone`
started this session (its system prompt names it, or says there is none), and
this session otherwise; started on its own with `max-sessions=1`, there is
none.

This session coordinates and relays only. It does not implement, review,
approve or merge anything itself. Each child issue is led in its own cloud
session by the `orchestrate` skill, which, with
[`.agents/orchestration.md`](../../.agents/orchestration.md), owns the roles that
session starts and their models. This command does not set them.

## Starting a session

Start every session this command needs with `create_session`, and pass:

- `model`: the `model` argument (default `opus`) and `effort`: the `effort`
  argument (default `medium`), explicitly, on every session. **Do not drop
  either.** This session usually runs on a lighter model, such as Sonnet, and a
  child session inherits its caller's model when `model` is omitted, so a child
  would lead its issue on the lighter model. Effort is not inherited and would
  fall back to the default.
- `source_url`: the repository URL, `https://github.com/PathableAI-org/styles`
  (or the repository the spec issue is in). A child session started without it
  has no checkout and blocks.
- `title`: the child issue number and title, or `Spec #<n> audit` for the
  final audit.

## 1. Work out the order

1. Read the spec issue and its native sub-issues
   (`gh api repos/<owner>/<repo>/issues/<n>/sub_issues`, or the GitHub MCP
   `issue_read` tool's sub-issues method).
2. For each child, read its blocked-by dependencies
   (`gh api repos/<owner>/<repo>/issues/<child>/dependencies/blocked_by`).
3. Order the open children so that every child comes after all its blockers.
   Break every remaining tie by the lowest issue number, without asking. A
   child that is already closed counts as delivered; confirm its pull request
   merged, as in step 2.5.
4. Group the children that may run at once, as
   [When to parallelise](../../.agents/orchestration.md#when-to-parallelise)
   sets.
5. If there is a dependency cycle, or a blocker outside the spec that is
   still open, ask the person, as in
   [Relaying to the person](#relaying-to-the-person), with what you see and a
   recommendation. Otherwise tell the person the order, the grouping and the
   reasons, and go on.

## 2. Deliver the children within the budget

Start the next child in the order whenever a slot in the budget is free and
the child may run beside every child already running:

1. Confirm every blocker is closed and its pull request merged.
2. Start a child session, as in [Starting a session](#starting-a-session),
   with this prompt, filled in:

   ```text
   Run the orchestrate skill on <child issue URL>, a child of spec <spec issue URL>.
   Its blockers are merged: <each blocker issue and its merged pull request URL, or none>.
   Link them in the pull request body.
   Follow .agents/orchestration.md through to a pull request.

   Merging: merge your own pull request as the orchestrate skill's merge
   step and Merge timing in .agents/git-workflow.md set. A routine
   pull request you merge yourself once review is clean and every CI check
   on the head has passed. One that needs a person you merge only once a
   person has approved it. Approval is an approving review by a person on
   the pull request, or the person's own answer approving it, relayed to you
   word for word by this session. When you ask for approval, name the head
   SHA. Before merging, check GitHub for that review or quote the relayed
   answer in your report, and confirm the approval still covers the head you
   merge, as "Approval and review across merges of `main`" in
   .agents/git-workflow.md sets; when it does not, ask again. Never merge with failing or
   pending CI, never enable auto-merge, and never merge a release pull
   request.

   Merge queue: <the queue owner's session ID, or none>. With a queue
   owner, follow "Lead sessions in the merge queue" in
   .agents/orchestration.md: report ready to merge to the queue owner and
   merge only when it tells you that you are next.

   Use send_message to session <this session's ID> for:
   - anything only a person can decide: an orchestration stop point, an
     escalation from review, a guardrail-hook stop, or the pull request
     waiting for approval. Give the question, the options and your
     recommendation, then wait for the answer.
   - when your pull request has merged: its URL, a one-line summary and
     each trivial conflict you resolved merging main and its resolution, or
     none, as "Trivial conflicts" in .agents/orchestration.md sets.
   ```

3. End the turn. Do not poll: the children's messages arrive as new turns.
   While waiting, keep at most one check-in scheduled, about two hours out
   (`send_later`); on it, read each running child's state with `get_session`
   (a `status_bucket` of `failed` means its last turn errored) and
   `list_events`, and tell the person if one failed or stalled.
4. When you own the merge queue, run it as
   [Merge queue](../../.agents/orchestration.md#merge-queue) sets. You may
   park a child, and resume it later, as
   [Session budget](../../.agents/orchestration.md#session-budget) sets.
5. When a child reports its pull request merged, verify it on GitHub before
   counting it delivered: the pull request is merged
   (`gh api repos/<owner>/<repo>/pulls/<n>` has `merged: true`) and the child
   issue is closed. If either is not so, ask the child, and tell the person if
   it does not resolve. Its slot is then free. Pass any trivial conflicts it
   reports on to the person as
   [Trivial conflicts](../../.agents/orchestration.md#trivial-conflicts) sets,
   and archive the child session as
   [Archiving finished child sessions](../../.agents/orchestration.md#archiving-finished-child-sessions)
   sets.

## Relaying to the person

When a child asks for something only a person can decide, such as a
guardrail-hook stop, a review escalation or a pull request approval:

- Put it to the person as one clear question: which child and pull request,
  what is being decided, the options, and your recommendation with its reason.
  Send a push notification when the session can.
- Never approve, answer or choose on the person's behalf, even when the answer
  looks obvious.
- Pass the person's answer to the child with `send_message`, as written.

## 3. Audit the spec

1. When every child has merged, re-read the spec issue and confirm its
   sub-issue summary shows every child closed. If it does not, tell the person
   which are open and stop.
2. Start one more session, as in [Starting a session](#starting-a-session),
   with this prompt, filled in:

   ```text
   Read-only audit of spec <spec issue URL>. Do not change code, commit, push,
   merge anything or edit or comment on issues.
   On the latest origin/main, check each item of the spec's "In scope",
   "Verification" and "Completion evidence" sections and say whether main
   delivers it, with the evidence (files, pull requests, check output).
   Run pnpm test:tooling and pnpm lint and report the results.
   Report gaps, follow-ups and any deviation from the spec's wording to session
   <this session's ID> with send_message. Then wait.
   ```

3. Relay the audit report to the person in full, with the trivial conflicts
   the children reported, as
   [Trivial conflicts](../../.agents/orchestration.md#trivial-conflicts) sets.
   Then archive the audit session as
   [Archiving finished child sessions](../../.agents/orchestration.md#archiving-finished-child-sessions)
   sets. Leave the spec issue open,
   and leave every gap and follow-up alone, until the person says how to
   proceed.
