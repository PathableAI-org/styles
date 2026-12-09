# Visual review

This document explains why the visual review works as it does. The rules an
agent follows live in the `visual-reviewer` skill, under
`.agents/skills/visual-reviewer/`, and its reference pages; this page states
none of them.

[Code review](code-review.md) owns the review of the code itself.
[The verification harness](verification-harness.md) owns claims and their
evidence. [Git workflow](git-workflow.md) owns the review that a person
applies.

## What it is for

The visual review subagent is an agent with a clean context, running on `opus`
at `high` effort. It looks at screenshots of what the local commits of a
delivery issue render, before and after the change, and judges whether every
visible difference is intended, described and free of defects.

The code reviewer reads the diff and can only infer what it renders. The visual
reviewer looks at the rendered result, as a person reviewing the pull request
would, and replies to the lead session with what it saw. There is no gate: the
lead answers every finding.

## When a visual review runs

A change that cannot alter what the compiled CSS renders gains nothing from a
visual review, and building and capturing both revisions is slow. So a cheap,
mechanical classification of the changed paths decides first, and the lead never
judges by hand. The capture knows nothing about Storybook, because what matters
is what the shipped CSS renders, not how a story presents it. Work that is only
visual gets a review at every tier because the review is its evidence.

The classification is in
[`scripts/visual-capture/classify.mjs`](../../scripts/visual-capture/classify.mjs);
the skill's [When a visual review runs](../../.agents/skills/visual-reviewer/when-it-runs.md)
page lists the paths it admits and the verdicts.

## Why the capture is separate from the judging

Capturing is mechanical and judging is not, so they are split. The lead runs the
script and the reviewer never does, which keeps the reviewer's judgement tied to
a fixed set of images and keeps it from building or capturing anything itself.
The script chooses fixture files from what changed so that the reviewer looks at
every rendering the change can touch and no more. Captures are evidence and are
never committed.

## Priorities

Section 508 comes first because a failure of it is a legal and a user harm, and
no brand rule or instruction outweighs that. The repository's own accessibility
and responsive-state rules come next, then the brand book, then the task's
intent. A conflict between an instruction and Section 508 goes to a person
instead of being settled by the agent, because the agent is not the one to
decide that an accessibility failure is acceptable. Only the default theme must
follow the brand book, because other themes are consumers' own. The criteria
each priority covers are listed on the skill's
[Priorities](../../.agents/skills/visual-reviewer/priorities.md) page.

## Why it judges blind first

The review has two passes so that the author's account cannot anchor what the
reviewer sees. It writes down what it sees before it reads what the task says,
then matches the two. A difference the task does not describe is worth a
question however small, and a stated change that does not show is one too.

## Why findings have a fixed shape

A fixed set of fields and categories lets the lead answer every finding
mechanically and lets a later round close it. A cap on the number of findings
keeps a reply readable.

## Why the screenshots page is private

The page is evidence for a person who wants to look at the same images; the
reply is the review. It stays private and off the pull request so that images
do not spread beyond the people who need them.

## Why the loop carries pairs forward

On a repeat round only the pairs that changed need judging again. Carrying the
rest forward keeps rounds short without losing coverage, since the intent pass
still reads the task in full every round.

## Known limits

The review has blind spots, which the skill lists: it sees one browser, only
emulates `forced-colors` and reduced motion, and judges only fixture files, so
a rendering no fixture shows is invisible to it. That is why it can report an
affected state as missing rather than pass it.
