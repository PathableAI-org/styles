# Tooltip: draft behaviour specification notes

Issue: PathableAI-org/styles#1186 (parent #1169). Draft only; nothing here is
in the repository.

## Summary

The tooltip is a button-owned description (`role="tooltip"`, referenced by the
button's `aria-describedby` at all times) that opens while the pointer is over
the button or the tooltip, or while the button has focus, and closes when
neither holds or on Escape. The draft has one target, `react-tooltip`. It has no
`-controlled` target: the open state belongs to the pointer and focus, so no
prop holds it. That is a proposal. If the maintainer wants `open` and
`onOpenChange`, add `@target:react-tooltip-controlled`, and the open fixtures
stop being client-only, because the server could then render them. The closed
tooltip has `hidden`. Placement is a modifier class on the body (top is the
default, with `--bottom`, `--left` and `--right`), done in CSS with no inline
style. The tooltip opens with no delay and does not move away from a viewport
edge. Both are recorded as deviations. The specification has 8 scenarios and 2
invariants. It needs three new steps and one new parameter type.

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

New parameter type **`element`**: regexp `button|link|tooltip`. Meaning: "The
ARIA role of an element a step finds by role and accessible name: button, link
or tooltip." It is kept separate from `owner` and `popup` so that one hover step
covers both the trigger and the tooltip, and so the File input and later
components (In-page navigation, Header) can reuse it.

1. `I hover over the {string} {element}`, kind **action**. Meaning: "The user
   moves the pointer to the centre of the one element with the given role (button,
   link or tooltip), not hidden from the accessibility tree, whose accessible name is
   exactly the given text, and leaves it there. It fails when none or several
   have the name, or when the element is not visible." The walk **should** take
   it, for each button described by a tooltip (`aria-describedby` naming a
   `role="tooltip"` element). Hovering the tooltip itself only matters once it
   is open, so the walk should not add it.
2. `I move the pointer away`, kind **action**. Meaning: "The user moves the
   pointer to the top-left corner of the viewport, (0, 0), and leaves it there.
   The step fails when an element with the role button, link or tooltip is at
   that point." The walk **should** take it, but only for features that also
   hover. Otherwise it is a no-op that only inflates the alphabet.
3. Escape: no new step (`I press Escape`). The walk would need **Escape** in its
   alphabet for this feature. Today the walk never presses it.

No focus step is needed: the trigger is the first tabbable, so `I press Tab`
focuses it. A shared `I focus the {string} {element}` was considered and left
out, because it would add a walk action that Tab already covers.

## Walk

- **Current alphabet on `default`:** Enter, Space, Tab and Shift+Tab (the
  trigger has neither `aria-expanded` nor `aria-pressed`). Tab opens the tooltip
  by focus, so focus behaviour is walked. Hover and Escape are not, because the
  walk never hovers or presses Escape.
- **Needed:** hover over each tooltip trigger, move the pointer away, and Escape.
  That makes 7 actions.
- **Narrow width:** not needed. No behaviour differs at 320 px. Viewport
  flipping is a deviation.
- **States only scenarios cover:** the pointer on the tooltip itself, which
  needs the tooltip open first. Under the current alphabet, all hover states.
- **Cost:** sequences per example = a + a² + a³. At a = 4 that is 84
  sequences, about 1 to 1.5 minutes per example on a React target. That uses the
  README's figure of about 4 to 6 minutes for the accordion's 399 sequences,
  roughly 0.6 to 0.9 s per sequence. At a = 7 it is 399 sequences, about 4 to 6
  minutes. One example and one target (one CI job), plus about 8 scenarios: well
  inside the 20-minute soft budget, even at a = 8 (584 sequences, about 6 to 9
  minutes).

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

## `check.mjs` output (read-only, from /home/user/styles)

`node packages/behaviour-harness/check.mjs <draft>/tooltip/tooltip.feature`
gives exit 1:

```text
tooltip.feature:47: undefined step "I hover over the "Save draft" button": it matches no registry entry
tooltip.feature:52: undefined step "I hover over the "Save draft" button": it matches no registry entry
tooltip.feature:53: undefined step "I move the pointer away": it matches no registry entry
tooltip.feature:58: undefined step "I hover over the "Save draft" button": it matches no registry entry
tooltip.feature:59: undefined step "I hover over the "Saves your answers without submitting them" tooltip": it matches no registry entry
tooltip.feature:61: undefined step "I move the pointer away": it matches no registry entry
tooltip.feature:81: undefined step "I hover over the "Save draft" button": it matches no registry entry
tooltip.feature:88: undefined step "I hover over the "Save draft" button": it matches no registry entry
tooltip.feature:89: undefined step "I move the pointer away": it matches no registry entry
tooltip.feature:1: @target:react-tooltip names no declared target
```

- **Undefined:** only the two proposed hover and pointer-away patterns.
- **Ambiguous:** none.
- **Lint and invariant rules:** no problems.
- **Target:** the undeclared-target error was expected.

A scratch re-run with the proposed entries added to a copy of the registry in
memory (`scratchpad/tools/check-proposed.mjs`) left only the target error. The
new patterns are therefore unambiguous against the existing vocabulary and
against each other.
