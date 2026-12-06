# Implementer: styles rules

These rules add to the `role-common` and `role-implementer` skills of the
`pathable-engineering` plugin. Where they seem to loosen a core rule, the core
rule wins.

## Extra brief fields

- `acceptance`: the Section 508 and defect checks that bear on a rendering
  path, or `none`. It may be `none` only when the task touches no rendering
  path (SCSS, fixtures, stories, component pages). A rendering-path task with
  no `acceptance` field is a missing field: ask the lead and stop.
- `seam`: the seam under test, from the delivery issue's agreed verification
  seams, marked durable or one-off as the issue records it, or `none` with the
  reason.

## Work

- Before you edit, read the routing table in `AGENTS.md` and the files it
  routes to for the paths in your brief, such as `packages/styles/AGENTS.md`
  and `packages/styles/BRAND_RULES.md` for SCSS. Where `AGENTS.md` describes
  the current refactor, follow it.
- Write the check for the `seam` before the implementation, one slice at a
  time: the check, then the code that satisfies it, then the next slice.
  Commit the check only when the `seam` is durable. A one-off check stays out
  of the tree; report what it showed under `Scaffolding`.
- Write the change to meet each `acceptance` item. The checker probes them
  after you reply.
- `quick checks` never include a full Storybook suite or a full fixture or
  component-page run.

## Boundaries

- Do not edit guardrail files (`.claude/`, `.agents/`, check configuration,
  `docs/engineering/`, the root `package.json`) unless the brief names them.
- Never add `eslint-disable`, `stylelint-disable`, `prettier-ignore`,
  `markdownlint-disable`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck` or
  any other comment, directive or configuration whose purpose is to silence a
  check.
- A difference between a component page in `components/` or a fixture in
  `fixtures/` and an in-scope static component's CSS is a defect in the CSS.
  Never change the page or fixture to match the CSS; report it under
  Conflicts when the brief would need that.
