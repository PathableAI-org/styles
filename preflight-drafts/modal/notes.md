# Modal: draft behaviour specification notes

Issue: PathableAI-org/styles#1191 (parent #1169). Draft only. Nothing here is
in the repository. The existing page is `components/pages/modal.md` (internal,
static) and the existing fixtures are `fixtures/modal/`.

## Summary

The draft specifies the APG modal dialog through the native modal dialog
(`<dialog>.showModal()`, as #1169 asks for native APIs first):

- an opener button that names the dialog in `aria-controls`;
- opening by pointer, Enter or Space, with the dialog in the top layer, focus on
  the first footer button and the rest of the page inert;
- Tab and Shift+Tab wrapping inside the dialog;
- closing by Escape, the close button, a footer button or a press outside, with
  focus returning to the opener each time;
- a forced-action variant that only its own buttons close, even on a repeated
  Escape.

It is tagged `@target:react-modal @target:react-modal-controlled` (`open` and
`onOpenChange`). It has 10 scenarios and 5 invariants and needs three new
steps.

Both examples start closed (`closed` and `forced-action-closed`). The `given`
step's definition asserts that the example renders with nothing focused, and an
open modal moves focus into itself, so an open example would fail before any
step ran.

**Blocker:** no modal fixture's top-level element has the class
`pathable-modal`, so `createMarkupContract('modal')` throws and no scenario or
walk can run. See "Markup-contract risks" below.

## Deviations from USWDS and the WAI-ARIA Authoring Practices

All of these are also in the feature description.

1. **Native modal state for the top layer and inertness.** USWDS appends the
   modal to the body and sets `aria-hidden` plus `data-modal-hidden` on every
   other child of the body.
   - This draft asserts `is in the top layer` (`:modal`) and a new "page
     outside is inert" step.
   - USWDS's sibling `aria-hidden` would break the opener invariant. The owner
     must not be hidden from the accessibility tree, and `aria-hidden` on it
     counts as hidden.
2. **Initial focus is on the first button**, which is the first footer button,
   as in USWDS (`.usa-modal__footer button`) and in native focusing steps. The
   APG prefers the least destructive action. The consumer orders the buttons
   that way; `forced-action-closed` puts "Keep sharing" first.
3. **No scroll lock or body padding by script.** USWDS sets
   `body.style.paddingRight` and the `usa-js-modal--active` class. Scrolling is
   viewport behaviour.
   - Inertness is the DOM state that #1191 asks for.
   - If scroll lock is wanted, it can be pure CSS in the internal stylesheet
     with no new markup, such as
     `:root:has(.pathable-modal:modal) { overflow: hidden }`.
4. **No `aria-haspopup` or `aria-expanded` on the opener**, as in USWDS and the
   APG.
5. **A repeated Escape does not close a forced-action modal.** Chromium's
   close-watcher rule lets the page cancel only the first Escape since the last
   user activation, and Escape is not an activating key. A native dialog that
   only cancels the `cancel` event therefore closes on the second Escape. The
   implementation must also stop the Escape `keydown`. The scenario presses
   Escape twice to pin this.
6. **The opener's `role="button"` conversion for links (USWDS) is dropped.**
   The opener is a button.
7. **Kept from USWDS, so not deviations:**
   - the close button is the last element in the dialog;
   - a press on the overlay closes a dialog that is not forced-action;
   - focus returns to the opener.

## Fixture states

Existing fixtures (not redrafted):

| State           | Used by the spec?                                                                                                                                                         | Client-only (#1576)?                   |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `default`       | Reached, not an example. It is the open state of `closed`, with the same heading, text and buttons.                                                                       | See the note after this table          |
| `forced-action` | Indirectly. Its open structure is what `forced-action-closed` reaches. It supplies the `data-force-action` name to the contract, though the overlay is outside the checked subtree. | Same as `default`                      |
| `large`         | No. It differs only in size, not behaviour. It stays a fixture for the styles and claims checks.                                                                          | Same as `default`                      |

The client-only answer for the open fixtures depends on the structure chosen:

- **In the current structure:** no. An `open` or `defaultOpen` prop can render
  the overlay without `hidden` on the server. The top layer and focus are
  client-only, but they are not markup.
- **In option A below:** yes. The server cannot render a modal dialog. It
  renders the closed `<dialog>`, and the client calls `showModal()`, which adds
  `open`. The open fixtures (`default`, `large` and `forced-action`) then become
  client-only, and the page must name that state under its guarantees.

Drafted fixtures, in `fixtures/`, in the current overlay structure:

| State                  | What it shows                                                                                                   | Client-only?               |
| ---------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `closed`               | The "Finish assessment" opener (`aria-controls="modal-closed"`) and the `default` modal with `hidden` on its overlay | no: the server renders it |
| `forced-action-closed` | The "Withdraw consent" opener and a hidden forced-action modal ("Withdraw consent to share information?", with "Keep sharing" and "Withdraw") | no                         |

The opener is consumer markup outside the component. `modal.md` would need to
name it under "The consumer owns" (or Composition) so that fixture rule 1 holds.
The drafted fixtures pass the repository's html-validate configuration (with
`no-missing-references` for `aria-controls`) and Prettier, both run read-only.

## New steps

1. `the page outside the {string} dialog is inert`, kind **assertion**.
   Meaning: "The dialog found as in `is open` either matches `:modal`, or every
   element of the document that is neither inside it nor one of its ancestors
   has the inert attribute or an ancestor with it."
   - It expresses #1191's scroll and interaction lock as DOM state.
   - It also tells a modal dialog from a popover, which `is in the top layer`
     accepts too.
   - The walk does not act on it. It could be an invariant once a conditional
     form exists; see step 3.
2. `I press outside the {string} {popup}`, kind **action**. Meaning: "The user
   presses with a pointer at the top-left corner of the viewport, one CSS pixel
   in from each edge, which must lie outside the box of the visible popup with
   that role and exactly the given name. The step fails when no such popup is
   visible or the point is inside its box."
   - With a native dialog, the click lands on `::backdrop` and is dispatched to
     the `<dialog>` element. The implementation compares the click's
     coordinates with the dialog's box.
   - With the overlay structure, it lands on `.pathable-modal-overlay`.
   - It can be reused for menus and listboxes, which the README says no step can
     do today.
   - Walk: **yes, optionally**, for each open dialog or popup.
3. `while the {string} dialog is open, focus is inside it`, kind
   **assertion**. Meaning: "When an element with the role dialog and exactly
   the given name is visible, the focused element is that dialog or inside it.
   When none is visible, it holds."
   - It is a conditional, invariant-friendly form of
     `focus is inside the {string} dialog`.
   - It is not ambiguous with that step: Cucumber expressions are anchored, and
     the scratch check confirmed it.

Escape needs no new step (`I press Escape`), but the walk would need it in its
alphabet.

## Walk

- **Current alphabet on `closed` and `forced-action-closed`:** Enter, Space,
  Tab and Shift+Tab. The opener has no `aria-expanded`, so it is never pressed
  as a button action.
  - Tab then Enter (or Space) does open the dialog, at step 2 of 3. The open
    state is reached only for one last action.
  - Escape is never pressed, so dismissal is scenario-only.
  - Tab wrapping (four actions after opening) and the forced-action double
    Escape need more than length 3, so they are scenario-only.
- **Proposed additions:**
  - (a) `I press the "<name>" button` for each button whose `aria-controls`
    names an element with `role="dialog"`, so the dialog opens at step 1;
  - (b) Escape;
  - (c) optionally, `I press outside the "<name>" dialog` while one is visible.

  That makes 6 or 7 actions.
- **Narrow width:** not needed. Nothing behaves differently at 320 px.
- **States only scenarios cover:** focus wrapping at either end, a repeated
  Escape, and a press outside, unless (c) is taken.
- **Cost:** a + a² + a³ per example, at about 0.6 to 0.9 s per sequence on a
  React target.
  - Today: 84 × 2 examples, 168 sequences, about 2 to 3 minutes.
  - With (a) and (b): 258 × 2, 516 sequences, about 5 to 8 minutes.
  - With (c): 399 × 2, 798 sequences, about 8 to 12 minutes.

  Each of `react-modal` and `react-modal-controlled` runs in its own job with 10
  scenarios. All options fit the 20-minute soft budget.

## Markup-contract risks

1. **Blocker: the top-level root class.**
   - `createMarkupContract` requires a fixture whose top-level element
     (`rootClassesIn`, the fragment's top-level nodes) has `pathable-modal`.
   - Every existing fixture's top-level element is `div.pathable-modal-overlay`.
     The drafted closed fixtures add only a top-level opener button.
   - The contract therefore throws for "modal", and every scenario and walk
     fails before checking anything.
   - Even when it builds, it checks only `.pathable-modal` and its descendants.
     The overlay's `hidden` and `data-force-action` are outside the check.

   Options, each needing a person's decision:
   - **A (recommended):** make the dialog `<dialog class="pathable-modal"
     aria-labelledby aria-describedby>`, top-level, with the scrim moved to
     `.pathable-modal::backdrop` and the overlay retired.
     - This solves the root class, gives `:modal`, the top layer, inertness and
       native Escape, and keeps the closed dialog in the DOM with no `hidden`
       (a dialog without `open` is `display: none`).
     - Cost: the existing fixtures, the internal CSS and the page guarantee
       ("a closed modal has hidden on its overlay") change. The static fixtures
       show no scrim, because `::backdrop` exists only for a modal dialog. The
       open fixtures become client-only.
   - **B:** change the contract to take the root class from any element in a
     fixture, not only a top-level one, or let a page declare a wrapper class.
     That is a rule change in `markup-contract.mjs`, which a person approves.
   - **C:** keep the div structure, with no top layer. The implementation then
     sets `inert` on siblings and traps focus itself. The spec would drop
     `is in the top layer`, and B is still needed.
2. **The closed modal must stay in the page.** A state with no
   `.pathable-modal` element fails. An implementation that unmounts the modal
   when it is closed fails in every closed state, including the initial render.
   The spec's description says so.
3. **Portals:** the snapshot searches the whole document, so a portal to `body`
   is still checked. But a portal exists only on the client, which moves markup
   on hydration (#1576), and the native top layer makes it unnecessary.
   Recommendation: no portal.
4. **Style attributes:** USWDS writes `style.paddingRight` on `body` (outside
   the checked subtree) and `display: none` on a placeholder. Neither is needed.
   Any `style` inside `.pathable-modal` fails.
5. **USWDS data attributes** (`data-open-modal`, `data-close-modal`,
   `data-opener`, `data-modal-hidden`, `data-placeholder-for`): none is in the
   fixtures, so copying them inside the dialog fails. That is intended.
   `open` (from `showModal`) and `tabindex` are not governed.
6. **`aria-hidden` on the opener's ancestors** (USWDS's non-modal hiding) would
   fail the opener invariants. This is intended (see deviation 1).
7. **Focus wrapping with a native dialog:** in Chromium, Tab from the last
   element of a modal dialog can leave the document instead of wrapping. In a
   headless page, focus may land on `body`, which would fail both the wrap
   scenario and the `while ... focus is inside it` invariant. The
   implementation likely still needs a Tab handler at the edges. A harness
   self-test should confirm which way headless Chromium behaves.
8. **Uncontrolled target:** the component must own or accept its opener (an
   opener part or prop), because there is no parent to call `open`. The
   controlled target needs `onOpenChange(false)` from Escape, the close button,
   footer buttons and outside presses.

## `check.mjs` output (read-only, from /home/user/styles)

`node packages/behaviour-harness/check.mjs <draft>/modal/modal.feature` exits
with status 1:

```text
modal.feature:52: undefined step "the page outside the "Submit the intake assessment?" dialog is inert": it matches no registry entry
modal.feature:84: undefined step "I press outside the "Submit the intake assessment?" dialog": it matches no registry entry
modal.feature:112: undefined step "I press outside the "Withdraw consent to share information?" dialog": it matches no registry entry
modal.feature:131: undefined step "while the "Submit the intake assessment?" dialog is open, focus is inside it": it matches no registry entry
modal.feature:141: undefined step "while the "Withdraw consent to share information?" dialog is open, focus is inside it": it matches no registry entry
modal.feature:1: @target:react-modal names no declared target
modal.feature:1: @target:react-modal-controlled names no declared target
```

- **Undefined:** only the three proposed patterns.
- **Ambiguous:** none.
- **Existing steps:** `is open`, `is closed`, `is in the top layer`,
  `controls`, `focus is inside` and `Escape` all match.
- **Lint and invariant rules:** no problems.
- **Targets:** the two undeclared-target errors were expected.

A scratch re-run with the proposed entries added to an in-memory copy of the
registry left only the target errors. The check does not build the markup
contract, so the root-class blocker does not appear here. It would appear at
the first browser run. To confirm it, I called `createMarkupContract('modal')`
read-only against the current fixtures and the built styles. It threw: `the
markup contract needs a fixture of "modal" whose top-level element has the root
class "pathable-modal"; none has`. The same call for `accordion` builds.
