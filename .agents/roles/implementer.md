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
- The check you write first, as your role skill says, is the check at the
  `seam`. It goes in the tree only when the `seam` is marked durable.
- Write the change to meet each `acceptance` item. The checker probes them
  after you reply.
- `quick checks` never include a full Storybook suite or a full fixture or
  component-page run.

## Effect code

When your task touches Effect code, always load the `effect-lookup` skill
before you write any, then `effect-v4`, `effect-schema` or `effect-testing`,
whichever the work needs. Follow the
[Effect conventions](../effect.md).

## Guardrail files

- Change a file under the
  [guardrail paths](../git-workflow.md#guardrail-paths) only with the `Edit`
  or `Write` tool, never through a shell command: not with a Python or Node
  script, `sed -i`, a redirection, or a formatter or fixer in write mode, such
  as `prettier --write`, run on such a file or on a folder that holds one. Fix
  what a format or lint check reports there with `Edit`. A
  [hook on shell writes](../guardrails.md#shell-writes-to-guardrail-paths)
  asks a person before such a command, or stops the agent after it, and the
  delivery waits for the answer.
- When `Edit` and `Write` cannot make a change, such as a delete or a rename,
  report it to the lead instead.
- If the hook stops you, leave the files as they are and report it to the
  lead.

## Boundaries

- A difference between a component page in `components/` or a fixture in
  `fixtures/` and an in-scope static component's CSS is a defect in the CSS.
  Never change the page or fixture to match the CSS; report it under
  Conflicts when the brief would need that.
