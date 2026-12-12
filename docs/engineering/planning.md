# Planning milestones and draft specs

This guide is for people. It explains how a milestone is planned into **draft
specs** and how a draft spec becomes a real spec with reconciled child issues.
The agent rules live in the `pathable-engineering` plugin's skills, with what
is specific to this repository in the Issues section of
[`.agents/planning.md`](../../.agents/planning.md#issues), and they win where
this guide differs. [GLOSSARY.md](../../GLOSSARY.md) defines **Draft spec**, **Milestone**,
**Spec** and **Child issue**.

## Planning a milestone

1. **Grill the milestone** with `/pathable-engineering:grill-me`, following the
   milestone tree in [`.agents/planning.md`](../../.agents/planning.md#milestone).
2. **`/pathable-engineering:to-milestone`** writes nothing until you approve,
   then files the drafts in dependency order.
3. **`/pathable-engineering:spec-milestone <milestone URL>`** takes the drafts
   to specs one at a time, each in its own session, and ends with a read-only
   consistency review. Run it again to resume.

The milestone is then ready for `/pathable-engineering:orchestrate-milestone`.

## Why a draft spec exists

A draft spec is an issue with no parent whose title starts with `draft:`. It
records earlier thinking, not a decision, so its body only seeds a grilling
session and its sub-issues may be kept, moved, closed or split. A comment on a draft
outranks its body, so people correct a draft with a comment instead of editing
it. No delivery runs on a draft; nothing yet stops a delivery command from
running on one, so check the title first. The milestone description holds the
settled requirements every spec must respect, and specs that are no longer
drafts are settled too.

## Why the flow has three steps

Each draft goes through one session, so the agent holds the milestone and the
settled specs fixed while it works on one draft:

1. **Grill** the draft as an open plan. It writes nothing to GitHub, so you can
   change your mind before anything is filed.
2. **`/pathable-engineering:to-spec`** edits the draft in place into a real spec after your yes.
   From then on the issue is a spec, not a draft.
3. **`/pathable-engineering:to-tickets`** reconciles the spec's existing sub-issues before it
   proposes new ones, and shows the whole plan before applying it. It never
   edits another draft's body. Run it even when the spec fits one pull request,
   if the draft had sub-issues, so they are moved or closed rather than left
   stale.

The shared `to-spec` and `to-tickets` skills own the details; the Issues
section of [`.agents/planning.md`](../../.agents/planning.md#issues) adds this
repository's labels, risk tiers and Contract impact section. The spec is then
ready for `/pathable-engineering:orchestrate-spec` or, when it fits one pull
request, `orchestrate`.
