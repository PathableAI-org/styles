---
description: Take every draft spec in a milestone to a spec, one at a time, each in its own cloud session running /pathable-engineering:grill-me on Opus, in blocked-by order, then run a read-only consistency review of the specs against the milestone description.
argument-hint: <milestone-url>
disable-model-invocation: true
---

# Spec a milestone

Arguments: `$ARGUMENTS`

The argument is the milestone URL,
`https://github.com/<owner>/<repo>/milestone/<number>`.

Run this command in a session on Sonnet at medium effort
(`claude --model sonnet --effort medium`, or the app's model and effort
pickers). This session coordinates only. It does not grill, write specs, file,
edit, close or comment on issues, or decide anything for the person. The person
works in each draft session directly; this session does not relay their
questions.

It keeps no state of its own: everything it needs is read from GitHub each
time, so running it again on the same milestone picks up the remaining drafts.

## Starting a session

Start every session as
[`orchestrate-milestone`](orchestrate-milestone.md#starting-a-session) does,
with `create_session`. Pass `model` and `effort` explicitly on every session
and do not drop either: a session inherits its caller's model when `model` is
omitted, and effort is not inherited at all. Every session this command starts
is `model: opus`, `effort: high`.

- `source_url`: the repository URL, `https://github.com/<owner>/<repo>`.
- `title`: `Draft #<n>: <title>` for a draft session, or
  `Milestone <number> spec review` for the review.
- `append_system_prompt`: the text given below for that kind of session,
  filled in. Keep it out of `prompt`.

Tell the person each session's title and ID when it starts.

## 1. Work out the order

1. Read the milestone (`gh api repos/<owner>/<repo>/milestones/<number>`).
2. List its open drafts: open issues in the milestone with no parent whose
   title starts with `draft:`.

   ```sh
   gh api 'repos/<owner>/<repo>/issues?milestone=<number>&state=open&per_page=100' --paginate \
     --jq '.[] | select(.pull_request == null and .parent_issue_url == null
                        and (.title | startswith("draft:")))
           | [.number, .title] | @tsv'
   ```

3. For each, read its blocked-by dependencies
   (`gh api --paginate repos/<owner>/<repo>/issues/<n>/dependencies/blocked_by`).
4. Order the drafts so that each comes after every open draft that blocks it.
   Break ties by the lowest issue number, without asking. Blockers that are not
   open drafts do not affect the order.
5. A cycle among drafts stops the command: put it to the person, as in
   [Asking the person](#asking-the-person), with what you see and a
   recommendation. Otherwise tell the person the order and go on.

## 2. Take each draft to a spec, one at a time

1. Recompute the order from GitHub as in step 1, so drafts filed during the
   run join the queue in dependency order. Take the first.
2. Gather the brief: the URLs of the comments on that draft (hand-off
   comments, `gh api repos/<owner>/<repo>/issues/<n>/comments`), or none; and
   the specs already settled, which are the issues in the milestone with no
   parent whose title does not start with `draft:`, leaving out any closed as
   not planned (`state_reason` `not_planned`), by URL.
3. Start the draft session, as in [Starting a session](#starting-a-session).
   The prompt is exactly:

   ```text
   /pathable-engineering:grill-me <draft URL>
   ```

   The `append_system_prompt` is, filled in:

   ```text
   This session was started by milestone session <this session's ID>, which
   is taking the draft specs of milestone <milestone URL> to specs one at a
   time. Grill the person here on <draft URL>; they run /to-spec and
   /to-tickets here afterwards.
   Hand-off comments on this draft: <each comment URL, or none>.
   Specs already settled in this milestone: <each spec URL, or none>.
   Do not start, grill or edit any other draft. The person tells the
   milestone session when this draft is done.
   ```

4. End the turn. Do not poll. While the draft is open, keep exactly one
   check-in scheduled, about two hours out (`send_later`). On each check-in,
   read the draft's title on GitHub, read the draft session's state with
   `get_session` (a `status_bucket` of `failed` means its last turn errored)
   and `list_events`, tell the person if it failed or stalled, and schedule the
   next check-in.
5. Go on only when both hold: the person says in this session that the draft
   is done, and GitHub shows its title without `draft:`. If the person says
   done but the title still starts with `draft:`, tell the person and wait.
   Cancel any pending check-in (`delete_trigger`).
6. Never run two draft sessions at once.

## Asking the person

When this session itself needs a decision (only a cycle, or the draft-title
mismatch above):

- Put it to the person as one clear question: what is being decided, the
  options, and your recommendation with its reason. Send a push notification
  when the session can.
- Never decide on the person's behalf, even when the answer looks obvious.

## 3. Consistency review

When step 1 finds no open draft left, start the review session, as in
[Starting a session](#starting-a-session), with this prompt, filled in:

```text
Read-only consistency review of the specs in milestone <milestone URL>.
Do not change code, commit, push, or create, edit, close, link or comment
on issues or milestones. Read the milestone description, every issue in
the milestone and every sub-issue of those issues, with their blocked-by
links, using read-only gh api. Check and report, with evidence (issue
URLs and quoted text):
1. Every outcome and guarantee in the milestone description is covered by
   at least one spec.
2. No two specs claim the same scope.
3. The blocked-by links between specs and between child issues have no
   cycles, and agree with what each spec and child issue says it builds on
   (its scope, implementation approach and what it delivers): every issue
   that uses another's outcome is blocked by it, and no link lacks such a
   reason.
4. No draft spec and no orphan issue (an open issue in the milestone that
   is neither a spec nor a child issue of one) remains in the milestone.
5. Each spec's risk tier names the triggers it matched.
```

And this `append_system_prompt`, filled in:

```text
Send your full report to session <this session's ID> with send_message.
Then wait.
```

Relay the report to the person in full. Change nothing, and leave every gap to
the person. Point out that the milestone is then ready for
`/orchestrate-milestone` once the person accepts the review.
