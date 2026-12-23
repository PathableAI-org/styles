# Preflight gap list for #1583: the four picker components

Status: **drafts and gap list waiting for the maintainer's approval.** Nothing
here merges to `main`. The drafts (one `<slug>.feature`, drafted fixtures and
`notes.md` per component) are on the throwaway branch
[`preflight/1583-drafts`](https://github.com/PathableAI-org/styles/tree/preflight/1583-drafts/preflight-drafts),
under `preflight-drafts/<slug>/`. Each `notes.md` holds that component's
fixture states, scenario-only states and raw check output; each feature's
description holds its deviations with their reasons.

- Combo box (#1195): 14 scenarios, 5 invariants, examples `default` and `selected`.
- Time picker (#1196): 10 scenarios, 4 invariants, examples `default` and `selected`. No page or fixture exists yet, so all seven fixtures are drafted.
- Date picker (#1198): 18 scenarios, 4 invariants, examples `default`, `default-date` and `restricted-range`.
- Date range picker (#1200): 7 scenarios, 5 invariants, examples `default` and `both-dates`.

## How the preflight ran

- **Steps:** `packages/behaviour-harness/check.mjs` on every draft, at
  `main` 5c4cc7f. Against today's registry it reports 63 undefined steps and
  no ambiguous step. With the steps #1590 adds (its approved wording) and the
  steps proposed below added to an in-memory copy of the registry, only the
  expected undeclared `@target:react-<slug>` errors remain: no step is
  undefined or ambiguous, no draft breaks a lint rule, and no `@invariant`
  scenario uses an action. With #1590's steps alone, 59 undefined steps
  remain, each one a step proposed below.
- **Markup contract:** its own rules (`allowedFor`, `snapshotComponent` and
  `checkMarkup` from `markup-contract.mjs`) in Chromium on every existing and
  drafted fixture state of the four components, against the built styles.
  It ran twice: once against the class list as built today, and once with
  each component's own `pathable-<slug>` classes counted as if its internal
  stylesheet existed.
- **Accessibility and markup:** `harness/axe.mjs --fixtures` on every
  existing and drafted state (26 fixtures, desktop and phone): 0 violations
  and 0 incomplete results. The fixtures workspace's checks (html-validate
  and the reader's rules) on the same folder: 0 results. Every drafted
  fixture passes Prettier.
- **Layout:** with the built internal CSS, an open start calendar sits in the
  page flow and does not cover the end date's toggle, so the walk can press
  both toggles.
- **No preflight tool is committed.**

## Markup-contract results

| Component         | Contract buildable today | Rule failures once its own CSS exists | Notes                                             |
| ----------------- | ------------------------ | ------------------------------------- | ------------------------------------------------- |
| Combo box         | Yes                      | None, existing and drafted            |                                                   |
| Time picker       | Yes, on drafts           | None                                  | Its classes wait for its internal stylesheet (C1) |
| Date picker       | Yes                      | None, existing and drafted            |                                                   |
| Date range picker | Yes                      | None, existing and drafted            |                                                   |

No state has a `style` attribute or a governed attribute that no fixture
holds. Every state the drafts reach uses only classes and attribute names in
the fixtures: the open list, the filtered list and every calendar view.

## Contract and fixture decisions (no rule change recommended)

- **C1 Time picker classes.** Recommended: the time picker has its own
  `pathable-time-picker` root and `pathable-time-picker__*` element classes,
  copied from the combo box's in its own internal stylesheet. USWDS adds
  `usa-time-picker` to a combo box element and reuses the combo box classes,
  but a class belongs to one module here, and the contract refuses a class the
  component's own stylesheet does not hold. Alternative: let the contract
  accept the combo box's classes inside a time picker, a rule change.
- **C2 Named status regions.** Recommended: each component's status region
  gets an `aria-label` ("Learning pathway results", "Appointment time
  results", "Calendar status", "Start date calendar status", "End date
  calendar status"), so the existing live-region steps find it. The drafted
  fixtures add it. Alternative: a new step that reads the status region inside
  a named component, and no fixture change.
- **C3 One tab stop in each calendar grid.** The date buttons of the
  existing fixtures all have the default tab index, so every date is a Tab
  stop. Recommended: the drafted fixtures give the focused date `tabindex="0"`
  and the others `tabindex="-1"`, as USWDS and the Authoring Practices do.
  `tabindex` is not a governed attribute, so the contract is unchanged.
- **C4 Today in the specification.** The date pickers' scenarios need a
  fixed today (22 June 2026, as the fixtures show). Recommended: each date
  target fixes the page's clock in its own example renderer
  (`page.clock.setFixedTime`, Playwright 1.66, checked here to hold across
  renders and to keep timers running), and the contributor documentation
  says so. No harness change. Alternative: a `today` option on `defineTarget`
  that the runner and the walk apply, a change to `target.mjs`.

## Steps from #1590 that these drafts use

#1590 is not merged. The drafts use three of its approved changes, so this
issue's pull request builds on it:

- S13 `I press outside the {string} {outside}` (Date picker).
- S23 `while the {string} dialog is open, focus is inside it` (Date picker,
  Date range picker).
- W1 Escape joins the alphabet of a feature whose scenarios press Escape (all
  four).

## New steps (proposed wording; each needs a person's approval)

Numbered after #1582's S1 to S24. An **option** is an element with the role
`option`; a **combobox** and a **listbox** are found by role and exact
accessible name, not hidden from the accessibility tree, as the popup steps
find them. Every step fails when no such element or several exist, and names
what it found.

| #   | Pattern                                                                       | Kind                  | Meaning                                                                                                                                                       | Used by                        |
| --- | ----------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| S25 | `the {string} combobox is expanded` / `is collapsed`                          | assertion             | The combobox has `aria-expanded="true"` / `"false"`.                                                                                                          | Combo box, Time picker         |
| S26 | `the active option of the {string} combobox is {string}`                      | assertion             | The combobox's `aria-activedescendant` names one id, one element has it, and it is a shown option with that exact name.                                       | Combo box, Time picker         |
| S27 | `the {string} combobox has no active option`                                  | assertion             | The combobox has no `aria-activedescendant`, or an empty one.                                                                                                 | Combo box, Time picker         |
| S28 | `the options of the {string} listbox read {string}`                           | assertion             | The texts of the listbox's options not hidden from the accessibility tree, collapsed, trimmed and joined with a comma and a space, are exactly the text.      | Combo box, Time picker         |
| S29 | `I press the {string} option`                                                 | action                | The user presses, by pointer, the one shown option with that exact name.                                                                                      | Combo box, Time picker         |
| S30 | `the {string} combobox is expanded exactly when the {string} listbox is open` | assertion (invariant) | `aria-expanded="true"` exactly when the listbox is open, as `the {string} {popup} is open` decides; the listbox may be absent while collapsed.                | Combo box, Time picker         |
| S31 | `only the active option of the {string} combobox is selected`                 | assertion (invariant) | The options with `aria-selected="true"` in the listbox the combobox controls are exactly its active option, or none when it has none.                         | Combo box, Time picker         |
| S32 | `the cell of the {string} button is selected` / `is not selected`             | assertion             | The nearest `gridcell` around the one button with that exact name has `aria-selected="true"` / `"false"`.                                                     | Date picker, Date range picker |
| S33 | `every grid has at most one selected cell`                                    | assertion (invariant) | No grid not hidden from the accessibility tree has two cells with `aria-selected="true"`. Holds with no grid.                                                 | Date picker, Date range picker |
| S34 | `the {string} button is current` / `is not current`                           | assertion             | The button has an `aria-current` value other than `false` / has none or `false`. The button form of #1590's S18.                                              | Date picker                    |
| S35 | `the {string} button is disabled` / `is not disabled`                         | assertion             | The button has `disabled` or `aria-disabled="true"` / has neither.                                                                                            | Date picker, Date range picker |
| S36 | `every grid has one tab stop`                                                 | assertion (invariant) | Each grid not hidden from the accessibility tree has exactly one tabbable element, as `the {string} {container} has one tab stop` counts. Holds with no grid. | Date picker, Date range picker |
| S37 | `key` accepts `PageUp`, `PageDown`, `Shift+PageUp` and `Shift+PageDown`       | parameter type        | The existing key steps press them.                                                                                                                            | Date picker, Date range picker |

Wording choices to approve:

- **S32** names the button, not the cell: a cell has no accessible name of its
  own, and the button's name ("15 June 2026 Monday") is what a user hears.
  Alternative: `the {string} date is selected`, which reads better but does
  not fit the month and year lists.
- **S34** mirrors #1590's S18 for links. The date pickers need the button
  form; a shared `{element}` form would make `button` ambiguous with the
  existing `focus is on the {string} button`.
- **S33 and S36** quantify over every grid, so an invariant holds while the
  calendar is closed and after the month changes the grid's name.
- **Not proposed:** an Alt+ArrowDown step (no draft uses it); a step for the
  date range's highlighted dates (classes only; see D-3).

## Walk changes

- **W6 Declared walk keys.** A feature-level tag `@walk-keys:<key>,<key>`
  adds those keys to that feature's walk alphabet, after the default four
  keys and W1's Escape. The lint fails a key the `key` parameter type does not
  accept, or one already in the default alphabet. Only a feature with the tag
  changes, so every merged walk keeps its alphabet and cost. Arrow keys cannot
  join automatically, as W1's Escape does: the date picker's scenarios press
  eight keys that a walk would multiply out of budget. The drafts declare
  `ArrowDown` (Combo box, Time picker), `ArrowRight,ArrowDown` (Date picker)
  and `ArrowRight` (Date range picker). Self-test: a test-owned listbox whose
  invariant breaks only after ArrowDown fails the walk with the tag and passes
  without it; the lint refuses an unknown key.
- **No narrow walk** for any of the four: nothing in them changes with the
  width.
- **Not walk actions:** typing and clearing (no text to choose), pressing an
  option or a date by pointer (the calendar is empty until it opens, and the
  alphabet is computed from the first render), Home, End, the Page keys and
  the keys left out of each tag. Those states are scenario-only.
- **Risk, no change:** a walk press on a disabled button waits for it to be
  enabled. No draft declares a disabled example, so no walk presses one.

## Per component: walk, narrow width, scenario-only states and budget

Costs are per React target job at length 3, against the 20-minute soft
budget, scaled from the accordion's React walk (399 sequences in 4 to 6
minutes per example).

| Component         | Walk actions                                                         | Narrow walk | Only scenarios cover                                                                                                                                | Estimate                                                                          |
| ----------------- | -------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Combo box         | toggle, Enter, Space, Tab, Shift+Tab, Escape (W1), ArrowDown (W6): 7 | No          | typed filtering, no results, ArrowUp, Escape after typing, a press on an option, the clear button, Tab choosing                                     | 2 examples × 399 = 798 sequences: 8–12 min + 1–2 min scenarios; 1 shard           |
| Time picker       | the same 7                                                           | No          | typed filtering and the a/p shorthand, no results, a press on a time, Escape after typing                                                           | 8–12 min + 1–2 min; 1 shard                                                       |
| Date picker       | toggle, 4 keys, Escape, ArrowRight, ArrowDown: 8                     | No          | ArrowLeft and ArrowUp, Home, End, the Page keys, month and year lists, typed and invalid dates, a press on a date, a press outside, the range clamp | 3 examples × 584 = 1,752 sequences: 18–26 min + 2 min; **2 shards**               |
| Date range picker | two toggles, 4 keys, Escape, ArrowRight: 8                           | No          | typed limits, choosing a start date by pointer, the Page-key clamp                                                                                  | 2 examples × 584 = 1,168 sequences: 12–18 min + 1–2 min; **2 shards** recommended |

The shard counts go in `REACT_TARGET_SHARDS` with each component's pull
request.

## Client-only states (as #1576 defines them)

Recommended: no component has a prop that opens its list or calendar on the
server, as in USWDS, so every open state is client-only. Each page declares
them and names the open state under its guarantees.

| Component         | Client-only fixtures                                                            | Server-rendered (React examples)                                                                           |
| ----------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Combo box         | `list-open`, `selected-list-open`, `no-results`                                 | `default`, `selected`, `disabled`                                                                          |
| Time picker       | `list-open`, `selected-list-open`, `filtered`, `no-results`                     | `default`, `selected`, `disabled`                                                                          |
| Date picker       | `calendar-open`, `month-selection`, `year-selection`, `restricted-range` (open) | `default`, `default-date`, `disabled`; `restricted-range` also needs a closed server state for its example |
| Date range picker | `end-calendar-open`, `end-calendar-open-empty`, `restricted-range` (open)       | `default`, `both-dates`, `disabled`                                                                        |

If the maintainer wants a `defaultOpen` prop, those states become
server-rendered and keep React examples instead.

## Decisions the drafts need from the maintainer

1. **D-1 Focus in the field (Combo box, Time picker):** keep DOM focus in
   the field with `aria-activedescendant` (the Authoring Practices and the
   existing fixtures), against USWDS's focus in the list.
2. **D-2 Time matching:** an option matches when its text starts with the
   typed text, or, for an hour followed by "a" or "p", when it is in that hour
   before or after noon. This is stated as a rule, where USWDS matches by a
   pattern.
3. **D-3 Date range hint:** the dates between the start and end are marked
   only by a class, as in USWDS. Keep that, or add a visually hidden hint to
   those dates (a new deviation, and new fixture text)?
4. **D-4 Invalid dates:** a typed date that is not a date sets `aria-invalid`
   when the field loses focus, where USWDS sets a custom validity message.
5. **D-5 Today:** today's date carries `aria-current="date"` (the Authoring
   Practices; the fixtures already have it), where USWDS uses only a class.
6. **D-6 The page behind an open calendar is not inert**, as in USWDS and
   the Authoring Practices example. Focus stays in the calendar and a press
   outside closes it.

Every other deviation is recorded, with its reason, in that component's
feature description.

## Fit: one pull request

The harness work is 16 step entries (S25 to S36, counting each `/` pair as
two), 4 new `key` values, one walk change (W6) with its lint rule, each with
a definition and a self-test, and the contributor documentation, including
C4's clock convention. That is about the size of #1595 (16 entries and W5),
so it fits one reviewable pull request. Recommended: one pull request, after
#1590 merges, since three of the drafts' steps come from it.

---

_Generated by [Claude Code](https://claude.ai/code)_
