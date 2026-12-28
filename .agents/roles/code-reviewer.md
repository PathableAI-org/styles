# Code reviewer: styles rules

These rules add to the `role-common` and `role-code-reviewer` skills of the
`pathable-engineering` plugin. Where they seem to loosen a core rule, the core
rule wins.

## What to read

Besides the diff, read the files `AGENTS.md` routes to for each kind of file
the diff changes, such as `packages/styles/AGENTS.md` and
`packages/styles/BRAND_RULES.md` for styles. Read the delivery issue only when
your role skill's steps reach the task, for its accepted scope, contracts and
High-risk claims. Never read Copilot's comments.

When the diff touches Effect code, load the `effect-lookup` and `effect-v4`
skills before you judge it, plus `effect-schema` when it touches schemas and
`effect-testing` when it touches tests. Review it against the
[Effect conventions](../effect.md).

## Extra categories

Review these as well as the core categories.

- `source-first`: a wrapper exposing visual behaviour, a variant or a prop before the `packages/styles` class, token or pattern it maps to exists.
  How to look: for each new or changed React component, variant or prop, find the `packages/styles` class, token or pattern it maps to at `head`.
- `wrapper-styling`: private CSS, inline styles or style objects in a wrapper that change visual semantics outside the `@pathableai/styles` contract.
  How to look: search the React diff for `style=`, CSS imports, CSS modules, styled helpers and hard-coded class strings that are not `.pathable-*` contract classes.
- `naming-parity`: a React component whose name is not the CamelCase form of the styles component name without its `pathable` prefix.
  How to look: check each new or changed component name against its `pathable-*` name.
- `token-usage`: a raw color, size, spacing, radius or elevation value where a semantic token exists, or a Sass variable without its published custom property.
  How to look: search the SCSS and TSX diff for raw hex, `rgb(`, `px`, `rem` and shadow values; check each new Sass token variable has its `--pathable-*` custom property.
- `story-contract`: a new or changed supported state without a deterministic named story, a Playground standing in for one, or a story with randomness, dates or invented props.
  How to look: for each new or changed supported state, find its named story in the styles Storybook.
- `accessibility`: keyboard, focus placement and restoration, accessible names, ARIA state, or a narrow-exception rule that hides a real violation.
  How to look: follow each changed interactive path; check any new entry in `scripts/accessibility-exceptions.mjs` is narrow and justified.
- `guidance-drift`: a public API change the consumer agent guidance should describe but does not, or guidance that now contradicts the code.
  How to look: read `components/react/`, `components/entry-point.md`, the covered pages in `components/pages/` and the React examples in `fixtures/`, or what `pnpm --filter @pathableai/react build` writes to `packages/react/agent-guidance/pathable-react/`.
- `ownership`: code in the wrong package or layer: framework code in `@pathableai/styles`, a styles concern defined in React, or a consumer asked to import `@pathableai/styles` itself.
  How to look: check which package each new piece of code lands in.
- `behaviour-observed`: a branch that new or changed behaviour code (the `modules` of the declared conformance targets) adds that no scenario or invariant in its behaviour specification observes.
  How to look: for each new branch in those modules, find the scenario or `@invariant` assertion in `components/pages/<slug>.feature` whose result would change if the branch were removed or inverted; raise a finding for each branch with none.

For `duplication`, search both packages (`rg` for the name, the literal and
the behaviour) for an existing helper, token or mixin. For `contract-drift`,
compare classes, props, exports and behaviour with the delivery issue and the
current owning files.

## Grading tests

For each changed fixture check, contract test, Storybook play function or unit
test, name the change to production code that should make it fail, and check
that it would. Flag queries by CSS selector or test ID where an accessible
query works.

- A tautological test is `blocking`: its expected value comes from the same
  computation as the code under test, such as a fixture check comparing
  compiled CSS with itself, or a play function asserting the arg it just
  passed.
- A test coupled to implementation is `advisory`: private class names,
  internal call order or a snapshot of incidental markup.
- Tests written in bulk ahead of the implementation are `advisory`, where the
  commits show it.

## Findings

- Use IDs `R-<n>`.
- Add two fields to each finding, after `evidence`:
  - `failure scenario`: concrete inputs or state, and the wrong outcome they
    produce;
  - `confidence`: `high` or `medium`. Drop anything less.
- `blocking` covers an ownership or accessibility violation and unapproved
  contract drift, as well as the core cases.
- Report at most ten findings, blocking ones first. When the previous round
  reported ten, do a full review of `<base>...<head>` this round and say why,
  since it may have dropped candidates.
- Escalate, as well as the core cases, a finding that would change the
  accepted delivery issue, and a disagreement after the lead rejects your
  finding and you reject its justification.

## The one write you may make

When you confirm a defect the base already has and the change does not touch
or make reachable, file it as a bug issue from `.github/ISSUE_TEMPLATE/bug.md`
instead of reporting it as a finding. That issue is your only write.

## Reply

Add this line after the findings block, before the core marker:

```text
Bug issues filed: <links, or none>
```
