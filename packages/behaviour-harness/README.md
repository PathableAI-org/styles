# Behaviour harness

`@pathableai/behaviour-harness` is a private workspace package. It parses,
lints and checks [behaviour specifications](../../GLOSSARY.md) (the Gherkin
`<slug>.feature` files beside interactive component pages) against the step
registry and the declared conformance targets. Its checks run no
browser; its runner and walks drive one through Playwright. Root scripts
and CI call it. The workspaces that import it are `@pathableai/harness`,
for the shared axe rules (`@pathableai/behaviour-harness/axe-rules`) and the
declared targets (`@pathableai/behaviour-harness/targets`), and the
root, for the oracle paths (`@pathableai/behaviour-harness/oracle`).

It reads feature files with `@pathableai/behaviour-specification`, which owns
the parser.

Terms: [Behaviour specification](../../GLOSSARY.md),
[Conformance target](../../GLOSSARY.md) and
[Step vocabulary](../../GLOSSARY.md).

## Feature-file rules

The lint fails a file that:

- does not hold exactly one `Feature`;
- uses a `Scenario Outline` (or `Scenario Template`) or `Examples`;
- uses a data table;
- is not valid Gherkin.

Doc strings, `Rule` and `Background` are allowed. Every step, `Background`
included, must match exactly one registry pattern; keywords are ignored. A step
that matches none is an undefined step, and one that matches several is
ambiguous. An `@invariant` scenario may use only `assertion` steps, after an
optional first `the {example} example` step: a walk runs its steps after every
action, so an action there would change the state it observes. An invariant
holds at every width its example is walked, so it may not name its example at a
narrow viewport. It may not sit under a `Background` with steps,
which a walk does not run.

## The step registry

[`registry.mjs`](registry.mjs) is the one place a step's meaning is documented:
each entry gives a Cucumber-expression pattern, its kind and its meaning, and
the parameter types the patterns use. The kind is `given` (names an example),
`action` (changes the page) or `assertion` (only observes it). [`definitions.mjs`](definitions.mjs) holds
each step's implementing definition, keyed by pattern. `pnpm check` fails when
an entry has no definition, a definition has no entry, a meaning or kind is
missing, a pattern repeats or is not a valid expression.

To add or change a step, change the entry in `registry.mjs` and its definition
in `definitions.mjs` together. A person approves every new or changed step, in
the pull request, before it merges.

### Keyboard dismissal and focus containment

