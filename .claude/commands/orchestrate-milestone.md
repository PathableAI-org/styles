---
description: Deliver a milestone's top-level issues one at a time, each in its own cloud session running orchestrate-spec on Sonnet (or the orchestrate skill for an issue with no sub-issues), then review the milestone with Opus. Waits for each issue to close.
argument-hint: <milestone-url>
disable-model-invocation: true
---

# Orchestrate a milestone

Arguments: `$ARGUMENTS`

The argument is the milestone URL,
`https://github.com/<owner>/<repo>/milestone/<number>`.

This session coordinates only. It does not implement, review, approve, close
or merge anything itself, and it does not relay questions from the issue
sessions: each one puts its own questions to the person directly. Each spec is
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
    [Models and effort](../../docs/engineering/orchestration.md#models-and-effort):
    `model: opus`, `effort: medium`.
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
5. Stop and ask the person, as in [Asking the person](#asking-the-person),
   only for a dependency cycle or an open blocker whose top-level issue is
   outside the milestone. Give
   what you see and a recommendation. Otherwise tell the person the order and
   go on.

## 2. Deliver each issue, one at a time

For the next issue in the order:

1. Confirm every top-level issue it was ordered after in step 1.4 is closed.
   Blockers inside the same spec are `orchestrate-spec`'s to order.
2. Start an issue session, as in [Starting a session](#starting-a-session).
   - For a spec, the prompt is exactly:

     ```text
     /orchestrate-spec <spec issue URL>
     ```

     Pass no `model=` or `effort=` arguments, so its child-issue sessions use
     the command's defaults.

   - For a standalone issue, the prompt is, filled in:

     ```text
     Run the orchestrate skill on <issue URL>, a top-level issue in milestone <milestone URL>.
     Its blockers are closed: <each blocker issue, or none>.
     Follow docs/engineering/orchestration.md through to a pull request.

     Merging: this session's person asks you to merge your own pull request once
     a person has approved it, as the repository rules require for every pull
     request (AGENTS.md, Enforced agent guardrails). Approval is an approving
     review by a person on the pull request, or the person's own answer in this
     session approving it, and it holds only for the head commit it was given
     on. When you ask for approval, name the head SHA. Before merging, confirm
     the head SHA is unchanged since the approval and check GitHub for that
     review on it, or quote the person's answer in your report. After any push
     since the approval, ask again. This replaces only the orchestrate skill's
     hand-off step: never merge before that approval, never enable auto-merge,
     and never merge a release pull request.

     Put anything only a person can decide (an orchestration stop point, an
     escalation from review, a guardrail-hook stop, or the pull request waiting
     for approval) to the person directly in this session, with the options and
     your recommendation, and wait for the answer.
     ```

   - The `append_system_prompt` for either is, filled in:

     ```text
     This session was started by milestone session <this session's ID>, which
     is delivering milestone <milestone URL> one top-level issue at a time and
     waits for <issue URL> to be closed before starting the next.
     Put questions for a person to the person directly; do not send them to the
     milestone session. Use send_message to session <this session's ID> only to:
     - report that your work is done: for a spec, once you have relayed the
       spec audit to the person; for a standalone issue, once its pull request
       has merged. Include the pull request URLs and a one-line summary.
     - report that the issue is closed, once the person says so or you see it
       closed on GitHub.
     ```

     For a spec, add to it, filled in:

     ```text
     The person closes <issue URL> after reading the spec audit. Never close
     it yourself.
     ```

3. End the turn. Do not poll: the issue session's reports arrive as new turns.
   While the issue is open, keep exactly one check-in scheduled, about two
   hours out (`send_later`). On each check-in:
   - read the issue's state on GitHub; if it is closed, go to step 4;
   - read the issue session's state with `get_session` (a `status_bucket` of
     `failed` means its last turn errored) and `list_events`, and tell the
     person if it failed or stalled;
   - schedule the next check-in.

   When the issue session reports, check the issue on GitHub the same way.

4. Go on only when GitHub shows the issue closed. The person closes a spec;
   a standalone issue closes when its approved pull request merges with
   `Closes #<n>`. Never close an issue, or ask an issue session to close one,
   yourself. If the issue
   session reports the issue closed but it is still open, tell the person and
   wait. Cancel any pending check-in (`delete_trigger`) once the issue is
   closed.
5. Only then start the next issue. Never run two issue sessions at once.

## Asking the person

When this session itself needs a decision (only the cases in step 1.5):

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

3. Relay the review report to the person in full. Leave the milestone open,
   and leave every gap and follow-up alone, until the person says how to
   proceed.
