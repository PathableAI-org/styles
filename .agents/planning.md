# Planning

This is the planning file the `pathable-engineering` planning skills read
(`grilling`, `grill-me`, `grill-with-docs` and `domain-modeling`). The skills
hold the method; this file holds what is specific to the PathAble design
system. Links are relative to `.agents/`.

## Plans

### Delivery

A delivery is a change to this design system. Seed the design tree from the
spec sections defined in [the `to-spec` skill](skills/to-spec/SKILL.md), in
this order. Link the skill; do not restate its rules. The skill and the
documents it names win on any conflict.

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

A milestone is defined in [GLOSSARY.md](../GLOSSARY.md).
[The `to-milestone` skill](skills/to-milestone/SKILL.md) holds the milestone
description template; do not restate it.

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

## Seeding from an issue

When the issue is a **draft spec** (see [GLOSSARY.md](../GLOSSARY.md)),
passing its URL is the request to read its milestone. Also read:

- the description of the draft's milestone;
- the specs in that milestone whose titles no longer start with `draft:`.

Treat the milestone description and the settled specs as fixed. Before
grilling ends, settle the fate of every existing sub-issue with the person:
**keep**, **move** to another spec, **close** as not planned, or **split**.
`/to-tickets` applies these decisions.

## After grilling

- Delivery: run `/to-spec` to turn the conversation into a spec, and
  `/to-tickets` afterwards if it needs more than one pull request or has
  existing sub-issues. For a draft spec, `/to-spec` edits the draft in place.
- Milestone: run `/to-milestone`, passing the milestone URL to re-plan an
  existing one.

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

## Extra rules

- Stay inside the current refactor's scope in [AGENTS.md](../AGENTS.md): do
  not plan work on `@pathableai/react` or other retained, deferred surfaces
  unless the person explicitly puts one in scope.
