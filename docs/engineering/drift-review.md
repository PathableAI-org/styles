# Drift review

This guide is for people. Agents follow the `drift-review` skill of the
`pathable-engineering` plugin and this repository's drift file,
[`.agents/drift-review.md`](../../.agents/drift-review.md). When this guide and
those disagree, they win.

Per-pull-request checks see one diff at a time. Lint, the Storybook
test-runner, Copilot, the verifier and the code reviewer each judge whether a
change is acceptable, not whether an area of the design system still matches
what its owning document promises after many acceptable changes. The drift
review looks for that slow decay. It reviews one area as it stands, files what
it can verify as GitHub issues labelled `drift`, and leaves triage and fixes
to a person.

Drift review is [not started yet](orchestration.md#decisions): the `drift`
label, the **Drift review log** tracking issue and any scheduled task do not
exist, so the skill can only report findings, in a `dry-run` or interactive
run. When the maintainer starts it, the intended form is a scheduled cloud
task running the skill against the default branch.

## How a run works

- **Areas.** The drift file lists the areas of the design system, each with
  its owning documents and its paths. A run reviews one area: the one with the
  most commits since its last review. The React areas are skipped by
  scheduled runs during the static styles refactor.
- **What it looks for.** Code that no longer does what its owning document
  says, duplication, complexity nothing uses, tests and stories that would not
  notice a broken promise, and misleading names. The drift file adds the
  design system's own categories, such as raw values that have a token or a
  documented state with no story.
- **Findings.** Every candidate is verified, and at most five are reported, in
  the same fields the code reviewer uses. A run with no finding is a valid
  result.
- **Issues.** Each finding is one issue labelled `drift`, titled
  `drift(<area>): <summary>`. A finding that matches an open issue becomes a
  comment on it, and one a person closed as not planned is not refiled unless
  the code changed. Every run comments on the **Drift review log** issue, which
  is how the next run knows when each area was last reviewed.

To change the areas or the design system's categories, edit the drift file in
the same pull request that moves the code or adds the owning document.
