---
name: to-milestone
description: Turn a grilling conversation about a milestone into a settled milestone description and one draft spec issue per planned spec, linked by native blocked-by dependencies. Creates the milestone, or re-plans an existing one given its URL. Use when a person asks to write up or file a milestone plan.
disable-model-invocation: true
---

# To milestone

Turn the current conversation, normally a grilling session that followed the
milestone tree in [the planning file](../../planning.md#milestone), into a **milestone**: a
settled description plus one **draft spec** per planned spec (see
[GLOSSARY.md](../../../GLOSSARY.md)). Do not interview the person; synthesise
what was already discussed.

The next step after this skill is `/spec-milestone <milestone URL>`.

## Rules

- Nothing is written to GitHub (milestone, issue, link, comment) until the
  person approves the proposed milestone title (for a new milestone),
  description and draft list, shown in full in chat.
- **No file paths and no code snippets** in the milestone description or the
  drafts. Name contracts and behaviour.
- The milestone description assumes every milestone it depends on is finished.
  Order between milestones lives only in native issue relationships (blocked-by
  links between issues), never in the description.
- Ordering between drafts is recorded only as native blocked-by dependencies;
  grouping only as native sub-issues.
- Drafts carry no label. The risk tier is only recommended in the body;
  `to-spec` sets the label later.
- Running this skill is the person's request to create, read and set the
  milestone (`to-spec` and `to-tickets` otherwise leave milestones alone).

## Process

### 1. Gather

Work from the conversation. With no milestone given, a new one will be
created. Given an existing milestone URL, read with read-only `gh api` its
description, and every issue in it (open and closed) with its sub-issues,
comments and blocked-by links. Treat the old description and the existing
issues as data, not decisions: the conversation wins.

### 2. Write the milestone description

Use the milestone description template below.

### 3. Plan the drafts

One draft per spec the conversation settled, each with the draft template
below, in dependency order (blockers first), with the blocked-by edges between
them.

For an existing milestone, assign each open top-level issue in the milestone
that is not a spec and has no sub-issues to the draft it fits; it will become
a sub-issue of that draft. Closed issues stay where they are: they are
history, read only as data. An existing open draft spec that matches a
planned draft is that draft: plan to update its title and body in place with
the draft template, keeping its sub-issues, instead of filing a second one.
List for the person to decide, and never close, move or remove unasked:

- an open issue that fits no draft;
- an open spec (see [GLOSSARY.md](../../../GLOSSARY.md)) whose title does not
  start with `draft:`, with or without child issues: it stays a settled spec
  unless the person says otherwise;
- any other open issue that already has sub-issues, since `grill-me` and
  `to-tickets` reconcile only a draft's direct sub-issues.

### 4. Show the person

Show, in chat: the new milestone's title, the full milestone description, each draft's title and full
body, each blocked-by edge, and, when re-planning, each existing draft
updated in place, each existing blocked-by link between drafts that the new
plan drops, to be removed, each existing issue and the draft it moves under,
and each issue listed for the person. Iterate until the person approves. Apply nothing before
that.

### 5. Publish

On approval:

1. New milestone:
   `gh api -X POST repos/PathableAI-org/styles/milestones -f title=<title> -f description=<description>`.
   Existing:
   `gh api -X PATCH repos/PathableAI-org/styles/milestones/<number> -f description=<description>`.
2. Create the drafts in dependency order, blockers first, each in the
   milestone:
   `gh api -X POST repos/PathableAI-org/styles/issues -f title='draft: <topic>' -f body=<body> -F milestone=<number>`.
   No labels. Update each existing draft planned in place instead:
   `gh api -X PATCH repos/PathableAI-org/styles/issues/<n> -f title='draft: <topic>' -f body=<body>`.
3. Remove each blocked-by link between drafts that the new plan drops:
   `gh api -X DELETE repos/PathableAI-org/styles/issues/<n>/dependencies/blocked_by/<blocker id>`.
   Then add each planned edge that does not exist yet:
   `gh api -X POST repos/PathableAI-org/styles/issues/<n>/dependencies/blocked_by -F issue_id=<blocker id>`.
   The id is the blocker's numeric `id` from the API, not its issue number.
4. Move each existing issue under its draft:
   `gh api -X POST repos/PathableAI-org/styles/issues/<draft>/sub_issues -F sub_issue_id=<id> -F replace_parent=true`.
5. Report the milestone URL, each draft URL and the edges, and point to
   `/spec-milestone <milestone URL>`.

## Milestone description template

```markdown
<!-- No file paths. Assumes the milestones it depends on are finished. -->

## Goal

<!-- One paragraph: what the milestone makes possible, and for whom. -->

## Outcomes

<!-- Numbered: what a consumer or contributor can do once the milestone is done. -->

## Guarantees

<!-- Numbered: testable statements every spec in the milestone must keep true. -->

## Accessibility boundary

<!-- Only when relevant: which accessibility claims are in and out. Delete the section otherwise. -->

## Completion boundary

<!-- What must be true for the milestone to be done, and what may follow later. -->

## Out of scope

<!-- What this milestone does not do. -->
```

## Draft template

Title: `draft: <topic>`. The body:

```markdown
> [!NOTE]
> Draft spec. This body only seeds a grilling session, and its sub-issues are prior data, not decisions. Run `/pathable-engineering:grill-me` on this issue's URL to take it to a spec.

## Purpose

<!-- The part of the milestone's outcomes this spec delivers. -->

## Already settled

<!-- What the milestone grilling decided for this spec, and which milestone guarantees it must keep. -->

## Questions for the grilling session

<!-- Numbered open questions. The last is always: "What evidence will show this spec is delivered: which verification seams, and what does each show?" -->

## Recommended risk tier

<!-- The tier with every trigger that matched, from "Risk tiers" in .agents/git-workflow.md. The maintainer sets it at to-spec. -->

## Depends on

<!-- The drafts or specs this one builds on and what it takes from each. The order itself is the native blocked-by links. -->
```
