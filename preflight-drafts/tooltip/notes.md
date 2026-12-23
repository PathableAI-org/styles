# Tooltip: draft behaviour specification notes

Approved by the maintainer on 2026-12-23 as recommended in the #1582 gap list.

Issue: PathableAI-org/styles#1186 (parent #1169). Draft only; nothing here is
in the repository.

## Summary

The tooltip is a button-owned description (`role="tooltip"`, referenced by the
button's `aria-describedby` at all times) that opens while the pointer is over
the button or the tooltip, or while the button has focus, and closes when
neither holds or on Escape. The draft has one target, `react-tooltip`. It has no
`-controlled` target: the open state belongs to the pointer and focus, so no
prop holds it, and the open fixtures are client-only (approved). The closed
tooltip has `hidden`. Placement is a modifier class on the body (top is the
default, with `--bottom`, `--left` and `--right`), done in CSS with no inline
style. The tooltip opens with no delay and does not move away from a viewport
edge. Both are recorded as deviations. The specification has 7 scenarios and 2
invariants. It uses the three approved forms of S12. The scenario in which the
pointer moves onto the tooltip itself (WCAG 1.4.13) is removed, because S12
has no form that hovers over a tooltip; see Open items.

## Deviations from USWDS and the WAI-ARIA Authoring Practices

Each deviation is also in the feature description.

1. **No hover delay** (APG suggests one, USWDS has none). A delay is timing.
   No step waits for it, and `is open` checks at once.
2. **Stays open while focused when the pointer leaves** (USWDS hides on any
   `mouseleave`). APG and WCAG 1.4.13 make the tooltip persistent while its
   trigger has focus.
3. **`hidden` on the closed tooltip** instead of USWDS's `aria-hidden` toggle
   with the `is-set`/`is-visible` classes and an opacity transition. `hidden`
   is the DOM state `is open`/`is closed` read, and it removes USWDS's state
   classes, which would need fixtures. `aria-describedby` still reads a hidden
   description.
4. **Fixed placement with no viewport flip.** USWDS `findBestPosition` measures
   the viewport and writes `style.top/left/margin`. Inline styles fail the markup
   contract, and placement is viewport behaviour. If flipping is wanted, it can
   only be shown as a modifier-class change. No step reads classes, so it would
   stay a deviation either way.
5. **The trigger is a `button`, and the tooltip never names it.** USWDS
   promotes any `[title]` element and adds `tabindex="0"`. A tooltip used as
   the only name of an icon button is out of scope.
6. **The text is content the server renders**, not a `title` attribute that
   script moves into a generated `<span>`. USWDS's wrapper is built in script.
   Here the wrapper is in the markup.
7. Escape closes the open tooltip wherever focus is (as USWDS `handleEscape`
   on the body does). APG agrees, so this is not a deviation.

## Fixture states

All drafted (no tooltip fixtures exist), in `fixtures/`:

| State         | What it shows                         | Client-only (#1576)? |
| ------------- | ------------------------------------- | -------------------- |
| `default`     | button, tooltip closed (`hidden`), top | no: the server renders it, and it is the spec's only example |
| `open`        | tooltip open, top                     | **yes**: only hover or focus reaches it, after hydration |
| `open-bottom` | open, `pathable-tooltip__body--bottom` | **yes** |
| `open-left`   | open, `pathable-tooltip__body--left`  | **yes** |
| `open-right`  | open, `pathable-tooltip__body--right` | **yes** |

The open-placement fixtures exist for the placement variants rule and for the
human documentation (a closed tooltip shows nothing). A closed tooltip with
`--bottom` and the like is a server state with no fixture of its own. Its class
is held by the open fixture. No fixture uses a `style` attribute. Placement has
to be pure CSS keyed on the modifier, such as `bottom: 100%`, `left: 50%` and
`translate`. A popover or JavaScript placement would need `style`; see the risks.
The drafted fixtures pass the repository's html-validate configuration and
Prettier, both run read-only.

## New steps

All approved, with the wording of the #1582 gap list; they are delivered by
the follow-up harness issue (a child of #1169) that this component waits for.
No new parameter type is needed: S12 names the button and the link forms in
full.

| # | Pattern | Kind | Meaning |
| --- | --- | --- | --- |
| S12 | `I hover over the {string} button` | action | The user moves the pointer to the centre of the one button, not hidden from the accessibility tree, whose accessible name is exactly the given text, and leaves it there. It fails when none or several have the name, or when the button is not visible. |
| S12 | `I hover over the {string} link` | action | As the button form, for a link. Not used by this draft. |
| S12 | `I move the pointer away` | action | The user moves the pointer to the top-left corner of the viewport, (0, 0), and leaves it there. The step fails when an element with the role button, link or tooltip is at that point. |

Escape needs no new step (`I press Escape`). No focus step is needed: the
trigger is the first tabbable, so `I press Tab` focuses it.

## Open items

- **A `I hover over the {string} tooltip` step must be proposed for
  approval** in the follow-up harness issue that delivers S12. Without it the
  scenario "The pointer can move onto the tooltip without closing it" (WCAG
  1.4.13: hoverable content) cannot be written, so it is removed from the
  draft and the behaviour is stated in the feature description but not
  checked. Once the step is approved, restore the scenario:

  ```gherkin
  Scenario: The pointer can move onto the tooltip without closing it
    Given the "default" example
    When I hover over the "Save draft" button
    And I hover over the "Saves your answers without submitting them" tooltip
    Then the "Saves your answers without submitting them" tooltip is open
    When I move the pointer away
    Then the "Saves your answers without submitting them" tooltip is closed
  ```

## Walk

- **Alphabet on `default`:** Enter, Space, Tab and Shift+Tab (the trigger has
  neither `aria-expanded` nor `aria-pressed`), plus, approved, W1 Escape and
  W3 hovering over each element whose `aria-describedby` names a tooltip and
  moving the pointer away: 7 actions. Tab opens the tooltip by focus, so
  focus behaviour is walked too.
- **Narrow width:** not needed. No behaviour differs at 320 px. Viewport
  flipping is a deviation.
- **States no scenario or walk covers:** the pointer on the tooltip itself
  (see Open items).
- **Cost:** sequences per example = a + a² + a³. At a = 7 it is 399
  sequences, about 4 to 6 minutes at roughly 0.6 to 0.9 s per sequence on a
  React target. One example and one target (one CI job), plus 7 scenarios:
  well inside the 20-minute soft budget.

## Markup-contract risks

- **Root class:** `pathable-tooltip` is the top-level element of every fixture,
  so the contract builds.
- **Internal CSS must exist first.** The contract allows only classes that are
  in both the fixtures and the styles class list. `pathable-tooltip*` must be in
  `dist/internal/tooltip.css` before any run, or every state fails.
- **Placement styles:** any `style` attribute fails. That rules out USWDS-style
  JavaScript positioning, and also a top-layer popover (`popover="manual"`) that
  needs a per-instance `anchor-name` or coordinates. The `popover` attribute is
  not governed, but its placement would be. Recommendation: an in-flow body,
  absolutely positioned in the wrapper and placed by the modifier class. If a
  top-layer tooltip is ever wanted (for clipping by `overflow` ancestors), the
  contract rule needs a person's decision first.
- **Portal:** a body rendered in a portal outside `.pathable-tooltip` escapes
  the contract (only the root and its descendants are checked), and it breaks the
  wrapper-relative CSS. Do not portal it.
- **USWDS state classes and attributes** (`is-set`, `is-visible`,
  `usa-tooltip__body--wrap`, `data-position`, `data-classes`) are in no fixture,
  so an implementation that copies them fails. That is intended.
- **Pre-hydration:** the server renders `default` exactly. Hydration changes the
  markup only to reach the declared client-only open states.

## Check output

Re-run on 2026-12-23, read-only, from `/home/user/styles`.

With the approved steps (S1 to S24 and the `element` and `outside` parameter
types) added to an in-memory copy of the registry
(`scratchpad/tools/check-proposed.mjs`), only the expected undeclared-target
errors remain: no step is undefined or ambiguous.

```text
tooltip.feature:1: @target:react-tooltip names no declared target
```

Against the current registry alone,
`node packages/behaviour-harness/check.mjs tooltip.feature` reports 6
undefined steps (each one an approved new step) and 0 ambiguous:

```text
tooltip.feature:49: undefined step "I hover over the "Save draft" button": it matches no registry entry
tooltip.feature:54: undefined step "I hover over the "Save draft" button": it matches no registry entry
tooltip.feature:55: undefined step "I move the pointer away": it matches no registry entry
tooltip.feature:75: undefined step "I hover over the "Save draft" button": it matches no registry entry
tooltip.feature:82: undefined step "I hover over the "Save draft" button": it matches no registry entry
tooltip.feature:83: undefined step "I move the pointer away": it matches no registry entry
tooltip.feature:1: @target:react-tooltip names no declared target
exit 1
```
