# Planning milestones and draft specs

This guide is for people. It explains how a milestone is planned into **draft
specs** and how a draft spec becomes a real spec with reconciled child issues. The agent rules live in the skills it links to:
when this guide and a skill disagree, the skill wins. Agents do not read this
guide by default.

[GLOSSARY.md](../../GLOSSARY.md) defines the terms used here: **Draft spec**,
**Milestone**, **Spec** and **Child issue**.

## Planning a milestone

1. **Grill the milestone** with `/pathable-engineering:grill-me`. It follows the milestone tree in
   [`.agents/planning.md`](../../.agents/planning.md#milestone).
2. **`/to-milestone`**, or `/to-milestone <milestone URL>` to re-plan an
   existing milestone (the
   [`to-milestone` skill](../../.agents/skills/to-milestone/SKILL.md)). It
   shows the milestone description and the drafts and writes nothing until you
   approve. It then files the drafts in dependency order with blocked-by links,
   and moves existing issues under the draft they fit.
3. **`/spec-milestone <milestone URL>`** (the
   [`spec-milestone` command](../../.claude/commands/spec-milestone.md)), in a
   session on Sonnet at medium effort. It starts one Opus session per draft, in
   blocked-by order, each running [The flow](#the-flow) below. You tell it when
   each draft is done. It ends with a read-only consistency review and passes
   you the report. Run it again to resume.

The milestone is then ready for `orchestrate-milestone`.

## What a draft spec is

A draft spec is a spec issue whose title starts with `draft:`. It records
earlier thinking about a piece of a milestone, not a decision:

- its body only seeds a grilling session;
- its sub-issues are earlier thinking, which grilling may keep, move, close or
  split;
- a comment on the draft outranks its body, so add a comment to correct or
  extend a draft rather than editing it;
- no delivery runs on a draft. Take it through the flow below first.

The milestone's description holds the settled requirements that every spec in
it must respect, and the specs in the milestone that are no longer drafts are
settled too.

## The flow

Run these three steps in one session, one draft at a time.
`spec-milestone` starts that session for each draft.

1. **`/pathable-engineering:grill-me <draft URL>`** (the
   `grill-me` skill of the `pathable-engineering` plugin, invoked as
   `/pathable-engineering:grill-me`). The agent reads
   the draft, its comments, its sub-issues and their blocked-by links, the
   milestone description and the settled specs in the milestone. It grills you
   on the draft as an open plan, holds the milestone description and the
   settled specs fixed, and settles with you what happens to every existing
   sub-issue: keep, move, close or split. It writes nothing to GitHub.
2. **`/to-spec`** (the [`to-spec` skill](../../.agents/skills/to-spec/SKILL.md)).
   The agent shows you the spec and, on your yes, edits the draft in place: a
   real outcome title without `draft:`, the spec template as the whole body,
   the risk label, and no "Original request" block. From then on the issue is
   a spec, not a draft.
3. **`/to-tickets <spec>`** (the
   [`to-tickets` skill](../../.agents/skills/to-tickets/SKILL.md)). The agent
   first reconciles the spec's existing sub-issues, then proposes any new
   child issues. It shows the whole plan before applying anything:
   - each kept issue rewritten to the child template;
   - each moved issue, with a short hand-off comment on its new spec when that
     spec is still a draft;
   - each closed issue, closed as not planned with a comment linking the spec
     and detached from it;
   - each split issue and the new children it becomes;
   - each blocked-by link that no longer holds, to be removed.

   It never edits another draft's body. Run it even when the spec fits one
   pull request, if the draft had sub-issues: it then moves or closes them and
   creates nothing.

The spec is then ready for delivery, through `orchestrate-spec` or, for a spec
that fits one pull request, `orchestrate`. Nothing yet stops a delivery
command from running on a draft, so check the title first.