The `key` parameter type accepts `Escape` besides Enter, Space, Tab and
Shift+Tab, so `I press Escape` and `I press Escape on the "<name>" button` use
the existing key steps. The assertion `focus is inside the "<name>"
{container}`, where the container is `dialog` or `navigation`, passes when the
focused element is the one element with that role and exactly that accessible
name, or is inside it. It fails when no such element or several exist, when
the body has focus, and when focus is outside it, and its message names what
has focus instead. The walk presses
Escape only for a feature whose scenarios do (see
[Running a feature](#running-a-feature)). [`browser/escape-focus.spec.mjs`](browser/escape-focus.spec.mjs) is
their self-test: it passes on a test-owned dialog and fails when the dialog
does not contain Tab or ignores Escape.

### Roving focus and arrow-key grids

The `key` parameter type also accepts `ArrowUp`, `ArrowDown`, `ArrowLeft`,
`ArrowRight`, `Home` and `End`, so the key steps move through a composite
widget, and the `container` parameter type also accepts `group` and `grid`.
Two assertions observe a roving tab stop. `the "<name>" {container} has one
tab stop` passes when exactly one element inside the container is tabbable:
rendered, not disabled and focusable with a tab index of 0 or more, as for
`focus is not lost`. The container itself does not count.
`the tab stop of the "<name>" {container} is the "<name>" button` also
requires that element to be the one button inside the container with
exactly that accessible name.
Both fail when no such container or several exist, and name the number of
containers or the tabbable elements found. The walk presses the arrow keys,
Home or End only for a feature that declares them in `@walk-keys` (see
[Running a feature](#running-a-feature)). [`browser/roving-focus.spec.mjs`](browser/roving-focus.spec.mjs)
is their self-test: it passes on a test-owned grid and fails when the grid
ignores the arrow keys, its tab stop does not follow focus, or every button
is a tab stop.

### Toggle buttons

A toggle button is a `button` with an `aria-pressed` attribute. The assertions
`the "<name>" button is pressed` and `the "<name>" button is not pressed` pass
when the button with exactly that accessible name has `aria-pressed="true"` or
`aria-pressed="false"`. The invariant step `every toggle button is pressed or
not pressed` fails on any other value and names the button and the value. The
walk presses toggle buttons (see [Running a feature](#running-a-feature)).
[`browser/toggle.spec.mjs`](browser/toggle.spec.mjs) is their self-test: it
passes on test-owned toggle buttons and fails when a toggle does not flip or
takes an invalid value.

### Sortable table columns

A column is named by its header cell: the one `th` in a table head whose text
content, with runs of whitespace collapsed to one space and trimmed, is exactly
the given text. A step that names a column fails when no such cell or more than
one is on the page. Four assertions observe it:

- `the "<name>" column is sorted ascending` passes when the header cell has
  `aria-sort="ascending"`, and `the "<name>" column is sorted descending` when
  it has `aria-sort="descending"`.
- `the "<name>" column is not sorted` passes when it has no `aria-sort` or has
  `aria-sort="none"`.
- `the cells of the "<name>" column read "<texts>"` passes when the texts of the
  cells at the header cell's position in every row of that table's bodies, top
  to bottom, each collapsed and trimmed, joined with a comma and a space, are
  exactly the given text. A row with no cell there fails the step, as does a
  table with a cell in its head or bodies whose colspan or rowspan is greater
  than 1, or whose rowspan is 0, since a cell's position then does not give its
  column.

Two invariant steps hold in every state: `at most one column of each table is
sorted` allows one header cell per table with `ascending` or `descending`, and
`every column header's sort state is ascending, descending or none` fails on any
other `aria-sort` value in a table head, and names the column and the value. A
scenario presses a sort button with `I press the "<name>" button`, and the walk
presses the buttons inside those header cells (see
[Running a feature](#running-a-feature)).
[`browser/sortable-table.spec.mjs`](browser/sortable-table.spec.mjs) is their
self-test: it passes on a test-owned sortable table and fails when the rows are
not reordered, the sort state is not set, two columns are sorted at once or a
header takes another value.

### Live regions

A live region is an element whose role, explicit (with fallback) or implicit,
is `status`, `alert`, `log`, `marquee` or `timer`; an `<output>` element is one
by its implicit role `status`. An element with `aria-live` and no such role is
not found by these steps. A region's politeness is its `aria-live` value when
it has the attribute, and otherwise `assertive` for `alert`, `polite` for
`status` and `log` and `off` for `marquee` and `timer`. The `politeness`
parameter type accepts `polite`, `assertive` and `off`.

Three assertions observe a live region as DOM state, not what a screen reader
announces:

- `the "<name>" live region says "<text>"` passes when the region's text
  content, with runs of whitespace collapsed to one space and trimmed, is
  exactly that text.
- `the "<name>" live region is empty` passes when that text is empty.
- `the "<name>" live region is {politeness}` passes when the region has that
  politeness. An `aria-live` value other than the three never does.

Each looks, among the live regions not hidden from the accessibility tree, for
the one whose accessible name is exactly the given text. They fail when none or
several have that name. A region is hidden by the `hidden` attribute,
`aria-hidden="true"` on it or an ancestor, `display: none` or
`visibility: hidden`; when only a hidden region has the name, the step fails as
hidden, and its message says that a shown region whose name matches only with
its hidden content (such as an `aria-hidden` part of its label) fails the same
way. A visually hidden, clipped region is not hidden. The walk is unchanged.
[`browser/live-region.spec.mjs`](browser/live-region.spec.mjs) is their
self-test: it passes on test-owned live regions and fails when the text is not
written or goes elsewhere, the politeness changes, the region is hidden or
duplicated, or it loses its live-region role.

`the "<name>" live region comes to say "<text>"` is the waiting form of
`says`: it passes as soon as the region says that text at any moment within 2
seconds, and fails with the region's last text when the time runs out. The
bound is part of the step's meaning, so no specification states a timing. A
change made by CSS alone, with no DOM change, is looked for only every 50 ms, so
one that lasts less than that, such as a region shown for a shorter time, can be
missed. `live-region.spec.mjs` shows that it passes on a text written late or
shown only for a moment, and on a region that CSS alone shows for a while, and
fails on a text written after the time runs out.

### Text fields

A field is the one `input` or `textarea` element whose accessible name is
exactly the given text and which is not hidden from the accessibility tree as a
role query decides it. `display: none`, `visibility: hidden` or `collapse`,
`aria-hidden="true"` on it or an ancestor, a closed `details` around it and
`display: contents` with nothing shown hide it; a `hidden` attribute that CSS
such as `display: block` overrides does not. It is not found by role, because a
password input has none. Every step that names a field fails when none or
several have the name, and says which.

- `I type "<text>" into the "<name>" field` moves focus to the field, puts the
  caret at the end of its value and types the text one key at a time, so each
  character fires `keydown`, `input` and `keyup`.
- `I clear the "<name>" field` moves focus to the field, selects its whole
  value and deletes it with the keyboard.
- `the "<name>" field has the value "<text>"` reads the `value` property.
- `the "<name>" field is masked` passes for an `input` of type `password`, and
  `... is not masked` for an `input` of any other type.
- `the "<name>" button controls the "<name>" field` passes when the button names
  exactly one id in `aria-controls`, one element has that id and it is the
  field.
- `the "<name>" field is masked exactly when the "<name>" button is not pressed`,
  for an `@invariant` scenario, fails when the mask and `aria-pressed` disagree
  or `aria-pressed` is neither `true` nor `false`.
- `the "<name>" field is invalid` passes with `aria-invalid="true"`, and
  `... is not invalid` with no `aria-invalid` or `aria-invalid="false"`.

The walk neither types nor clears, so only scenarios reach those states. Typing
and clearing act after focus has moved to the field, so `focus is not lost`
counts the field as the element that had focus.
[`browser/fields.spec.mjs`](browser/fields.spec.mjs) is their self-test, and
that of the three sections that follow: it passes on a test-owned page and
fails on each planted fault.

### Focus on a link, field or heading

`focus is on the "<name>" link` (or `field` or `heading`) passes when the
focused element is the one of that kind with that accessible name. It fails
when none or several exist, or when focus is elsewhere, naming what has it. The
`element` parameter type does not accept `button`, which has its own step. Its
self-test is [`browser/fields.spec.mjs`](browser/fields.spec.mjs).

### Visible text

`the text "<text>" is visible` passes when exactly one element that is shown
and not visually hidden has that text, with whitespace collapsed and trimmed,
and none of its element children has it. Shown means a non-empty box and not
`visibility: hidden`; visually hidden means clipped to at most 1 by 1 pixel,
as `pathable-sr-only` does. `aria-hidden` does not matter. Its self-test is
[`browser/fields.spec.mjs`](browser/fields.spec.mjs).

### Lists

`the items of the "<name>" list read "<texts>"` finds the one element with the
role `list` and that accessible name, not hidden from the accessibility tree,
and passes when the texts of its child list items, visually hidden text
included, collapsed, trimmed and joined with a comma and a space, are exactly
the given text. Its self-test is
[`browser/fields.spec.mjs`](browser/fields.spec.mjs).

### File inputs

- `I choose the file "<name>" in the "<name>" field` (or `files`, with names
  joined by a comma and a space) replaces the field's files and fires `input`
  and `change`. Each file holds a few bytes, and its type follows its extension
  (`.pdf`, `.docx`, `.jpg`, `.png` or `.txt`). Like a drop, it does not apply
  `accept`. It fails when the field is not a file input or is disabled.
- `the "<name>" field holds the file "<names>"` (or `files`) passes when the
  names of the field's files, in order, joined with a comma and a space, are
  the given text.
- `the "<name>" field holds no files` passes when the file input holds none.

The walk does not choose files. Enter or Space on a focused file input opens the
browser's file chooser, so the scenario runner and the walk handle Playwright's
`filechooser` event on every page they drive and choose nothing, which keeps the
browser from showing a chooser. This is a precaution: a run in headless Chromium
does not hang without it.
[`browser/file-input.spec.mjs`](browser/file-input.spec.mjs) is the self-test of
these steps, and checks that every page a run drives has the handler.

### Popups and portals

A popup is an element with the role `dialog`, `listbox`, `menu` or `tooltip`
(the `popup` parameter type), and its owner is a `button` or a `combobox` (the
`owner` parameter type). The steps find a popup wherever it is rendered: inside
the component, in the top layer, or in a portal appended to `document.body`.

Five assertions observe popups and their owners:

- `the "<name>" {owner} controls the "<name>" {popup}` passes when the owner
  names exactly one id in `aria-controls`, exactly one element in the document
  has that id, and that element has the popup role and accessible name. The
  popup may be hidden.
- `the "<name>" {owner} is described by the "<name>" tooltip` passes when the
  owner lists in `aria-describedby` the id of the one element with the role
  `tooltip` and that accessible name, and no other element has that id. The
  tooltip may be hidden.
- `the "<name>" {popup} is open` passes when, among popups of that role not
  hidden from the accessibility tree, exactly one has the name and it is
  visible. When only a hidden one has the name, the step fails as closed.
- `the "<name>" {popup} is closed` passes when no element with that role and
  name is visible. The popup may be absent from the page.
- `the "<name>" {popup} is in the top layer` passes when the popup, found as
  for `is open`, is a shown popover (`:popover-open`) or a dialog opened with
  `showModal` (`:modal`).

The owner must not be hidden from the accessibility tree; the step fails when
none or several have the name. An element is hidden from the accessibility tree
as for the live-region steps. The walk does not check these steps unless a
feature uses them in an `@invariant` scenario. [`browser/popup.spec.mjs`](browser/popup.spec.mjs) is
their self-test: it passes on test-owned popups and fails when an
`aria-controls` or `aria-describedby` reference is missing or wrong, an id is
duplicated, the popup has another role or name, never opens, opens outside the
top layer, opens without being visible or twice, is hidden with `aria-hidden`
or stays visible when closed, a tooltip has no id or shares its name, or the
owner is missing or duplicated.

### Narrow viewports

Two `given` steps name an example, each setting the viewport before the example
renders, so a component that reads the width as it initialises sees it:

- `the "<name>" example` renders in the default viewport, 1280 CSS pixels wide
  by 720 high.
- `the "<name>" example at a narrow viewport` renders in a narrow viewport, 320
  CSS pixels wide (the WCAG 1.4.10 reflow width) by 720 high.

What differs at the narrow width is asserted as DOM or ARIA state with the
other assertions, such as `the "<name>" panel is collapsed`. Each render sets
its own size, so a narrow scenario does not affect a later one. An example a
scenario names at a narrow viewport is also walked there (see
[Running a feature](#running-a-feature)). No step resizes a rendered page or sets another
width. [`browser/viewport.spec.mjs`](browser/viewport.spec.mjs) is the
self-test: it passes on a test-owned group of links that starts collapsed below
480 pixels, and fails when the group ignores the width or is always collapsed,
and when its links are shown while it is collapsed or hidden while it is
expanded.

### Links, the fragment and scrolling

- `I press {key} on the "<name>" {element}` moves focus to the link, field or
  heading and presses the key; it fails when the element cannot take focus.
  The element counts as the one that had focus for `focus is not lost`.
- `I follow the "<name>" link` presses the link with a pointer.
- `the "<name>" link is current` passes when the link has an `aria-current`
  value that is neither empty nor `false`, and `... is not current` otherwise.
- `the page's fragment is "<text>"` compares the URL's fragment, with its `#`,
  as the URL holds it.
- `I scroll to the "<name>" heading` scrolls the heading's top to the top of the
  viewport, keeping scroll margin and padding, and waits two animation frames.
- `at most one link in the "<name>" navigation is current` and
  `every link in the "<name>" navigation points to an element on the page` are
  invariant steps over every link of that navigation, hidden ones included.

[`browser/navigation.spec.mjs`](browser/navigation.spec.mjs) is their
self-test.

### Hover, pressing outside, dialogs and one panel

- `I hover over the "<name>" button` (or `link` or `tooltip`) moves the pointer
  to the element's centre and leaves it there. `I move the pointer away` moves
  it to (0, 0) and fails when a button, link or tooltip is there. Every render
  starts with the pointer at (0, 0).
- `I press outside the "<name>" panel` presses the point of the viewport nearest
  its top-left corner that neither the named button nor the panel it controls
  covers. `I press outside the "<name>" dialog` presses at (1, 1), which must be
  outside the visible dialog.
- `the page outside the "<name>" dialog is inert` passes for a modal dialog, or
  when every other element of the body, apart from the dialog's ancestors and
  `script`, `style`, `template` and `noscript`, is inert.
- `while the "<name>" dialog is open, focus is inside it` is an invariant step
  that holds while no such dialog is visible.
- `the "<name>" panel is visible exactly when its button is expanded` and
  `the "<name>" panel has hidden exactly when its button is collapsed` are the
  one-button forms of the `every panel ...` steps.
- The steps about one named panel (`the "<name>" panel is expanded`,
  `collapsed`, `visible` or `hidden`, the two forms above and
  `I press outside the "<name>" panel`) find the one shown button with that
  accessible name. Only when none is shown, they find the one such button hidden
  from the accessibility tree whose `aria-expanded` is `"true"`, as under an
  open drawer; a hidden collapsed button fails. Steps that press, focus or type
  on a button, or assert focus on it, need one that is not hidden.

[`browser/pointer.spec.mjs`](browser/pointer.spec.mjs) is their self-test.

### Comboboxes and listboxes

A combobox or a listbox is the one element with that role and exactly that
accessible name that is not hidden from the accessibility tree, as for the
popup steps. An option is an element with the role `option`, and it is shown
when it is visible and not hidden from the accessibility tree. A step that
names a combobox, a listbox or an option fails when none or several exist, and
its message says what it found.

- `the "<name>" combobox is expanded` passes when the combobox has
  `aria-expanded="true"`, and `the "<name>" combobox is collapsed` when it has
  `aria-expanded="false"`.
- `the active option of the "<name>" combobox is "<option>"` passes when the
  combobox's `aria-activedescendant` names exactly one id, exactly one element
  has that id, and it is a shown option with exactly that accessible name.
- `the "<name>" combobox has no active option` passes with no
  `aria-activedescendant`, or an empty one.
- `the options of the "<name>" listbox read "<texts>"` passes when the text
  contents of the listbox's options that are not hidden from the accessibility
  tree, in order, each collapsed and trimmed, joined with a comma and a space,
  are exactly the given text.
- `I press the "<name>" option` presses, with a pointer, the one shown option
  with exactly that accessible name.

Two assertions suit `@invariant` scenarios:

- `the "<name>" combobox is expanded exactly when the "<name>" listbox is open`
  passes when `aria-expanded="true"` and an open listbox go together, where
  open is as `the "<name>" listbox is open` decides. The listbox may be absent
  while the combobox is collapsed.
- `only the active option of the "<name>" combobox is selected` passes when the
  options with `aria-selected="true"`, hidden ones included, in the listbox the
  combobox names in `aria-controls` are exactly its active option, or none when
  it has none. A collapsed combobox with no active option may have no such
  listbox in the page.

[`browser/combobox.spec.mjs`](browser/combobox.spec.mjs) is their self-test: it
passes on a test-owned combobox and fails on each planted fault.

### Grid cells, current and disabled buttons

These steps find a button as the other button steps do, by its exact
accessible name.

- `the cell of the "<name>" button is selected` passes when the nearest
  `gridcell` around the button has `aria-selected="true"`, and
  `... is not selected` when it has `aria-selected="false"`. A button in no
  `gridcell` fails both.
- `the "<name>" button is current` passes when the button has an `aria-current`
  value that is neither empty nor `false`, and `... is not current` otherwise,
  as for a link.
- `the "<name>" button is disabled` passes when the button is natively disabled
  (by its `disabled` attribute or a disabled `fieldset` around it) or has
  `aria-disabled="true"`, and `... is not disabled` when neither holds.

Two invariant steps cover every grid that is not hidden from the accessibility
tree, and hold when there is none:

- `every grid has at most one selected cell` fails when a grid has two cells
  with `aria-selected="true"`.
- `every grid has one tab stop` fails unless each grid has exactly one tabbable
  element, counted as `the "<name>" grid has one tab stop` counts.

[`browser/grid-cells.spec.mjs`](browser/grid-cells.spec.mjs) is their
self-test, and that of the Page keys below: it passes on a test-owned grid and
fails on each planted fault.

### Page keys

The `key` parameter type also accepts `PageUp`, `PageDown`, `Shift+PageUp` and
`Shift+PageDown`, so the existing key steps press them, as a calendar grid
needs to move by month or year. The walk presses them only for a feature that
declares them in `@walk-keys`.

## Targets

A conformance target is
`{ name, package, examples, maxOpen?, configurable?, modules, shards? }`
(see [Packages and conformance coverage](#packages-and-conformance-coverage)
for `package`), where
`examples` maps an example name to a function that renders it in a page and
`modules` lists the repository-relative POSIX paths of the behaviour modules
the target implements (see [The oracle and its guard](#the-oracle-and-its-guard)). `strict-scope.mjs`
returns the modules outside the strict scope, and `strict-scope.test.mjs`
keeps every declared target's modules, and every source file of
`@pathableai/react` outside `__tests__`, inside it.
`defineTarget` requires a non-empty list of distinct relative paths without
`..` for every target but `reference`, which must name none because its script
is a harness self-test. With no options a
renderer draws its default configuration. A target with `configurable: true`
has examples that also take a walk configuration, `{ panels, open }`; without
it, as by default, its examples take no options and the walk draws no random
configuration. `defineTarget` throws when `configurable` is not a boolean.
`maxOpen` names the examples that start with at most that many panels open,
such as a single-open accordion; only a configurable target may name any.
`shards` is the number of CI jobs a target's tests are split between: a
positive whole number, 1 when absent. `defineTarget` throws for any other value,
and for `shards` on `reference`, whose count the CI workflow sets (see
[Commands](#commands)).

A date component's target fixes today in its own example renderers, with
Playwright's `page.clock.setFixedTime` before it renders the page, so that the
dates a scenario names do not change with the day it runs. No step or harness
code sets the clock.

The reference target
([`reference/accordion.mjs`](reference/accordion.mjs)) is a reference toggle
script with the built accordion CSS; it ships in no package. Its examples are
named after the canonical accordion fixtures (`default`, `all-collapsed`,
`multiple-open` and `bordered`), read through `@pathableai/fixtures`, and each
renders its fixture by default. The harness's generated accordion markup has
two uses only: the seeded random walk configurations, whose panel counts no
fixture supplies, and the harness's own browser self-tests
([`browser/self-test-target.mjs`](browser/self-test-target.mjs)). It has the
same structure, classes and attributes as the fixtures, and
[`reference.test.mjs`](reference.test.mjs) compares it with each fixture for
that fixture's configuration. `defineTarget` in
[`target.mjs`](target.mjs) validates the shape.

Each component declares its targets in its own file in [`targets/`](targets/),
such as `targets/accordion.mjs`; the reference target's file is
`targets/reference.mjs`. Every `*.mjs` file directly in that folder exports a
non-empty `targets` array of `defineTarget` results.
[`targets.mjs`](targets.mjs) finds the files by itself and exports all their
targets together. Importing it throws when a file has no targets, an entry is
not a target or a name is declared twice.

A target may also declare `clientModules`: those of its `modules` that hold
client code (`'use client'`), each named once. The harness computes the
modules the server-safe and packed-guidance checks allow from those of the
`@pathableai/react` targets (`harness/client-modules.mjs`).

The `react` and `react-controlled` targets run the same four examples against
`@pathableai/react`'s `Accordion` in the built Storybook
(`pnpm --filter @pathable/storybook build`), which the harness serves over
HTTP from `apps/storybook/storybook-static` and loads in the page
([`browser/storybook-server.mjs`](browser/storybook-server.mjs)). The build
must exist, or the first render fails and names the build command; `pnpm test`
and `pnpm check` need no build. `react` holds the state in the accordion
(`defaultExpanded`); `react-controlled` holds it in a parent
(`expanded` and `onExpandedChange`). The planted fault checks the variant where the DOM does not follow a changed
`expanded`. The variant that falls back to the accordion's own state renders
the same DOM as a working accordion under any parent that stores what the
accordion reports, so no behaviour step can see it;
`packages/react/src/components/Accordion/__tests__/Accordion.test.tsx`
('follows expanded and does not change by itself') covers it.

With no options, an example loads the story of its canonical fixture: the
generated story `component-examples-accordion--<state>` for `react`, and
`conformance-accordion--controlled-<state>` for `react-controlled`, which wraps
the same fixture element. Given a walk configuration, it loads a conformance
story of the same example that takes `panels` and `open` as Storybook args in
the story URL (`iframe.html?id=...&args=panels:3;open[0]:1`) and renders a real
`Accordion` in the example's mode and border, with sections "Section 1" to
"Section N". The stories are
[`apps/storybook/conformance/accordion.stories.tsx`](../../apps/storybook/conformance/accordion.stories.tsx);
the fixture elements come from the generated stories file, which exports
them. The stories are hidden from the docs, and `packages/react/src` has no
branch for tests.

The `react-button` and `react-button-controlled` targets run the Button
specification against `@pathableai/react`'s toggle `Button` in the same built
Storybook. Their examples, `toggle` and `toggle-pressed`, are named after the
canonical toggle fixtures, and neither target is configurable. `react-button`
holds the state in the button (`defaultPressed`); `react-button-controlled`
holds it in a parent (`pressed` and `onPressedChange`). They load the stories
`conformance-button--<state>` and `conformance-button--controlled-<state>` of
[`apps/storybook/conformance/button.stories.tsx`](../../apps/storybook/conformance/button.stories.tsx),
which repeat the fixtures' JSX and are hidden from the docs. As for the
accordion, a controlled toggle that falls back to its own state looks the same
under a parent that stores what it reports;
`packages/react/src/components/Button/__tests__/Button.test.tsx` covers it.

The `react-table` and `react-table-controlled` targets run the Table
specification against `@pathableai/react`'s sortable `Table` in the same built
Storybook. Their examples, `sortable` and `sortable-sorted`, are named after
the canonical sortable fixtures, and neither target is configurable.
`react-table` holds the state in the table (`defaultSort`);
`react-table-controlled` holds it in a parent (`sort` and `onSortChange`).
They load the stories `conformance-table--<state>` and
`conformance-table--controlled-<state>` of
[`apps/storybook/conformance/table.stories.tsx`](../../apps/storybook/conformance/table.stories.tsx),
which repeat the fixtures' JSX and are hidden from the docs. As for the
accordion, a controlled table that falls back to its own state looks the same
under a parent that stores what it reports;
`packages/react/src/components/Table/__tests__/Table.test.tsx` covers it.

The `react-banner` and `react-banner-controlled` targets run the banner
specification against `@pathableai/react`'s `Banner` in the same built
Storybook. Their examples, `default` and `expanded`, are named after the
canonical banner fixtures, and neither target is configurable. `react-banner`
holds the state in the banner (`defaultExpanded`); `react-banner-controlled`
holds it in a parent (`expanded` and `onExpandedChange`). They load the stories
`conformance-banner--<state>` and `conformance-banner--controlled-<state>` of
[`apps/storybook/conformance/banner.stories.tsx`](../../apps/storybook/conformance/banner.stories.tsx),
which take the fixtures' elements from the generated stories and are hidden
from the docs.
`packages/react/src/components/Banner/__tests__/Banner.test.tsx` covers a
controlled banner that falls back to its own state.

The `react-in-page-navigation` and `react-in-page-navigation-controlled`
targets run the in-page navigation specification against `@pathableai/react`'s
`InPageNavigation` in the same built Storybook. Their examples, `default` and
`nested`, are named after the canonical in-page navigation fixtures, and neither
target is configurable. `react-in-page-navigation` holds the state in the
component; `react-in-page-navigation-controlled` holds it in a parent (`current`
and `onCurrentChange`). They load the stories
`conformance-in-page-navigation--<state>` and
`conformance-in-page-navigation--controlled-<state>` of
[`apps/storybook/conformance/in-page-navigation.stories.tsx`](../../apps/storybook/conformance/in-page-navigation.stories.tsx),
which take the fixtures' elements from the generated stories and are hidden
from the docs.
`packages/react/src/components/InPageNavigation/__tests__/InPageNavigation.test.tsx`
covers a controlled navigation that falls back to its own state.

The `react-language-selector` and `react-language-selector-controlled` targets
run the language selector specification against `@pathableai/react`'s
`LanguageSelector` in the same built Storybook. Their examples, `default` and
`open`, are named after the canonical language selector fixtures, and neither
target is configurable; the `two-languages` fixture is a single link with no
behaviour, so no target loads it. `react-language-selector` holds the state in
the selector (`defaultExpanded`); `react-language-selector-controlled` holds it
in a parent (`expanded` and `onExpandedChange`). They load the stories
`conformance-language-selector--<state>` and
`conformance-language-selector--controlled-<state>` of
[`apps/storybook/conformance/language-selector.stories.tsx`](../../apps/storybook/conformance/language-selector.stories.tsx),
which take the fixtures' elements from the generated stories and are hidden
from the docs.
`packages/react/src/components/LanguageSelector/__tests__/LanguageSelector.test.tsx`
covers a controlled selector that keeps the state its parent gives it.

The `react-text-input` and `react-text-input-controlled` targets run the Text
input specification against the password toggle of `@pathableai/react`'s
`TextInput` in the same built Storybook. Their one example, `password`, is named
after the canonical fixture of the server render, and neither target is
configurable. `react-text-input` holds the shown state in the field;
`react-text-input-controlled` holds it in a parent (`passwordShown` and
`onPasswordShownChange`). Each waits for the toggle before it returns, because
only the client part renders it. They load the stories
`conformance-text-input--password` and
`conformance-text-input--controlled-password` of
[`apps/storybook/conformance/text-input.stories.tsx`](../../apps/storybook/conformance/text-input.stories.tsx),
which repeat the fixture's JSX and are hidden from the docs. A controlled toggle
that falls back to its own state looks the same under a parent that stores what
it reports;
`packages/react/src/components/TextInput/__tests__/TextInputPasswordToggle.test.tsx`
covers it.

The `react-character-count` and `react-character-count-controlled` targets run
the Character count specification against `@pathableai/react`'s
`CharacterCount`, which holds its own value in the first and takes `value` and
`onValueChange` from a parent in the second. Their one example, `default`, is
the story `conformance-character-count--default` or
`conformance-character-count--controlled-default` of
[`apps/storybook/conformance/character-count.stories.tsx`](../../apps/storybook/conformance/character-count.stories.tsx),
and neither target is configurable.

The `react-file-input` target runs the File input specification against
`@pathableai/react`'s `FileInput`. No prop holds a reader's files, so it has no
controlled target. Its examples, `default`, `multiple` and `accepted-types`, are
the stories `conformance-file-input--default`, `--multiple` and
`--accepted-types` of
[`apps/storybook/conformance/file-input.stories.tsx`](../../apps/storybook/conformance/file-input.stories.tsx),
and it is not configurable.

The `react-input-mask` and `react-input-mask-controlled` targets run the Input
mask specification against `@pathableai/react`'s `InputMask`, which holds its
own value in the first and takes `value` and `onValueChange` from a parent in
the second. Their examples, `default` and `alphanumeric`, are the stories
`conformance-input-mask--<example>` or
`conformance-input-mask--controlled-<example>` of
[`apps/storybook/conformance/input-mask.stories.tsx`](../../apps/storybook/conformance/input-mask.stories.tsx),
and neither target is configurable.

The `react-tooltip` target runs the Tooltip specification against
`@pathableai/react`'s `Tooltip`. Its one example, `default`, is the story
`conformance-tooltip--default` of
[`apps/storybook/conformance/tooltip.stories.tsx`](../../apps/storybook/conformance/tooltip.stories.tsx).
It is not configurable, and it has no `-controlled` target, because no prop
holds the open state.

The `react-combo-box` and `react-combo-box-controlled` targets run the Combo
box specification against `@pathableai/react`'s `ComboBox`, which holds its
chosen option in the first and takes `value` and `onValueChange` from a parent
in the second. Their examples, `default` and `selected`, are the stories
`conformance-combo-box--<example>` or
`conformance-combo-box--controlled-<example>` of
[`apps/storybook/conformance/combo-box.stories.tsx`](../../apps/storybook/conformance/combo-box.stories.tsx),
and neither target is configurable. A controlled field that falls back to its
own state looks the same under a parent that stores what it reports;
`packages/react/src/components/ComboBox/__tests__/ComboBox.test.tsx` covers it.

The `react-date-picker` and `react-date-picker-controlled` targets run the Date
picker specification against `@pathableai/react`'s `DatePicker`, which holds
its field's text in the first and takes `value` and `onValueChange` from a
parent in the second. Their examples, `default`, `default-date` and
`restricted-range`, are the stories `conformance-date-picker--<example>` or
`conformance-date-picker--controlled-<example>` of
[`apps/storybook/conformance/date-picker.stories.tsx`](../../apps/storybook/conformance/date-picker.stories.tsx),
and neither target is configurable. Each fixes today to 22 June 2026. A
controlled field that falls back to its own state looks the same under a parent
that stores what it reports;
`packages/react/src/components/DatePicker/__tests__/DatePicker.test.tsx` covers
it.

The `react-date-range-picker` and `react-date-range-picker-controlled` targets
run the Date range picker specification against `@pathableai/react`'s
`DateRangePicker`, whose fields hold their own text in the first and take their
values and callbacks from a parent in the second. Their examples, `default` and
`both-dates`, are the stories `conformance-date-range-picker--<example>` or
`conformance-date-range-picker--controlled-<example>` of
[`apps/storybook/conformance/date-range-picker.stories.tsx`](../../apps/storybook/conformance/date-range-picker.stories.tsx),
and neither target is configurable. Each fixes today to 22 June 2026. A
controlled field that falls back to its own state looks the same under a parent
that stores what it reports;
`packages/react/src/components/DateRangePicker/__tests__/DateRangePicker.test.tsx`
covers it.

The `react-time-picker` and `react-time-picker-controlled` targets run the Time
picker specification against `@pathableai/react`'s `TimePicker`, which holds its
chosen time in the first and takes `value` and `onValueChange` from a parent in
the second. Their examples, `default` and `selected`, are the stories
`conformance-time-picker--<example>` or
`conformance-time-picker--controlled-<example>` of
[`apps/storybook/conformance/time-picker.stories.tsx`](../../apps/storybook/conformance/time-picker.stories.tsx),
and neither target is configurable.

The `react-modal` and `react-modal-controlled` targets run the Modal
specification against `@pathableai/react`'s `Modal`, which holds its own state
in the first and takes `open` and `onOpenChange` from a parent in the second.
Their examples, `closed` and `forced-action-closed`, are named after the
canonical closed fixtures, and neither target is configurable. `react-modal`
loads `conformance-modal--<state>` and `react-modal-controlled` loads
`conformance-modal--controlled-<state>`, both of
[`apps/storybook/conformance/modal.stories.tsx`](../../apps/storybook/conformance/modal.stories.tsx),
whose `<main>` gives the walks' axe `bypass` rule a landmark.

The `react-header` and `react-header-controlled` targets run the Header
specification against `@pathableai/react`'s `Header`, which holds its open
submenu and menu in the first and takes `openSubmenu` and `menuOpen` from a
parent in the second. Their examples, `basic`, `extended`, `megamenu` and
`two-submenus`, are the stories `conformance-header--<example>` or
`conformance-header--controlled-<example>` of
[`apps/storybook/conformance/header.stories.tsx`](../../apps/storybook/conformance/header.stories.tsx),
and neither target is configurable.

A feature declares the targets it governs with feature-level
`@target:<name>` tags. The contract check fails when a tag names an undeclared
target, when a feature declares no target, or when a step names an example
(`the "Name" example`) that a declared target does not provide.

### Packages and conformance coverage

Every target but `reference` declares the `package` it belongs to, such as
`@pathableai/react`; `reference` ships in no package and declares none.
`defineTarget` throws for a missing or empty package, and `pnpm check` fails a
target whose `modules` are owned by another package (the nearest
`package.json` above each module names its owner).

`pnpm check` also reads each component page's implementations through the
component pages reader and fails a page whose interactive implementation, in a
package that ships behaviour code, has no declared target of that package among
the targets its behaviour specification tags. The packages that ship no
behaviour code are the constant `PACKAGES_WITHOUT_BEHAVIOUR_CODE` in
[`target.mjs`](target.mjs), today only `@pathableai/styles`, which ships no
JavaScript. Removing an entry is the deliberate step when that package gains
JavaScript; target.mjs is an oracle path, so a person approves it.

`pnpm check` also fails a declared target, an entry of `targets` in
[`targets.mjs`](targets.mjs), that no behaviour specification tags, because it
would never be run.

A package joins by declaring targets through `defineTarget` in a file in
[`targets/`](targets/), with its `package`, and tagging the
specification with `@target:<name>` for each.

## The oracle and its guard

The behaviour oracle is what every interactive implementation is judged
against. [`oracle.mjs`](oracle.mjs), exported as
`@pathableai/behaviour-harness/oracle`, lists its paths once, each with what it
is: the behaviour specifications, the step registry and definitions,
`walk-config.mjs`, the target finder (`targets.mjs`), the target declarations
(`targets/`), `target.mjs`, the React target listing
(`react-target-names.mjs`), `axe-rules.mjs`, the
mutation-testing configuration and the contract-check rules. The root's
`guardrailPaths` spreads the list, so a person reviews every change to it.

The behaviour code is the sorted union of the `modules` the declared targets
name (`behaviourCode` in [`target.mjs`](target.mjs)). Each component's file in
[`targets/`](targets/) says which modules its targets name.

[`oracle-guard.mjs`](oracle-guard.mjs) decides the `Oracle guard` check: a pull
request that changes an oracle path and behaviour code together is flagged and
passes only when a person added `oracle-approved` after the latest push and it
is still present. A new push removes the label, and a merge group passes. The
`Oracle guard` job of `.github/workflows/ci-full.yml` feeds the script and
applies its result; `CI result` requires that job. The `oracle-guard.yml`
workflow ("Oracle guard label") re-runs the job when `oracle-approved` changes.
When a flagged pull request stops being flagged, the sticky comment is
updated to say so. The guard's result is observed through the `ci` evidence
channel: the `Oracle guard` job's conclusion, and its job summary,
on a pull request head SHA
([`.agents/verification-harness.md`](../../.agents/verification-harness.md)).

## Commands

From the repository root, or with `--filter @pathableai/behaviour-harness`:

- `pnpm --filter @pathableai/behaviour-harness test` runs the package's tests.
- `pnpm --filter @pathableai/behaviour-harness test:browser` runs the browser
  tests of the `reference` Playwright project: every spec file except
  `react.spec.mjs`, so a new spec file lands there by default (the styles build
  must exist). `pnpm test` launches no browser.
- `pnpm --filter @pathableai/behaviour-harness test:browser:react --fully-parallel --workers=4`
  runs every repository behaviour specification on each `@pathableai/react`
  target it declares (scenarios, exhaustive walks and, for a configurable
  target, random runs), and the accordion's planted faults (the styles build
  and the Storybook build must exist, and nothing may rebuild them during the
  run). Without the two flags it runs the same tests on 1 worker, which takes
  about four times as long on 4 vCPUs.
- `node packages/behaviour-harness/react-target-names.mjs` prints the declared
  React targets as a JSON array of `{ "name", "shards" }`.
- `pnpm --filter @pathableai/behaviour-harness check` checks the registry
  against its definitions and every repository behaviour specification: the
  `<slug>.feature` of each page interactive in any package, found through
  `@pathableai/component-pages`. Pass feature file paths after `--` (or run
  `node check.mjs <file>...` here) to check only those, plus the registry. It
  lints each file, checks its steps and runs the contract check. It exits 1 and
  prints `file:line: message` for each problem.

`test` and `check` run in `pnpm test:tooling`; `test:browser` runs in CI in
the `Behaviour harness (shard <n>/<count>)` jobs and `test:browser:react` in
the `Behaviour harness (<target> target, shard <n>/<count>)` jobs of the React
targets, one per target and shard, which build the styles
and Storybook first and select the target's tests with
`--grep "the <target> target"` (every title in `react.spec.mjs` names one
target). `CI result` requires them all. Each job has a hard 30-minute timeout
and a summary of its wall-clock time against a 20-minute soft budget (over it
warns and does not fail). Each React target declares its shard count as
`shards` in its own file in [`targets/`](targets/) (1 when absent), and the
workflow's `Conformance plan` job sets the reference target's. The counts are
passed to Playwright's
`--shard` with `--fully-parallel`. The React target jobs also pass
`--workers=4`, one worker per vCPU of the runner, so their tests run side by
side, as the local command above does; the config's default, and the reference
jobs', is 1 worker. Raise a
target's shard count when its job goes over the soft budget (a React target's
`shards`, in its target file). The plan
builds the React jobs from the declared React targets, so a new target needs no
workflow change. Contributor guide:
[Behaviour specifications](../../docs/testing/behaviour-specifications.md).

## Running a feature

`loadFeature` ([`feature.mjs`](feature.mjs)) checks a feature as `check`
does and loads it. `runFeature` ([`run.mjs`](run.mjs)) takes a Playwright page
and the loaded feature and returns the failures; an empty list is a pass.
Steps run through the registry's definitions, with the world
`{ page, target, example }`.

- **Scenarios.** Each non-`@invariant` scenario runs against each `@target:`
  target: the Background steps, then its own. A failing step fails the
  scenario and names `file:line`, the step and the target.
- **Invariants.** An `@invariant` scenario's steps (after an optional
  `Given the "X" example`, which limits it to that example) are assertions
  that must hold in every state a walk reaches. A walk renders the example,
  then checks every applicable invariant, the markup contract and axe, in the
  initial state and after every step of every sequence.
- **Action alphabet.** From the rendered page: `I press the "<name>" button`
  for each button with `aria-expanded` or `aria-pressed` and each button inside
  a header cell (`th`) of a table head (`thead`) and each button whose
  `aria-controls` names an element with the role `dialog`, plus `I press Enter`,
  `I press Space`, `I press Tab` and `I press Shift+Tab`. The walk reads each
  `<name>` with CSS `text-transform` turned off, because Chromium applies it to
  the names in its accessibility tree and the step's lookup does not. A feature
  adds more only when its scenarios, Background included, need them:
  - `I press Escape`, when a step presses Escape;
  - when a step hovers over a button or a link: `I hover over the "<name>"
button` (or `link`) for each button or link whose `aria-describedby` names a
    tooltip, and `I move the pointer away`.

  A feature may also add keys with one feature-level `@walk-keys:<key>,<key>`
  tag, such as `@walk-keys:ArrowDown,ArrowUp`, with no spaces. The walk adds
  `I press <key>` for each, in the order written, after the four default keys
  and Escape. The keys of several such tags are joined in the order written; a
  repeated key, or an Escape that a scenario already adds, is pressed once.
  `check` fails a key that the `key` parameter type does not accept, or that is
  Enter, Space, Tab or Shift+Tab. A feature without the tag keeps its
  alphabet.

- **Unreachable presses.** On a page with a dialog opener, a walk does not try
  a sequence past a press of a button that no user can make: a visible element
  with the role `dialog` is open that does not contain the button, and the
  button is then inert (itself or an ancestor) or behind an open modal dialog.
  With no visible dialog open, the press runs as any press does, and fails if
  it cannot be made: on such a page, a shown button that cannot be clicked
  within 5 seconds fails the walk.
- **Exhaustive walk.** Every sequence up to the length bound on each example's
  default rendering, shortest first, each from a fresh render. It stops at the
  first failure, so the sequence reported is the shortest.
- **Narrow walk.** An example a scenario names `at a narrow viewport` is also
  walked at 320 pixels, up to the same length, with every applicable invariant.
  Each next action comes from the alphabet of the page the sequence reached, so
  a button that was hidden at first joins once shown, when the alphabet's rules
  take it. In `react.spec.mjs` each narrow walk is its own test, so `--shard`
  can split a target. [`browser/walk-changes.spec.mjs`](browser/walk-changes.spec.mjs)
  is the self-test of what a feature adds to its walks, `@walk-keys` included.
- **Random runs.** Only a configurable target gets them. A seeded generator
  (mulberry32) draws only the configuration (example, panel count, initially
  open panels) and each run walks that configuration up to the run length. A
  failure prints the seed, the configuration and the shortest failing
  sequence.
- **Axe.** `@axe-core/playwright` with its default rules less the page-level
  rules in [`axe-rules.mjs`](axe-rules.mjs), the set the fixture check uses.
  Any violation or incomplete result fails. It runs once per distinct DOM
  state (the serialized document and the focused element) across the whole
  run.

- **Markup contract.** [`markup-contract.mjs`](markup-contract.mjs) fails an
  implementation that reaches a DOM state whose markup the component's
  canonical fixtures do not contain. It checks every state the scenarios
  (after every step, Background included) and the walks (initial and after
  every step) reach, on every target, the reference included. A class token
  must be in the component's fixtures and in the styles class list: the
  compiled manifest's module classes, the `pathable-` classes of the
  component's internal stylesheet, and every class of the public utilities
  output, `@pathableai/styles/css/utilities.css` (the USWDS utilities and the
  layout grid, such as `grid-row` and `mobile-lg:grid-col-6`). A utility class
  the component's fixtures do not use fails. A `role`, `hidden`, `aria-*` or
  `data-*` attribute name must be in the fixtures (names, never values). Any
  `style` attribute fails. Only the component's own elements are checked:
  each element with the component's root class `pathable-<slug>`
  (`pathable-accordion`), and its
  descendants; a state with none fails, and a component with no fixture whose
  top-level element has that class is an error.
  The failure names the target, the example and the step or sequence, and each
  offending token or attribute with its element. The contract is built from
  the feature's file name (`accordion.feature` reads `fixtures/accordion/`; a
  slug with no fixtures is an error) and nothing turns it off. A test whose
  planted markup is not a canonical page passes its own contract
  (`createMarkupContract(slug)`) to `runFeature`, `runScenarios` or
  `walkFeature`. A person approves a change to the rules.

### Bounds

[`walk-config.mjs`](walk-config.mjs) holds every bound, with environment
overrides. The defaults are provisional until real targets are timed.

| Variable                    | Default | Bound                                    |
| --------------------------- | ------- | ---------------------------------------- |
| `BEHAVIOUR_WALK_LENGTH`     | 3       | Longest sequence of the exhaustive walk  |
| `BEHAVIOUR_WALK_SEED`       | 1       | Seed of the random runs                  |
| `BEHAVIOUR_WALK_RUNS`       | 5       | Random configurations per target         |
| `BEHAVIOUR_WALK_RUN_LENGTH` | 2       | Longest sequence in each random run      |
| `BEHAVIOUR_WALK_MAX_PANELS` | 5       | Most panels a random configuration draws |

A value that is not a whole number in range is an error. Cost grows with the
alphabet to the power of the length: on the reference accordion (seven
actions) length 3 takes about 36 seconds and length 4 more than 5 minutes.
A random run draws up to five panels, so its alphabet holds up to nine
actions: at run length 3 one such run took more than 8 minutes, so the run
length defaults to 2. With these defaults the accordion specification
(`components/pages/accordion.feature`), with its four examples, runs in
about 9 minutes outside the test runner. Under the Playwright test runner
each page call costs a little more than the one before it in the same test,
so the browser tests run it as one test per part: the scenarios, each
example's exhaustive walk (about 4 minutes each) and the random runs.
Each React target takes about 18 minutes in the same split (an exhaustive walk
takes 4 to 6 minutes per example, since each walk step loads a story), 36
minutes for both, measured at the default bounds; CI runs the two targets in
separate jobs, so a run takes about 18 minutes; at length 1 with one random
run of length 1, both targets with all planted faults take about 1.4 minutes.
