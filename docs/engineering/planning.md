# Planning milestones and draft epics

This guide is for people. It explains how a milestone is planned into **draft
epics** and how a draft epic becomes a real epic with reconciled child issues.
The agent rules live in the `pathable-engineering` plugin's skills, with what
is specific to this repository in the Issues section of
[`.agents/planning.md`](../../.agents/planning.md#issues), and they win where
this guide differs. [GLOSSARY.md](../../GLOSSARY.md) defines **Draft epic**, **Milestone**,
**Epic** and **Child issue**.

## Planning a milestone

1. **Grill the milestone** with `/pathable-engineering:grill-me`, following the
   milestone tree in [`.agents/planning.md`](../../.agents/planning.md#milestone).
2. **`/pathable-engineering:to-milestone`** writes nothing until you approve,
   then files the drafts in dependency order.
3. **`/pathable-engineering:epic-milestone <milestone URL>`** takes the drafts
   to epics one at a time, each in its own session, and ends with a read-only
   consistency review. Run it again to resume.

The milestone is then ready for `/pathable-engineering:orchestrate-milestone`.

## Why a draft epic exists

A draft epic is an issue with no parent whose title starts with `draft:`. It
records earlier thinking, not a decision, so its body only seeds a grilling
session and its sub-issues may be kept, moved, closed or split. A comment on a draft
outranks its body, so people correct a draft with a comment instead of editing
it. No delivery runs on a draft; nothing yet stops a delivery command from
running on one, so check the title first. The milestone description holds the
settled goal, outcomes, guarantees and boundaries every epic must respect, and epics that are no longer
drafts are settled too.

## Why the flow has three steps

Each draft goes through one session, so the agent holds the milestone and the
settled epics fixed while it works on one draft:

1. **Grill** the draft as an open plan. It writes nothing to GitHub, so you can
   change your mind before anything is filed.
2. **`/pathable-engineering:to-epic`** edits the draft in place into a real epic after your yes.
   From then on the issue is an epic, not a draft.
3. **`/pathable-engineering:to-tickets`** reconciles the epic's existing sub-issues before it
   proposes new ones, and shows the whole plan before applying it. It never
   edits another draft's body. Run it even when the epic fits one pull request,
   if the draft had sub-issues, so they are moved or closed rather than left
   stale.

The shared `to-epic` and `to-tickets` skills own the details; the Issues
section of [`.agents/planning.md`](../../.agents/planning.md#issues) adds this
repository's labels, risk tiers and Contract impact section. The epic is then
ready for `/pathable-engineering:orchestrate-epic` or, when it fits one pull
request, `orchestrate`.

## Why grilling settles contract decisions here

In a repository with written requirements, the shared grilling skill parks a
decision a consumer would have to be told about, so that a requirement settles
it. This repository keeps none, and most of its decisions are visible CSS or
API changes, so parking them would leave them with no owner. The skill
therefore settles them with you, and the epic records them under Contract
impact.
