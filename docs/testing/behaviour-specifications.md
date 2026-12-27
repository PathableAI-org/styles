# Behaviour specifications

A behaviour specification is the Gherkin file `<slug>.feature` that sits beside
an interactive component page in `components/pages/`. It states the
component's behaviour once, in the shared step vocabulary, so that every
implementation can be run against it. The harness that checks and runs these
files is the private `@pathableai/behaviour-harness` workspace
([README](../../packages/behaviour-harness/README.md)). This page is for
contributors who write or change a specification, a target or a step.

## Writing a feature file

- Put the file in `components/pages/`, named after the page: `accordion.md`
  has `accordion.feature`. The component page check fails a page that is interactive in any package
  (`implementations`) without it.
- Tag the feature with one `@target:<name>` for each conformance target it
  governs. The specification governs only those targets: an implementation in a
  package it declares no target for, such as a static, public styles
  implementation, is outside it. The check fails a feature with no target tag
  or one that names an undeclared target.
- Use `Scenario`, `Background` and `Rule`. Do not use `Scenario Outline`,
  `Examples` or data tables; the lint fails them.
- Write each step in the registry's vocabulary. A step that matches no
  registry pattern, or more than one, fails the check.
- A plain scenario is an example: it runs once against each target, with its
  own steps, and names the state it expects. Name the example with
  `Given the "<name>" example`.
