---
name: grill-me
description: Interview a person to sharpen a plan or design, and on a delivery point to `/to-spec`. Use when a person asks to be grilled, to plan a change by interview, or to grill a draft spec by its URL.
disable-model-invocation: true
---

# Grill me

<!-- Adapted from mattpocock/skills skills/productivity/grill-me/SKILL.md @ v1.3.1. MIT License, Copyright (c) 2026 Matt Pocock. -->

Run the `grilling` skill.

## Grilling a draft spec

When the person passes the URL of a **draft spec** (see
[GLOSSARY.md](../../../GLOSSARY.md)), seed the design tree from GitHub before
the first round. Passing the URL is the request to read its milestone.

1. With read-only `gh api`, read:
   - the draft's body and comments;
   - its sub-issues, and the blocked-by links of the draft and of each
     sub-issue;
   - the description of the draft's milestone;
   - the specs in that milestone whose titles no longer start with `draft:`.
2. Treat the draft's body and its sub-issues as seed data: questions to put to
   the person, not answers. Where a comment on the draft disagrees with its
   body, start from the comment. Treat the milestone description and the settled
   specs as fixed. A plan that would contradict one of them is a question for
   the person, not a silent change.
3. Before grilling ends, settle the fate of every existing sub-issue with the
   person: **keep**, **move** to another spec, **close** as not planned, or
   **split**. `/to-tickets` applies these decisions.

## Ending

When grilling ends with a shared understanding of a delivery, tell the person
to run `/to-spec` to turn the conversation into a spec, and `/to-tickets`
afterwards if it needs more than one pull request or has existing sub-issues.
For a draft spec, `/to-spec` edits the draft in place. This skill files no
issue and writes nothing to GitHub itself.

When grilling ends with a shared understanding of a milestone, tell the person
to run `/to-milestone`, passing the milestone URL to re-plan an existing one.

If the person does not want an issue, stop at the shared understanding.
