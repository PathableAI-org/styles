# Planning

This is the planning file the `pathable-engineering` planning skills read
(`grilling`, `grill-me`, `grill-with-docs` and `domain-modeling`) and the
issue skills read (`to-spec`, `to-tickets`, `to-milestone` and
`spec-milestone`). The skills hold the method; this file holds what is
specific to the PathAble design system. Links are relative to `.agents/`.

## Plans

### Delivery

A delivery is a change to this design system. Seed the design tree from the
spec template of the `pathable-engineering:to-spec` skill, with the additions
in [Issues](#issues), in this order. The skill, this file's
[Issues](#issues) section and the documents they name win on any conflict.

1. **Outcome** and **Consumer** first. Everything else depends on them.
2. **In scope**, **Out of scope** and **Contract impact**. Read
   [GLOSSARY.md](../GLOSSARY.md), [git-workflow.md](git-workflow.md) and the
   owning package documents before recommending.
3. **Dependencies**: what blocks starting and what blocks release.
4. **Risk tier**. Recommend a tier with every trigger that matched, taken from
   [Risk tiers](git-workflow.md#risk-tiers). The maintainer sets it. When it is
   unclear whether a trigger matches, recommend the higher tier.
5. **Verification**: the agreed seams for every tier, each observed through one
   evidence channel in
   [verification-harness.md](verification-harness.md#evidence-channels), and
   numbered claims for High. Then whether each seam's check is durable or
   one-off. Then **Implementation approach**, only when the tier is High.

**Completion evidence** follows from the earlier answers; confirm it last.

### Milestone

A milestone is defined in [GLOSSARY.md](../GLOSSARY.md). The
`pathable-engineering:to-milestone` skill holds the milestone description
template, with the additions in [Issues](#issues); do not restate it.

1. **Outcome** and **Consumer** first.
2. **Scope** and **Contract impact**.
3. **Guarantees**: the testable statements every spec in the milestone keeps
   true.
4. **Shape**: the specs the milestone breaks into and their dependencies, with
   a pilot spec that exercises every guarantee.
5. **Completion boundary**, then **accessibility boundary** when relevant, then
   **Out of scope**.

Keep verification method and implementation detail out of a milestone plan:
they are settled per spec, when each draft is grilled.

## After grilling

- Delivery: run `/pathable-engineering:to-spec` to turn the conversation into
  a spec, and `/pathable-engineering:to-tickets` afterwards if it needs more
  than one pull request or has existing sub-issues. For a draft spec,
  `to-spec` edits the draft in place.
- Milestone: run `/pathable-engineering:to-milestone`, passing the milestone
  URL to re-plan an existing one, then
  `/pathable-engineering:spec-milestone <milestone URL>`.

## Vocabulary

- The agent guidance terms at the top of [AGENTS.md](../AGENTS.md): consumer
  agent guidance and contributor agent guidance are different things, and the
  unqualified "agent-facing docs" is never used.
- The naming conventions in
  [packages/styles/AGENTS.md](../packages/styles/AGENTS.md) and
  [BRAND_RULES.md](../packages/styles/BRAND_RULES.md), including the component
  class naming convention. These documents own naming rules.
- Component names and their pages in `components/`.
- Token names and meanings in `packages/styles/src`.

Example: "AGENTS.md defines consumer agent guidance as Markdown shipped in the
package, but you seem to mean the skills in `.agents/`. That is contributor
agent guidance. Which do you mean?"

## Cross-checks

When the person says how something works, check that the CSS, fixtures and
component pages agree. A difference between a component page or fixture and
an in-scope component's CSS is a defect in the CSS
([AGENTS.md](../AGENTS.md)).

## Edge cases

A component with and without a given modifier, a token used in two contexts, a
consumer on an older package version.

## Decisions

Edit the owner directly once the person says yes:

- **Product direction or package contract**: [AGENTS.md](../AGENTS.md) and the
  owning package documentation.
- **Process, roles, models or tooling**: the Decisions table in
  [docs/engineering/orchestration.md](../docs/engineering/orchestration.md#decisions),
  with the date.
- **One delivery's choice**: that delivery issue, including the alternatives
  considered and rejected.

There is no ADR directory.

## Glossary writes

direct

## Issues

What this repository adds to the shared issue rules of the `to-spec`,
`to-tickets`, `to-milestone` and `spec-milestone` skills.

### Labels

- `to-spec` applies the spec's `risk:*` label and any `package:*` labels.
  For a bug fix it also applies `bug` and exactly one of `package:styles` or
  `package:react`; a bug in both packages is two issues.
- `to-tickets` applies each child issue's `risk:*` label and any `package:*`
  labels, and no other label.
- `to-milestone` applies no labels.

### Risk tiers

The risk-tier document is
[Risk tiers](git-workflow.md#risk-tiers). High work numbers its claims;
Standard and Light work need only the seams and concise acceptance bullets.
Name a tier as High, Standard or Light.

### Layers

A child issue's vertical slice cuts through CSS, fixture, component page and
guidance, and checks.

### Template additions

- **Spec template**, heading `## Contract impact`, after `## Out of scope`,
  with this comment:

  ```markdown
  <!-- Which published contracts change, in source-first order:
  1. @pathableai/styles compiled CSS: tokens, static .pathable-* classes, assets, component-page guarantees, or "none".
  2. @pathableai/styles consumer agent guidance: installed component pages, package-wide selection or bug-reporting guidance, or "none".
  3. Retained/deferred surfaces: @pathableai/react API or React consumer guidance, but only when this issue explicitly puts one in scope; otherwise "none".
  Say whether each change is additive, a visible change, or a removal or rename. Static styles work must not expand into a retained/deferred surface. If an explicitly scoped React change needs a styles contract that does not exist yet, the styles change lands first.
  Name contracts, never file locations. No file paths or code snippets anywhere in this issue. -->
  ```

- **Child issue template**, heading `## Contract impact`, after
  `## What to build`, with this comment:

  ```markdown
  <!-- The subset of the parent's contract impact that this issue delivers, in the same order and with the same additive, visible change, or removal or rename tags, or "none". -->
  ```

  `to-tickets` shows it for each issue when it quizzes the person.

- **Milestone description template**, heading `## Accessibility boundary`,
  after `## Guarantees`, with this comment:

  ```markdown
  <!-- Only when relevant: which accessibility claims are in and out. Delete the section otherwise. -->
  ```

### Wording

- Describe behaviour and public contracts (classes, tokens, props, exports,
  entry points) by name, never by file location.
- A consumer link is a full URL, such as
  `https://github.com/PathableAI-org/pre-ets/issues/123`, and names the
  released package version where the current behaviour was observed.
- For High new behaviour, a maintainer accepts the spec's implementation
  approach and claims before work starts
  ([Process by tier](git-workflow.md#process-by-tier)).

## Extra rules

- Stay inside the current refactor's scope in [AGENTS.md](../AGENTS.md): do
  not plan work on `@pathableai/react` or other retained, deferred surfaces
  unless the person explicitly puts one in scope.
