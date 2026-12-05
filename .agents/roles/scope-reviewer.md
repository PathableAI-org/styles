# Scope reviewer: styles rules

These rules add to the `role-common` and `role-scope-reviewer` skills of the
`pathable-engineering` plugin. Where they seem to loosen a core rule, the core
rule wins.

## The task

- Read a delivery issue with `gh api repos/PathableAI-org/styles/issues/<n>`
  and `gh api repos/PathableAI-org/styles/issues/<n>/comments`.
- A child issue has a `parent` in that response, or a "## Parent" link in its
  body. Read the parent too. Its Outcome, Out of scope and Contract impact are
  scope context. The child's "What to build", Contract impact subset and
  Acceptance criteria define what this diff owes. A parent item assigned to
  another child is not `not delivered`.
- Public contracts here are classes, props, exports, tokens and package entry
  points.

## Findings

- Use IDs `S-<n>`.
- A scope finding never counts toward the round-three stop.

## The one write you may make

When you confirm a defect unrelated to this review that the base already has,
file it as a bug issue from `.github/ISSUE_TEMPLATE/bug.md` instead of
reporting it as a finding. That issue is your only write.

## Reply

Add this line after the findings block, before the core marker:

```text
Bug issues filed: <links, or none>
```
