# Code review

This document explains to people the code review: a subagent that reviews the
local commits of a delivery issue, before anything is pushed, for correctness
reasoning, the design system's owning rules and maintainability, with a clean
context. The reviewer's rules for agents, which win where this page differs,
are the `role-common` and `role-code-reviewer` skills from the
`pathable-engineering` plugin plus this repository's addendum,
[`.agents/roles/code-reviewer.md`](../../.agents/roles/code-reviewer.md).
[The verification harness](verification-harness.md) explains the verification
loop and [Git workflow](git-workflow.md) the review a person applies.

## What it is for

The verifier proves what the styles Storybook and packed packages do. Lint,
stylelint, the token lint, typecheck and the Storybook test-runner check what
tools can check. The reviewer covers what neither can: whether the code's
reasoning holds, whether it follows ownership rules no tool enforces (styles
first, wrappers that add no visual semantics, semantic tokens, deterministic
stories), and whether its stories and tests would notice a regression. Its
findings are input to the lead and then to the human review, not approval.

A separate scope review checks that the diff delivers the accepted scope, no
more and no less, with the plugin's `role-scope-reviewer` skill and
[its addendum](../../.agents/roles/scope-reviewer.md). The code reviewer judges
scope only as `contract-drift`.

## Why it works this way

- **It runs on every tier, on local commits.** Nothing has been pushed, so a
  finding costs a local fix rather than a visible pull request round.
- **It is independent of Copilot.** It does not read Copilot's comments or
  answer them, and Copilot does not read its findings.
- **It starts clean.** It reads the request, the diff, the delivery issue and
  the owning documents the routing table names, never the lead's transcript or
  uncommitted work. A clean context removes anchoring on the implementer's
  reasoning.
- **It leaves tool findings alone.** Lint, token lint, typecheck and test
  runs belong to the checks, and claims belong to the verifier. Duplicating
  them wastes the reviewer's ten findings.
- **It ignores code the slice did not change**, unless the slice makes an
  existing defect reachable. A pre-existing defect it comes across is filed as a
  bug under
  [Defects found along the way](orchestration.md#defects-found-along-the-way),
  not reported as a finding.
- **Test quality has a clear grading.** A tautological test, whose expected
  value comes from the same computation as the code, is blocking because it
  cannot fail. A test coupled to implementation, or tests written in bulk ahead
  of the implementation, are advisory because they cost maintenance but still
  catch regressions. The shared `review-evidence` skill holds the questions.
- **Findings are verified, capped and kept stable.** Every candidate is
  confirmed before it is reported, a review reports at most ten, and a finding
  keeps its ID until a later review closes it, so the lead can track it.
- **Repeat rounds review only what changed**, and fall back to a full review
  when the earlier one may have dropped candidates the incremental search would
  not revisit (a rewritten history, a changed base or a review that hit the
  cap). The branch may merge its base in, so the search uses a range that does
  not sweep the base branch's changes into the review.

## Findings, replies and escalation

The reviewer replies to the lead and nothing else: it posts nothing on GitHub
and records nothing. Findings carry the plugin's fields plus a failure scenario
and a confidence, and the reviewer drops anything less than medium. A finding
is blocking when it would let the slice merge with a defect, an ownership or
accessibility violation, a story or test that cannot fail, unapproved contract
drift, or a test change or new package a person has not accepted. The
plugin's `role-common` skill states the finding fields and the closure states
(`fixed`, `justified`, `withdrawn`), its `role-code-reviewer` skill states the
categories, and this repository's
[addendum](../../.agents/roles/code-reviewer.md) adds its own fields and
categories.

The lead answers every finding, advisory ones included, and does not push while
a blocking finding is open. A blocking finding closed as justified goes in the
pull request's **Decisions for the reviewer**. There is no machine gate: the
review is clean when no blocking finding or escalation is open, and the lead
applies that before it pushes. A finding that belongs to the accepted delivery
issue (see the [corrections table](git-workflow.md#corrections)), a
disagreement in which the lead rejects a finding and the reviewer rejects the
lead's justification, and a blocking finding still open in round three go to a
person through the lead.

## Boundaries and model

The reviewer is read-only. It edits no branch, pull request or issue and does
not write patches; it names the defect, where it is and how it fails. Its only
GitHub write is a bug issue for an unrelated defect. It runs on a strong model
at a fixed setting that does not step up
([Models and effort](orchestration.md#models-and-effort)).
