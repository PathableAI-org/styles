---
description: Deliver a spec issue's child issues one at a time, each in its own cloud session running the orchestrate skill, then audit the result against the spec. Relays every decision to the person.
argument-hint: <spec-issue-url> [model=opus] [effort=medium]
disable-model-invocation: true
---

# Orchestrate a spec

Arguments: `$ARGUMENTS`

The first argument is the spec issue URL. The optional `model=` and `effort=`
arguments set the model and effort of every session this command starts, for
this run only. They default to `model=opus` and `effort=medium`.

This session coordinates and relays only. It does not implement, review,
approve or merge anything itself. Each child issue is led in its own cloud
session by the `orchestrate` skill, which, with
[Orchestration](../../docs/engineering/orchestration.md), owns the roles that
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
   A child that is already closed counts as delivered; confirm its pull request
   merged, as in step 2.4.
4. If the order is ambiguous (two open children neither of which blocks the
   other, directly or through other children; a dependency cycle; or a blocker outside the spec that is still open),
   ask the person, as in [Relaying to the person](#relaying-to-the-person),
   with the orders you see and a recommendation. Otherwise tell the person the
   order and go on.

## 2. Deliver each child, one at a time

For the next child in the order:

1. Confirm every blocker is closed and its pull request merged.
2. Start a child session, as in [Starting a session](#starting-a-session),
   with this prompt, filled in:

   ```text
   Run the orchestrate skill on <child issue URL>, a child of spec <spec issue URL>.
   Its blockers are merged: <each blocker issue and its merged pull request URL, or none>.
   Link them in the pull request body.
   Follow docs/engineering/orchestration.md through to a pull request.

   Merging: merge your own pull request as the orchestrate skill's merge
   step and Merge timing in docs/engineering/git-workflow.md set. A routine
   pull request you merge yourself once review is clean and every CI check
   on the head has passed. One that needs a person you merge only once a
   person has approved it. Approval is an approving review by a person on
   the pull request, or the person's own answer approving it, relayed to you
   word for word by this session, and it holds only for the head commit it
   was given on. When you ask for approval, name the head SHA. Before
   merging, confirm the head SHA is unchanged since the approval and check
   GitHub for that review on it, or quote the relayed answer in your report.
   After any push since the approval, ask again. Never merge with failing or
   pending CI, never enable auto-merge, and never merge a release pull
   request.

   Use send_message to session <this session's ID> for:
   - anything only a person can decide: an orchestration stop point, an
     escalation from review, a guardrail-hook stop, or the pull request
     waiting for approval. Give the question, the options and your
     recommendation, then wait for the answer.
   - when your pull request has merged: its URL and a one-line summary.
   ```

3. End the turn. Do not poll: the child's messages arrive as new turns. While
   waiting, schedule at most one check-in about two hours out (`send_later`);
   on it, read the child's state with `get_session` (a `status_bucket` of
   `failed` means its last turn errored) and `list_events`, and tell the person
   if it failed or stalled.
4. When the child reports its pull request merged, verify it on GitHub before
   going on: the pull request is merged
   (`gh api repos/<owner>/<repo>/pulls/<n>` has `merged: true`) and the child
   issue is closed. If either is not so, ask the child, and tell the person if
   it does not resolve.
5. Only then start the next child. Never run two children at once.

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

3. Relay the audit report to the person in full. Leave the spec issue open,
   and leave every gap and follow-up alone, until the person says how to
   proceed.
