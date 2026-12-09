---
description: Deliver a milestone's top-level issues, independent ones in parallel within a session budget, each in its own cloud session running orchestrate-spec on Sonnet (or the orchestrate skill for an issue with no sub-issues), then review the milestone with Opus. Approves the standalone issues' routine pull requests; each lead enqueues its own in GitHub's merge queue.
argument-hint: <milestone-url> [max-sessions=3]
disable-model-invocation: true
---

# Orchestrate a milestone

Arguments: `$ARGUMENTS`

The first argument is the milestone URL,
`https://github.com/<owner>/<repo>/milestone/<number>`.

The optional `max-sessions=N` argument is the session budget for the whole
milestone, default 3, under the rules in
[Parallel delivery](../../.agents/orchestration.md#parallel-delivery).
`max-sessions=1` delivers the issues one at a time. Each lead enqueues its
own pull request in GitHub's merge queue, which `main` requires; no session
orders merges ([Merge queue](../../.agents/orchestration.md#merge-queue)).

This session coordinates only. It does not implement, review, close or merge
anything itself, and it does not relay questions from the issue sessions:
each one puts its own questions to the person directly. It approves only the
standalone issues' routine (non-High) pull requests, as
[Approval](../../.agents/git-workflow.md#approval) sets; a spec session
approves its own children's. Each spec is
delivered by the [`orchestrate-spec` command](orchestrate-spec.md) in its own
cloud session, which owns the sessions and models it starts in turn.

## Starting a session

Start every session this command needs with `create_session`, and pass:

- `model` and `effort`, explicitly, on every session. **Do not drop either.**
  A session inherits its caller's model when `model` is omitted, and effort is
  not inherited at all.
  - A spec session: `model: sonnet`, `effort: medium`. It only coordinates;
    `orchestrate-spec` starts the lead sessions for the spec's children.
  - A standalone issue session leads its issue, so it takes the Lead row of
    the shared `pathable-engineering:orchestrate` skill's models and effort
    table: `model: opus`, `effort: medium`.
  - The milestone review: `model: opus`, `effort: high`.
- `source_url`: the repository URL, `https://github.com/<owner>/<repo>`. A
  session started without it has no checkout and blocks.
- `title`: `Spec #<n>: <title>` or `Issue #<n>: <title>` for an issue
  session, or `Milestone <number> review` for the review.
- `append_system_prompt`: the reporting text given below for that kind of
  session, filled in. Keep it out of `prompt`: the issue session's prompt is
  only the command line, so that `orchestrate-spec` reads just its own
  arguments.

Tell the person each session's title and ID when it starts, so they know
which session to watch.

## 1. Work out the order

1. Read the milestone (`gh api repos/<owner>/<repo>/milestones/<number>`),
   including its description, which holds the milestone's requirements.
2. List its top-level issues: the issues in the milestone with no parent.

   ```sh
   gh api 'repos/<owner>/<repo>/issues?milestone=<number>&state=all&per_page=100' --paginate \
     --jq '.[] | select(.pull_request == null and .parent_issue_url == null)
           | [.number, .state, .sub_issues_summary.total, .title] | @tsv'
   ```

   An issue with sub-issues (`sub_issues_summary.total` above 0) is a spec.
   One with none is a standalone delivery issue.

3. For each open top-level issue and each of its open sub-issues
   (`gh api --paginate repos/<owner>/<repo>/issues/<n>/sub_issues`), read its
   blocked-by dependencies
   (`gh api --paginate repos/<owner>/<repo>/issues/<n>/dependencies/blocked_by`).
   Map every open blocker to its top-level issue first: itself, or the issue
   reached by following `parent_issue_url` until there is none. A sub-issue
   often has no milestone of its own, so judge membership by that top-level
   issue: the blocker is in the milestone when its top-level issue is in the
   step 2 list. Ignore a blocker that maps to the same top-level issue as the
   issue it blocks: `orchestrate-spec` orders those.
4. Order the open top-level issues so that every one comes after all the
   top-level issues its blockers map to. Break every remaining tie by the
   lowest issue number, without asking. A closed top-level issue counts as
   delivered.
5. Group the top-level issues that may run at once, as
   [When to parallelise](../../.agents/orchestration.md#when-to-parallelise)
   sets, judging a spec by all its open sub-issues.
6. Stop and ask the person, as in [Asking the person](#asking-the-person),
   for a dependency cycle or an open blocker whose top-level issue is outside
   the milestone. Give what you see and a recommendation.
7. When no `max-sessions` was given and the grouping shows significantly more
   or less parallel work than the default budget fits, you may propose a
   different budget to the person, as in
   [Asking the person](#asking-the-person), before starting.
8. Otherwise tell the person the order, the grouping with its reasons and the
   budget, and go on.

## 2. Deliver the issues within the budget

Allocate the budget across the running issues: a standalone issue session
takes one slot, and a spec session takes the `K` slots you give it. Keep the
total within the budget. Change a spec's share by sending it, with
`send_message`, `max-sessions=<new K>`. As a spec or issue finishes, or a spec
reports slots it freed, you may give them to another running spec or start
the next issue with them. To free slots a spec holds, lower its share; never
park a spec session.

Start the next issue in the order whenever a slot is free and the issue may
run beside every issue already running:

1. Confirm every top-level issue its blockers map to in step 1.3 is closed.
   Blockers inside the same spec are `orchestrate-spec`'s to order.
2. Start an issue session, as in [Starting a session](#starting-a-session).
   - For a spec, the prompt is exactly, filled in:

     ```text
     /orchestrate-spec <spec issue URL> max-sessions=<K>
     ```

     Pass no `model=` or `effort=` arguments, so its child-issue sessions use
     the command's defaults.

   - For a standalone issue, the prompt is, filled in:

     ```text
     Run the orchestrate skill on <issue URL>, a top-level issue in milestone <milestone URL>.
     Its blockers are closed: <each blocker issue, or none>.
     Follow .agents/orchestration.md through to a pull request.

     Merging: main requires GitHub's merge queue. Once your pull request is
     ready and approved, enqueue it yourself straight away with exactly
     gh api -X PUT repos/PathableAI-org/styles/pulls/<number>/merge-async -f merge_action=merge_queue
     as the whole command. It runs without a permission prompt. Follow it
     until it merges or is dropped, as Merging in .agents/git-workflow.md
     sets, and "Lead sessions in the merge queue" in
     .agents/orchestration.md. Merge origin/main only as "Keeping up to
     date" there sets.

     Approval, as Approval in .agents/git-workflow.md sets, naming the head
     SHA:
     - High: the person approves, by an approving review on the pull
       request or their own answer in this session. Ask them directly.
     - Otherwise milestone session <this session's ID> approves. Send it an
       approval request with send_message: the pull request URL, head SHA
       and tier, and that every local review round is clean with no
       escalation open. It confirms the Tier line is not High, CI passed on
       that head, and there is no hold label or person's request to wait,
       and replies "approved <head SHA>". Record "Approved by session <its
       ID> at <SHA>" in the pull request body.
     Before enqueueing, confirm the approval still covers the head, as
     "Approval and review across merges of `main`" in
     .agents/git-workflow.md sets; when it does not, ask again. Never merge
     with failing or pending CI, never enable auto-merge, and never merge a
     release pull request.

     Your "merged" report names each trivial conflict you resolved merging
     main and its resolution, or none, as "Trivial conflicts" in
     .agents/orchestration.md sets.

     Put anything only a person can decide (an orchestration stop point, an
     escalation from review, a guardrail-hook stop, or a High pull request
     waiting for approval) to the person directly in this session, with the
     options and your recommendation, and wait for the answer.
     ```

   - The `append_system_prompt` for either is, filled in:

     ```text
     This session was started by milestone session <this session's ID>, which
     is delivering milestone <milestone URL> within a session budget and
     waits for <issue URL> to be closed before starting any issue it blocks.
     Put questions for a person to the person directly; do not send them to the
     milestone session. Use send_message to session <this session's ID> only to:
     - report that your work is done: for a spec, once you have relayed the
       spec audit to the person; for a standalone issue, once its pull request
       has merged. Include the pull request URLs, a one-line summary and
       each trivial conflict resolved merging main and its resolution, or
       none, as "Trivial conflicts" in .agents/orchestration.md sets.
     - report that the issue is closed, once the person says so or you see it
       closed on GitHub.
     - for a standalone issue: ask for approval of a pull request that is
       not High, and report "dropped from the queue and not recoverable",
       with the reason, when merging main cannot recover it.
     - for a spec: report the slots it frees when its budget is lowered.
     ```

     For a spec, add to it, filled in:

     ```text
     The person closes <issue URL> after reading the spec audit. Never close
     it yourself. This milestone session sets your max-sessions and may
     change it by message; never ask it for more.
     ```

3. End the turn. Do not poll: the issue sessions' reports and approval
   requests arrive as new turns. While any issue is open, keep
   exactly one check-in scheduled, about two hours out (`send_later`). On
   each check-in:
   - read each running issue's state on GitHub; for one that is closed, go
     to step 5;
   - read each running issue session's state with `get_session` (a
     `status_bucket` of `failed` means its last turn errored) and
     `list_events`, and tell the person if one failed or stalled;
   - schedule the next check-in.

   When an issue session reports, check its issue on GitHub the same way.
   Pass any trivial conflicts a report names on to the person as
   [Trivial conflicts](../../.agents/orchestration.md#trivial-conflicts) sets.

4. When a standalone issue session asks you to approve a pull request that
   is not High, approve it as
   [Approval](../../.agents/git-workflow.md#approval) sets: read the pull
   request on GitHub, confirm its Tier line is not High, the session reports
   every local review round clean with no escalation open, every CI check on
   the named head SHA passed, and it has no `hold` label and no request from
   the person to wait. Then reply `approved <head SHA>`; otherwise say which
   item fails. Never approve a High pull request: that session asks the
   person directly. When a standalone issue session reports its pull request
   "dropped from the queue and not recoverable", tell the person. You may
   park a standalone issue session before its pull request is enqueued,
   never while it is in the queue, and resume it later, as
   [Session budget](../../.agents/orchestration.md#session-budget) sets.
5. Count an issue delivered only when GitHub shows it closed; its slots are
   then free. Archive its issue session as
   [Archiving finished child sessions](../../.agents/orchestration.md#archiving-finished-child-sessions)
   sets. The person closes a spec; a standalone issue closes when its
   approved pull request merges with `Closes #<n>`. Never close an issue, or
   ask an issue session to close one, yourself. If the issue session reports
   the issue closed but it is still open, tell the person and wait. Cancel any
   pending check-in (`delete_trigger`) once every issue is closed.

## Asking the person

When this session itself needs a decision (only the cases in steps 1.6 and
1.7):

- Put it to the person as one clear question: what is being decided, the
  options, and your recommendation with its reason. Send a push notification
  when the session can.
- Never decide on the person's behalf, even when the answer looks obvious.

## 3. Review the milestone

1. When every top-level issue is closed, re-read the milestone and confirm
   every issue in it, top-level and sub-issue, is closed. If any is open, tell
   the person which and stop.
2. Start the review session, as in
   [Starting a session](#starting-a-session), with this prompt, filled in:

   ```text
   Read-only review of milestone <milestone URL>. Do not change code, commit,
   push, merge anything or edit, close or comment on issues or milestones.
   The milestone's description holds its requirements. On the latest
   origin/main, check each requirement in it (its goals, outcomes and any
   completion or verification criteria) and say whether main delivers it in
   full, with the evidence (files, pull requests, check output). Confirm that
   every issue in the milestone is closed and that each closed delivery issue
   has a merged pull request.
   Run pnpm test:tooling and pnpm lint and report the results.
   Report gaps, follow-ups and any deviation from the milestone's wording.
   ```

   And this `append_system_prompt`, filled in:

   ```text
   Send your full report to session <this session's ID> with send_message.
   Then wait.
   ```

3. Relay the review report to the person in full, with every trivial
   conflict reported in the milestone, as
   [Trivial conflicts](../../.agents/orchestration.md#trivial-conflicts) sets.
   Leave the milestone open,
   and leave every gap and follow-up alone, until the person says how to
   proceed.