- A scenario tagged `@invariant` is a rule that must hold in every state: the
  harness checks it after every step of every walk. It may use only
  `assertion` steps, after an optional first `Given the "<name>" example` that
  limits it to that example. It may not name its example
  [at a narrow viewport](#narrow-viewports).
- Every state a scenario or walk reaches, on every target, must also be markup
  the component's canonical fixtures contain: no class outside the fixtures
  and the styles class list (the styles modules' classes, the component's
  internal stylesheet and the public utilities, layout grid included), no
  `role`, `hidden`, `aria-*` or `data-*` attribute name the fixtures lack, no
  `style` attribute. The harness checks it without a step in the feature; see
  the markup contract in the
  [harness README](../../packages/behaviour-harness/README.md#running-a-feature).
- Cite references in the feature description, for behaviour and not for code.
- List each deviation from the references in one Feature description paragraph
  that starts exactly `Deviations from the references, each with its reason:`,
  followed by hyphen bullets whose continuation lines are indented. The
  documentation reads that paragraph (`behaviourOf` in
  `@pathableai/behaviour-specification`) and joins each bullet's lines with
  single spaces.

[`components/pages/accordion.feature`](../../components/pages/accordion.feature)
is the worked example.

## What the accordion specification observes

The accordion's toggle rules are observed in both modes, on every target:

- In a single-open accordion, opening a section closes the others, and the
  expanded section can be collapsed.
- In a multiple-open accordion, opening a section leaves the other expanded
  sections open, and closing one collapses and hides only that section: the
  other expanded sections stay expanded and visible, and the collapsed ones
  stay collapsed. Opening it again expands it beside them. A change that
  closes every section, keeps the pressed one open, or closes all but the
  pressed one fails the scenario "Closing a section in a multiple-open
  accordion leaves the others".
- A controlled accordion (the `react-controlled` target) runs the same
  scenarios under a parent that stores each change it reports, so the
  accordion must show each reported change. One that renders its own state
  instead of `expanded`, starting from no expanded section or never updating
  it, fails them.

Behaviour steps observe only what renders, so they cannot see these
differences in `@pathableai/react`'s `Accordion`, which leave the DOM the
same:

- a controlled accordion that also updates its own unused state;
- a single-open accordion whose collapse records an ID that no section has;
- an accordion with no `onExpandedChange` that calls it anyway and throws
  after its state is already set;
- a controlled accordion that renders its own copy of the state, seeded from
  `expanded` and updated with each change it reports: under a parent that
  stores each report, the copy always equals `expanded`. Only a parent that
  refuses or rewrites a change would show it.

They belong to React's own unit tests, which kill a package's mutants without
a browser ([#1512](https://github.com/PathableAI-org/styles/issues/1512)), not
to the specification.

## Declaring a target

A conformance target renders the examples a feature names. Define one with
`defineTarget` in
[`target.mjs`](../../packages/behaviour-harness/target.mjs) as
`{ name, package, examples, maxOpen?, modules, clientModules? }`, where `examples` maps an
example name to a function that renders it in a Playwright page, `package` is
the npm package the target belongs to and `modules` lists the
repository-relative paths of the behaviour modules the target implements, which
must belong to that package (the `reference` target names neither).
`clientModules` lists those of the `modules` that hold client code
(`'use client'`). Declare the target in the component's file in
[`targets/`](../../packages/behaviour-harness/targets/), which exports a
`targets` array;
[`targets.mjs`](../../packages/behaviour-harness/targets.mjs) finds the file by
itself. A feature then
opts in with `@target:<name>`. The `reference` target is the harness's
reference accordion behaviour; its examples are named after the canonical
accordion fixtures and render them. A test that needs a faulty target builds
one with `defineTarget` in the test itself and never changes the reference
target or harness code.

A package joins the conformance coverage the same way: declare its targets
through `defineTarget` with its `package`, and tag the specification with them.
The check fails a page whose interactive implementation, in a package outside
`PACKAGES_WITHOUT_BEHAVIOUR_CODE` (today only `@pathableai/styles`, which ships
no JavaScript), has no declared target of that package among the targets the
specification tags. It also fails a declared target that no behaviour
specification tags, because that target would never be run.

## Adding or changing a step

Change the entry in
[`registry.mjs`](../../packages/behaviour-harness/registry.mjs) and its
definition in
[`definitions.mjs`](../../packages/behaviour-harness/definitions.mjs)
together. An entry has a pattern (a Cucumber expression), a meaning and a
kind: `given` names an example, `action` changes the page and `assertion` only
observes it. The runner records every `action` step on the world as
`lastAction`, so an assertion can reason about the action before it. `pnpm
--filter @pathableai/behaviour-harness check` fails an entry with no
definition, a definition with no entry, or a missing meaning or kind.

### Keyboard dismissal and focus containment

A scenario can press `Escape` with the existing key steps and assert
`focus is inside the "<name>" dialog` or `... navigation`. The assertion
holds when the focused element is the one element with that role and exactly
that accessible name, or is inside it. The self-test in
[`browser/escape-focus.spec.mjs`](../../packages/behaviour-harness/browser/escape-focus.spec.mjs)
shows that the steps pass on a working dialog and fail when it does not
contain focus or ignores Escape.

### Roving focus and arrow-key grids

A scenario can press `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`, `Home`,
`End`, `PageUp`, `PageDown`, `Shift+PageUp` and `Shift+PageDown` with the
existing key steps, name a `group` or a `grid` wherever it
names a container, and assert where the tab stop is:
`the "<name>" grid has one tab stop` and
`the tab stop of the "<name>" grid is the "<name>" button`. The walk presses
these keys only for a feature that declares them in
[`@walk-keys`](#what-a-feature-adds-to-its-walks); without it, only a plain
scenario presses them. The
self-test in
[`browser/roving-focus.spec.mjs`](../../packages/behaviour-harness/browser/roving-focus.spec.mjs)
shows that the steps pass on a working grid and fail when it ignores the arrow
keys, its tab stop does not follow focus, or every button is a tab stop.

### Sortable table columns

A scenario names a table column by the text of its header cell and asserts
`the "<name>" column is sorted ascending`, `... is sorted descending` or
`... is not sorted`, and the order of its body cells with
`the cells of the "<name>" column read "<texts>"`, the texts joined with a comma and a space. That step fails on a table with a
cell that spans columns or rows.
An `@invariant` scenario can require `at most one column of each table is
sorted` and `every column header's sort state is ascending, descending or
none`. A sort button is pressed with `I press the "<name>" button`, and the
walk presses every button inside a header cell of a table head. The
[harness README](../../packages/behaviour-harness/README.md#sortable-table-columns)
gives when each passes. The self-test in
[`browser/sortable-table.spec.mjs`](../../packages/behaviour-harness/browser/sortable-table.spec.mjs)
shows that the steps pass on a working table and fail when the behaviour they
check is broken.

### Live regions

A scenario can assert what a named live region holds, as DOM state rather than
what a screen reader announces:
`the "<name>" live region says "<text>"`,
`the "<name>" live region is empty` and
`the "<name>" live region is polite` (or `assertive` or `off`). The
name is the region's accessible name, and a live region is an element with the
role `status`, `alert`, `log`, `marquee` or `timer`, explicit or implicit. The
steps look only among regions not hidden from the accessibility tree: by the
`hidden` attribute, `aria-hidden="true"` on it or an ancestor, `display: none`
or `visibility: hidden`. When only a hidden region has the name, they fail as
hidden. The
[harness README](../../packages/behaviour-harness/README.md#live-regions)
gives its politeness and when the steps fail. The self-test in
[`browser/live-region.spec.mjs`](../../packages/behaviour-harness/browser/live-region.spec.mjs)
shows that the steps pass on working live regions and fail when the behaviour
they check is broken.

`the "<name>" live region comes to say "<text>"` waits up to 2 seconds for the
region to say the text, for a component that updates it after a pause. A change
made by CSS alone, with no DOM change, is looked for only every 50 ms, so one
that lasts less than that can be missed. The same self-test covers the step.

### Text fields

A scenario can type into and clear a field, named by its accessible name, with
`I type "<text>" into the "<name>" field` and `I clear the "<name>" field`, and
assert its state with `the "<name>" field has the value "<text>"`,
`... is masked` or `... is not masked`, `... is invalid` or
`... is not invalid`, and `the "<name>" button controls the "<name>" field`. An
`@invariant` scenario can require
`the "<name>" field is masked exactly when the "<name>" button is not pressed`.
The walk neither types nor clears. A field
is not hidden from the accessibility tree as a role query decides it:
`display: none`, `visibility: hidden` or `collapse`, `aria-hidden="true"` on it
or an ancestor, a closed `details` around it and `display: contents` with
nothing shown hide it, and a `hidden` attribute that CSS overrides does not. The
[harness README](../../packages/behaviour-harness/README.md#text-fields) defines
a field and each step. The self-test in
[`browser/fields.spec.mjs`](../../packages/behaviour-harness/browser/fields.spec.mjs)
shows that the steps pass on working fields and fail when the behaviour they
check is broken.

### Focus, visible text and lists

`focus is on the "<name>" link` (or `field` or `heading`) asserts where focus
is, `the text "<text>" is visible` that one shown, not visually hidden element
has the text, and `the items of the "<name>" list read "<texts>"` what a named
list holds. The
[harness README](../../packages/behaviour-harness/README.md#focus-on-a-link-field-or-heading)
gives when each passes. Their self-test is
[`browser/fields.spec.mjs`](../../packages/behaviour-harness/browser/fields.spec.mjs).

### File inputs

A scenario can choose files with `I choose the file "<name>" in the "<name>"
field` and assert `the "<name>" field holds the file "<name>"` or
`... holds no files`. The walk chooses no files. The scenario runner and the
walk handle the file chooser that Enter or Space opens on a file input, and
choose nothing, which keeps the browser from showing it. This is a precaution: a
run in headless Chromium does not hang without the handler. The
[harness README](../../packages/behaviour-harness/README.md#file-inputs) gives
the details. The self-test in
[`browser/file-input.spec.mjs`](../../packages/behaviour-harness/browser/file-input.spec.mjs)
shows that the steps work and fail when the behaviour they check is broken, and
checks that every page a run drives has the handler.

### Popups and portals

A scenario can assert how a popup relates to the control that owns it and
whether it is open, wherever it is rendered, including the top layer and a
portal appended to `document.body`. The popup is a `dialog`, `listbox`, `menu`
or `tooltip`, and the owner a `button` or `combobox`:
`the "<name>" button controls the "<name>" menu`,
`the "<name>" button is described by the "<name>" tooltip`,
`the "<name>" dialog is open`, `the "<name>" dialog is closed` and
`the "<name>" dialog is in the top layer`. All find elements by role and
accessible name. The
[harness README](../../packages/behaviour-harness/README.md#popups-and-portals)
gives when each passes. The self-test in
[`browser/popup.spec.mjs`](../../packages/behaviour-harness/browser/popup.spec.mjs)
shows that the steps pass on working popups and fail when the behaviour they
check is broken.

### Links, the fragment and scrolling

A scenario can press a key on a named link, field or heading
(`I press Enter on the "<name>" link`), follow a link
(`I follow the "<name>" link`), scroll to a heading
(`I scroll to the "<name>" heading`) and assert
`the "<name>" link is current` or `... is not current` and
`the page's fragment is "<text>"`. An `@invariant` scenario can require
`at most one link in the "<name>" navigation is current` and
`every link in the "<name>" navigation points to an element on the page`. The
walk neither follows links nor scrolls. The
[harness README](../../packages/behaviour-harness/README.md#links-the-fragment-and-scrolling)
gives when each passes. The self-test is
[`browser/navigation.spec.mjs`](../../packages/behaviour-harness/browser/navigation.spec.mjs).

### Hover, pressing outside, dialogs and one panel

A scenario can use `I hover over the "<name>" button` (or `link` or `tooltip`),
`I move the pointer away` and `I press outside the "<name>" panel` (or
`dialog`), and assert `the page outside the "<name>" dialog is inert`. An
`@invariant` scenario can require
`while the "<name>" dialog is open, focus is inside it`,
`the "<name>" panel is visible exactly when its button is expanded` and
`the "<name>" panel has hidden exactly when its button is collapsed`. The
[harness README](../../packages/behaviour-harness/README.md#hover-pressing-outside-dialogs-and-one-panel)
gives when each passes. The self-test is
[`browser/pointer.spec.mjs`](../../packages/behaviour-harness/browser/pointer.spec.mjs).

### Comboboxes and listboxes

A scenario can assert `the "<name>" combobox is expanded` or `... is collapsed`,
`the active option of the "<name>" combobox is "<option>"`,
`the "<name>" combobox has no active option` and
`the options of the "<name>" listbox read "<texts>"`, and press an option with
`I press the "<name>" option`. An `@invariant` scenario can require
`the "<name>" combobox is expanded exactly when the "<name>" listbox is open`
and `only the active option of the "<name>" combobox is selected`. The
[harness README](../../packages/behaviour-harness/README.md#comboboxes-and-listboxes)
gives when each passes. The self-test is
[`browser/combobox.spec.mjs`](../../packages/behaviour-harness/browser/combobox.spec.mjs).

### Grid cells, current and disabled buttons

A scenario can assert `the cell of the "<name>" button is selected` or
`... is not selected`, `the "<name>" button is current` or `... is not current`
and `the "<name>" button is disabled` or `... is not disabled`. An `@invariant`
scenario can require `every grid has at most one selected cell` and
`every grid has one tab stop`. The
[harness README](../../packages/behaviour-harness/README.md#grid-cells-current-and-disabled-buttons)
gives when each passes. The self-test, which also covers the Page keys, is
[`browser/grid-cells.spec.mjs`](../../packages/behaviour-harness/browser/grid-cells.spec.mjs).

### What a feature adds to its walks

A walk presses dialog openers. A feature whose scenarios press Escape also
walks Escape; one that hovers over a button or a link also walks hovering over
each tooltip's owner and moving the pointer away; and each example it names at a
narrow viewport is also walked there. A feature whose walks need other keys,
such as the arrow keys of a listbox, declares them in one feature-level tag,
`@walk-keys:<key>,<key>`, and the walk presses them after the default keys and
Escape. The keys of several such tags are joined, and a repeated key, or an
Escape the walk already presses, is pressed once. The check fails a key the
registry does not accept and one of the four default keys. The
[harness README](../../packages/behaviour-harness/README.md#running-a-feature)
gives the rules. The self-test is
[`browser/walk-changes.spec.mjs`](../../packages/behaviour-harness/browser/walk-changes.spec.mjs).

### Narrow viewports

A scenario can render an example at a narrow width with
`Given the "<name>" example at a narrow viewport`: 320 CSS pixels wide by 720
high. `Given the "<name>" example` renders at the default, 1280 by 720. Each
sets the viewport before the example renders. The scenario then asserts what
differs as DOM or ARIA state, such as `the "<name>" panel is collapsed`. An
`@invariant` scenario may not use the narrow step; its invariants also run in
the narrow walk of an example a scenario names at a narrow viewport. The
[harness README](../../packages/behaviour-harness/README.md#narrow-viewports)
gives the details. The self-test in
[`browser/viewport.spec.mjs`](../../packages/behaviour-harness/browser/viewport.spec.mjs)
shows that the steps pass on a working target and fail when the behaviour they
check is broken.

### Date targets

The target of a date component fixes today in its own example renderers, with
Playwright's `page.clock.setFixedTime` before it renders the page, so that a
specification can name dates. No step sets the clock.

## Showing that a scenario can fail

A pull request that adds or changes a behaviour rule, scenario or invariant
shows, as evidence in the pull request, that each new or changed scenario
can fail:

1. it runs red against a planted fault: a test target whose behaviour breaks
   what the scenario observes, best built from a real target with `withFault`
   in
   [`browser/plant-fault.mjs`](../../packages/behaviour-harness/browser/plant-fault.mjs);
2. then it runs green on every real target the feature names.

The pull request records both runs and the fault each one planted. The fault
target planted for this evidence is not committed, and the rule adds no
permanent suite of planted faults. The harness's own planted-fault tests,
which check the harness and the committed specifications, are separate and
stay. A new or changed scenario that no planted fault turns red observes nothing,
and is fixed before it merges. The code reviewer checks the other side: that
every branch new behaviour code adds is observed by some scenario or
invariant.

### No mutation testing against the specification

Mutation testing is not run against the browser specification, on pull
requests, on demand or on a schedule. The specification is the definition of
behaviour shared by every package and is checked as conformance; it is not
the oracle a package's mutation testing runs against. A package's mutation
testing is killed by that package's own framework tests, without a browser,
and no CI job may take hours, which rerunning the browser specification for
every mutant would. The planted-fault rule above finds specification gaps
instead. The decision is recorded in
[#1519](https://github.com/PathableAI-org/styles/issues/1519), which links the
measurements behind it.

## Who approves

A person approves every behaviour specification and every new or changed step
before it merges. The approval is recorded under the agent guardrails
([`.agents/guardrails.md`](../../.agents/guardrails.md), the oracle-label hook)
and by the `Oracle guard` check, which `CI result` requires. Code owners for
`components/pages/*.feature`,
[`registry.mjs`](../../packages/behaviour-harness/registry.mjs) and
[`definitions.mjs`](../../packages/behaviour-harness/definitions.mjs) are
listed in `.github/CODEOWNERS`, but required code-owner review is off, so
GitHub does not enforce it.

These and the rest of the behaviour oracle, listed once in
[`oracle.mjs`](../../packages/behaviour-harness/oracle.mjs), are guardrail
paths. The Oracle guard also fails a pull request that changes an oracle path
and behaviour code (the `modules` of the declared targets) together until a
person adds the `oracle-approved` label after the latest push.

## Bounds of the invariant walks

The walks have bounds on sequence length, random runs and panel count, set
with environment variables. The defaults and the cost of raising them are in
the [harness README](../../packages/behaviour-harness/README.md#bounds).

## Strict static analysis

Every source file of `@pathableai/react`, the behaviour code among them, is
held to strict, type-checked static analysis. The scope is the root files of
`packages/react/tsconfig.strict.json`: its `include` globs take in every `.ts`
and `.tsx` file under `packages/react/src`, and its `exclude` leaves out only
the `__tests__` folders. A new source file is therefore in the scope with no
configuration change. That tsconfig turns on `strict`,
`noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`, and
`eslint.config.js` reads its resolved file list and applies
`typescript-eslint`'s `strictTypeChecked` rules to the same files, beside the
React hooks recommended rules. `pnpm typecheck` runs the strict tsconfig and
`pnpm lint` runs the rules. The harness test `strict-scope.test.mjs` fails when
a source file or a declared target's module (one of its `modules`) is outside
the scope. The behaviour harness's own files are not yet in the scope
([#1467](https://github.com/PathableAI-org/styles/issues/1467)).

## Running the checks

From the repository root:

- `pnpm --filter @pathableai/behaviour-harness check` checks the step registry
  and every repository behaviour specification, found through the component
  pages' reader. Pass feature file paths after `--` to check only those.
- `pnpm --filter @pathableai/behaviour-harness test` runs the unit tests,
  which launch no browser.
- `pnpm --filter @pathableai/behaviour-harness test:browser` runs the
  `reference` Playwright project (every spec file except `react.spec.mjs`), the
  specifications on the reference target in a real browser, after
  `pnpm --filter @pathableai/styles build`.
- `pnpm --filter @pathableai/behaviour-harness test:browser:react --fully-parallel --workers=4`
  runs the `react` project (`react.spec.mjs`), every specification on each
  `@pathableai/react` target it declares, after
  `pnpm --filter @pathableai/styles build` and
  `pnpm --filter @pathable/storybook build`. Never run a build during the run:
  it would rewrite the Storybook the walks load.

The Playwright configuration's default is 1 worker, so pass both flags to the
React suite: `--workers=4` gives it one worker per vCPU of a 4 vCPU machine, as
in CI, and `--fully-parallel` lets the tests of its one spec file share them.
They change how the tests are scheduled, never which tests run or their bounds.
[`AGENTS.md`](../../AGENTS.md#before-committing) says which changes need this
suite before a commit.

To run a second component's React targets, declare them in its own file in
[`targets/`](../../packages/behaviour-harness/targets/) with `package`
`@pathableai/react` and tag its specification with `@target:<name>` for each.
`react.spec.mjs` then runs its scenarios and the exhaustive walk on each
example, and the random runs for a `configurable` target; CI adds a job for
each target name. Neither needs a change.

CI runs the reference target in the `Behaviour harness (shard <n>/<count>)`
jobs and each React target in its own `Behaviour harness (<target> target,
shard <n>/<count>)` jobs, one per shard. `CI result` requires them all.

Every conformance job has a hard 30-minute timeout. Its job summary reports
its wall-clock time against a 20-minute soft budget; going over adds a warning
annotation and does not fail the job. The timeout, the budget and the
reference target's shard count are set once, in the `Conformance plan` job of
`.github/workflows/ci-full.yml`. A React target declares its shard count as
`shards`, a positive whole number, in its own target file; it is 1 when absent.
The shards use Playwright's built-in `--shard`. Raise a target's count when its
job's wall-clock time goes over the soft budget (the warning says so). The plan
reads the React targets and their counts from the harness
([`react-target-names.mjs`](../../packages/behaviour-harness/react-target-names.mjs)).
The jobs run
on every pull request and merge-queue run whose changed paths can affect
conformance, and all targets run together because they share the
specification; any other pull request skips them and the `Conformance plan`
summary says why.
