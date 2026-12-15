# Drift review

This is the drift file the `pathable-engineering` `drift-review` skill reads.
The skill holds the procedure, the core categories, the finding fields and the
issue format; this file holds what is specific to the PathAble design system.
Links are relative to `.agents/`. [Drift review](../docs/engineering/drift-review.md)
explains the review for people.

## Areas

Each area names its owning documents and its paths as Git pathspecs relative
to the repository root, so `git log <sha>..HEAD -- <paths>` measures its
churn. When code moves or a new owning document appears, update this list in
the same pull request.

During the current static styles refactor, scheduled selection skips the areas
marked `Scheduled: no`. Review one only when the maintainer explicitly asks
for that area. This keeps existing code visible without turning drift review
into modernization work of the React public API or its consumer guidance,
which change only when a task puts them in scope, as
[AGENTS.md](../AGENTS.md) says.

### `tokens`

Tokens and foundations: color, typography, spacing, radius, elevation, fonts,
the semantic layer and the default theme.

- Owners: [`packages/styles/AGENTS.md`](../packages/styles/AGENTS.md) and
  [`BRAND_RULES.md`](../packages/styles/BRAND_RULES.md)
- Paths:
  - `packages/styles/AGENTS.md`
  - `packages/styles/BRAND_RULES.md`
  - `packages/styles/src/_colors.scss`
  - `packages/styles/src/_typography.scss`
  - `packages/styles/src/_spacing.scss`
  - `packages/styles/src/_radius.scss`
  - `packages/styles/src/_elevation.scss`
  - `packages/styles/src/_fonts.scss`
  - `packages/styles/src/_semantic.scss`
  - `packages/styles/src/_uswds-theme.scss`
  - `packages/styles/src/theme-default.scss`
  - `packages/styles/src/index.scss`
  - `packages/styles/scripts/lint-tokens.mjs`
  - `packages/styles/scripts/copy-fonts.mjs`
  - `packages/styles/src/stories/brand`

### `utilities`

The utility classes and their configuration.

- Owners: [`packages/styles/AGENTS.md`](../packages/styles/AGENTS.md)
- Paths:
  - `packages/styles/AGENTS.md`
  - `packages/styles/src/_utilities.scss`
  - `packages/styles/src/_utilities-config.scss`
  - `packages/styles/src/_utilities-tokens.scss`
  - `packages/styles/src/utilities.scss`
  - `packages/styles/src/stories/utilities`
  - `packages/styles/test/selective-import.scss`

### `component-wrappers`

The `.pathable-*` component classes and their styles stories.

- Owners: [`packages/styles/AGENTS.md`](../packages/styles/AGENTS.md),
  [`packages/styles/README.md`](../packages/styles/README.md)
- Paths:
  - `packages/styles/AGENTS.md`
  - `packages/styles/README.md`
  - `packages/styles/src/pathable-component-wrappers`
  - `packages/styles/src/components.scss`
  - `packages/styles/src/stories/components`
  - `packages/styles/src/stories/recipes`

### `react-primitives`

The `@pathableai/react` components, their internals and entry point.

- Scheduled: no
- Owners: [`packages/react/README.md`](../packages/react/README.md) and
  [Component testing](../docs/testing/README.md)
- Paths:
  - `packages/react/README.md`
  - `packages/react/docs`
  - `packages/react/src/components`
  - `packages/react/src/internal`
  - `packages/react/src/index.ts`
  - `packages/react/package.json`
  - `docs/testing`

### `agent-guidance`

The installed styles component guidance and the styles package-wide guidance
entry point, `packages/styles/components/SKILL.md`, generated from
`components/entry-point.md`.

- Owners: [GLOSSARY.md](../GLOSSARY.md), [Git workflow](git-workflow.md),
  [`components/README.md`](../components/README.md)
- Paths:
  - `components`
  - `fixtures`
  - `packages/styles/components`
  - `scripts/component-docs`

### `react-agent-guidance`

The retained consumer guidance shipped with `@pathableai/react` and the checks
that keep it synchronized. It is not reviewed on a schedule; review it only
when the maintainer explicitly requests it.

- Scheduled: no
- Owners: [GLOSSARY.md](../GLOSSARY.md) and
  [Git workflow](git-workflow.md)
- Paths:
  - `components/react`
  - `scripts/check-agent-guidance.mjs`
  - `scripts/check-agent-guidance.test.mjs`

### `storybook-infrastructure`

The Storybook app, the shared behaviour contracts, the test-runner
lifecycle and the accessibility exceptions.

- Owners: [Component testing](../docs/testing/README.md) and
  [Tooling and structure](../docs/testing/tooling-and-structure.md)
- Paths:
  - `docs/testing/tooling-and-structure.md`
  - `apps/storybook`
  - `packages/storybook-contracts`
  - `scripts/test-storybook.mjs`
  - `scripts/accessibility-exceptions.mjs`
  - `scripts/storybook-evidence-report.mjs`

## Categories

The review also reads each area's stories, and the package `AGENTS.md` or
README for each package it touches.

| Category          | Drift it looks for                                                                                                                           |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `source-first`    | React API whose visual behaviour has no `packages/styles` class, token or documented pattern behind it                                       |
| `wrapper-styling` | Private CSS or style objects in `packages/react` that change visual semantics outside the `@pathableai/styles` contract                      |
| `naming-parity`   | A React component whose name no longer matches the CamelCase form of its styles component name                                               |
| `token-usage`     | Raw values that have a semantic token, or Sass variables without a published custom property                                                 |
| `story-contract`  | A supported state with no deterministic named story, or stories that drifted from the component's documented states                          |
| `accessibility`   | A documented keyboard, focus or ARIA promise no interaction story exercises, or an accessibility exception whose rationale no longer applies |
| `guidance-drift`  | Consumer agent guidance that no longer matches the public API                                                                                |

Checks:

- **contract-drift**: the promises to check include classes, modifiers,
  tokens, props, exports, entry points, keyboard behaviour and import rules in
  the owning document or README.
- **source-first** and **naming-parity**: for each React component, find the
  `pathable-*` styles component it wraps and check the name and the mapping of
  each visual prop to a styles class or token.
- **wrapper-styling**: search `packages/react/src` for inline styles, CSS
  imports and class strings outside the `.pathable-*` contract.
- **token-usage**: search the area for raw colour, size and shadow values, and
  for Sass variables without a published custom property.
- **story-contract** and **accessibility**: for each documented state and
  keyboard promise, find the named story and interaction test that covers it.
  Re-read each entry in `scripts/accessibility-exceptions.mjs` that touches
  the area and check its rationale still holds.
- **guidance-drift**: compare the consumer agent guidance with the current
  exports and props.
- **duplication**: search both packages for helpers, tokens, mixins or
  constants that mean the same thing.

An accessibility violation is `blocking`, like a broken documented promise.

## Context-only tools

Lint, stylelint, token-lint, typecheck and test-runner findings.

## Label

never-create

## Extra rules

- Drift review is [not started yet](../docs/engineering/orchestration.md#decisions): the `drift` label, the
  **Drift review log** tracking issue and any scheduled task do not exist, so
  the skill can only report findings, in a `dry-run` or interactive run. When
  the maintainer starts it, the intended form is a scheduled cloud task
  running the skill against the default branch.
- A difference between a component page or fixture and an in-scope
  component's CSS is a defect in the CSS ([AGENTS.md](../AGENTS.md)).
