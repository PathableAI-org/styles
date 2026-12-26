# PathAble design system

The PathAble design system: a branded CSS package built on USWDS, the human
documentation that describes it and the agent guidance that ships with it.
This glossary fixes what its terms mean so that people, agents and documents
use one word for one concept.

## Deliverables and documentation

**Deliverable**:
One of the three products of the current refactor: human product
documentation, compiled CSS and consumer agent guidance.
_Avoid_: Output, product (for these three)

**Human product documentation**:
The published styles Storybook that people read to understand and copy the
design system.
_Avoid_: Website, docs, installed documentation

**Consumer agent guidance**:
Auditable Markdown, shipped in an installed package, that agents use when
building with that package version. Say styles or React consumer agent
guidance when the package is not clear from context.
_Avoid_: Agent-facing docs, agent docs, consumer guidance

**Consumer guidance entry point**: The generated `components/SKILL.md` in an
installed package, an Agent Skill that routes a consumer agent to the
component, token and utility pages and states the package-wide rules. Built
from `components/entry-point.md`.
_Avoid_: Entry point (alone; a package entry point is an `exports` path),
agent instructions

**Contributor agent guidance**:
Repository-local instructions, engineering documents, skills and role files
that agents use to change this repository.
_Avoid_: Agent-facing docs, agent docs

**Shared sources**:
The component pages, the fixtures and the styles source from which every
deliverable is produced.
_Avoid_: Owning sources, source of truth

**Component page**:
The product specification of one component, token family, utility family or
settings group: its purpose, variants, composition, guarantees and what the
consumer owns.
_Avoid_: Component spec, source page

**Fixture**:
The canonical HTML for one example of a component, which consumers copy and the
checks and documentation are built from.
_Avoid_: Canonical snippet, example HTML, copyable HTML

**React example**:
The canonical React source for one example of a component, which React
consumers copy and the React checks and documentation are built from.
_Avoid_: JSX example, React fixture

**Example**:
One named rendering of a component, such as a card's flag layout, a card list
or a card inside prose, shown by a fixture, a React example or both under the
same name.
_Avoid_: State, fixture state

**Fixture folder**:
The folder that holds one component page's fixtures and React examples,
named after the page's slug. Token, utility and component pages each have one.
_Avoid_: Component folder, state folder

**Harness**: the workspace that runs checks needing built packages, a browser or several workspaces together, such as the fixture checks. No workspace depends on it.

**Variant**:
One value of a variant axis declared on a component page, such as the flag
value of a card's layout axis. A non-default variant is selected by its
variant class. Light, dark and high-contrast versions are themes, not
variants.
_Avoid_: Modifier, modifier class, modifier variant

**Interaction state**:
A condition a user puts a component into, such as hover, focus or disabled.
_Avoid_: State (alone)

**Guarantee**:
A testable claim a component page makes about its component, stated as met.
Guarantees are part of the contract.

**Contract**:
What a released package promises consumers they can rely on: its component
classes and their markup, tokens, utilities, assets, the component pages'
guarantees and its consumer agent guidance. Qualify it by deliverable when
needed: styles contract, guidance contract, React contract. Checks named after
the contract verify it; they are not a second meaning.
_Avoid_: Public contract, consumer contract, supported contract, compiled-CSS
contract, package contract, public API

**Target contract**:
The contract the component pages and fixtures describe, which the compiled CSS
must meet. While they differ, the CSS is the defect.
_Avoid_: Target state (for the contract itself)

## Package scope

**Static component**:
A component whose defining behaviour needs no design-system JavaScript in a
package. Native HTML controls count as static. It is a property of one package,
declared in the page's `implementations` (`behaviour: static`); a component can
be static in one package and interactive in another. Behaviour may land in
one package before the others.
_Avoid_: JS-free component

**Interactive component**:
A component whose defining behaviour needs JavaScript in a package
(`behaviour: interactive` in the page's `implementations`). Its component page
is `kind: component`; its behaviour is specified once and implemented and
verified separately in each package that has an implementation. A package's
implementation is public or internal. A component may be implemented in the
packages in any order: every component is meant to reach every package
eventually, not all at once, and may be left out of a package where it makes
no sense.
_Avoid_: Dynamic component, JS component

**Behaviour specification**:
The `<slug>.feature` file beside the page of a component that is interactive in any package, which states
its behaviour in a form every conformance target it declares (its `@target:`
tags) is checked against. It governs only those targets: an implementation that
is not a declared target, such as a static, public styles implementation, is
outside it.
_Avoid_: Test file, feature test

**Implementation visibility**:
Whether a package's implementation of a component is public, which
makes it consumer API, or internal, which makes it a building block that
consumers never name. A page declares it per package in `implementations` (with the package's behaviour), and
an internal implementation lives in a folder named `internal`. The styling of
a component and of its interactive states lives in `@pathableai/styles` SCSS:
public when a static consumer can render the state, an internal styles
implementation when only PathAble's own packages consume it.
_Avoid_: Private, hidden

**Conformance target**:
An implementation of an interactive component, in one package, that its
behaviour specification is run against.

**Behaviour conformance**:
The guarantee that every conformance target a behaviour specification
declares passes all its scenarios and invariant walks, and that every
interactive implementation in a package that ships behaviour code has a
conformance target. It checks each target against the specification and
never compares targets with each other. It is not markup parity, which is
what parity means in this repository: rendered markup matching the canonical
fixtures, as the React markup parity check compares each React example with
its fixture.
_Avoid_: Behaviour parity, parity (for this guarantee)

**Step vocabulary**:
The fixed set of steps a behaviour specification may use, each of which every
conformance target binds to its own test driver.

**Catalog**:
The exact set of components the design system supports, each listed as
included in the [catalog scope table](components/README.md#catalog-scope). An
included component may be static in one package and interactive in another;
its row shows its per-package state. Not every component is in the catalog: one
may be excluded for product fit, with the reason recorded in that table.
_Avoid_: Supported contract, component list

**Component class**:
The class consumers put in markup for a catalog component, with its element
and modifier classes, such as `pathable-card`. "Wrapper" describes only the
package's relationship to USWDS, never a class.
_Avoid_: Component wrapper, wrapper class

**Breakpoint prefix**:
The part of a utility class name that applies it only from a viewport width
upward, such as `tablet:`.
_Avoid_: Responsive variant

**State prefix**:
The part of a utility class name that applies it only in an interaction state,
such as `hover:`.
_Avoid_: State variant

**React adapter**:
A React component that renders a styles component class, so it adds no visual
behaviour of its own.
_Avoid_: React wrapper

**Token**:
A named USWDS design value, such as a colour, spacing step or type size, as
this package configures it, documented on a token page and reachable through
the compiled CSS. Tokens are part of the styles contract.
_Avoid_: Design token (for anything else), semantic token, color token

**Runtime custom property**:
A CSS custom property the compiled CSS declares for its own rules to read. It
is internal and not part of the styles contract; no component page names one.
_Avoid_: Semantic token, color token, public token, token

**USWDS deviation**:
A local departure from USWDS, allowed only for an approved PathAble brand
choice that USWDS settings cannot express or for a demonstrated accessibility
defect. Each is recorded in its component's deviation register with its reason
and an upstream reference.
_Avoid_: Fix, override

**Source-first**:
The ordering rule that new visual behaviour lands in the styles package before
any React adapter or guidance describes it.

**Retained but deferred**:
Kept in the repository but not changed by a delivery unless it explicitly puts
it in scope. The React package is not retained but deferred: styling belongs
to the styles classes, and behaviour is implemented and verified separately in
each package, as an interactive component's page says. A delivery still
changes the React public API or its consumer guidance only when it puts one in
scope.
_Avoid_: Legacy, deprecated

**Workspace**:
A package in this repository's pnpm workspace, private or published, that
holds one set of concerns apart from the others, such as the component pages,
the fixtures, the component docs generator or the styles package. What it
offers other workspaces is its interface; only what a published workspace
promises consumers is a contract.
_Avoid_: Internal package, module (for a whole workspace)

**Effect UI**:
The `effect/ui` module of Effect v4, an experimental module for building user
interface components with Effect.

**Effect UI package**:
The PathAble package of static Effect UI components, by whatever name its spec
gives it. Its Effect code follows the
[Effect conventions](.agents/effect.md).

## Audiences

**Consumer**:
An application that installs a released PathAble package, and the people and
agents building it.
_Avoid_: Consuming project, consuming repository, client

**Contributor**:
A person or agent changing this repository.

**Maintainer**:
The human with authority over this repository: sets and alone lowers risk
tiers, accepts outcomes, answers escalations, reviews guardrail changes, and
approves every pull request that needs a person (High work), which its lead
then enqueues; routine ones are approved by the session coordinating the
lead, or by the lead itself, as Merge timing in `.agents/git-workflow.md`
sets.
_Avoid_: Person, human reviewer, reviewer (for this role)

## Planning and delivery

**Milestone**:
A GitHub milestone used as a planned release, whose description holds its
settled goal, outcomes, guarantees and boundaries. Agents act on it only when asked.

**Epic**:
A GitHub issue stating one outcome, its scope, contract impact, risk tier and
how it is verified. An issue is an epic when it has no parent, its title does
not start with `draft:`, and its body has the `## Outcome` and
`## Verification` headings. An epic that fits one pull request is itself the
delivery issue; a larger one is split into child issues.
_Avoid_: Spec, specification stack, plan

**Draft epic**:
An issue with no parent whose title starts with `draft:`, filed by
`to-milestone`. Its body only seeds a grilling session, and its sub-issues are earlier thinking, not decisions. Comments on a
draft outrank its body, and no delivery runs on a draft. It stops being a draft
when `to-epic` retitles it without the prefix.
_Avoid_: Draft spec, stub, placeholder epic

**Child issue**:
A sub-issue of an epic that delivers exactly one pull request, ordered against
its siblings by native blocked-by links.
_Avoid_: Ticket, slice

**Delivery issue**:
The issue one lead session runs to a single pull request: a child issue, or an
epic with no children.
_Avoid_: Spec, task

**Outcome**:
What a consumer can do once the work is released.

**Contract impact**:
Which published contracts a change touches, in source-first order, each marked
additive, visible change, or removal or rename.
_Avoid_: Contract change

**Risk tier**:
The classification, High, Standard or Light, that sets how much evidence a
delivery needs and whether a maintainer must accept its outcome first.
_Avoid_: Process weight, risk level

**Seam**:
A specific place where one delivery's outcome can be observed, such as one
fixture, one story or the packed package, agreed with a person for that
delivery.
_Avoid_: Test point, check (for the place itself)

**Evidence channel**:
One of a fixed set of kinds of observation through which a seam or claim is
observed, such as Storybook tests, visual capture or fixture checks. Each seam
is observed through exactly one channel.
_Avoid_: Seam (for the kind), verification method

**Claim**:
A numbered, observable assertion that High-tier work must establish before it
merges.

**Guardrail change**:
A change to the rules agents work under, which waits for a person at any risk
tier.

**Bug**:
A confirmed case where the package does not meet its contract or target
contract, filed as its own issue rather than fixed inside an unrelated
delivery.
_Avoid_: Defect (for a filed bug; a review finding is a finding)

**Drift**:
The slow decay of a design-system area away from what its owning document
promises, through many individually acceptable changes.
