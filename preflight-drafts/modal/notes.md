# Modal: draft behaviour specification notes

Approved by the maintainer on 2026-12-23 as recommended in the #1582 gap list.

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
`onOpenChange`). It has 10 scenarios and 5 invariants and uses three approved
new steps: S13 (as the dialog form), S22 and S23.

Under C1 (approved), every modal fixture's top-level element is
`<dialog class="pathable-modal">`: the scrim moves to `::backdrop` and the
`pathable-modal-overlay` wrapper is retired. The open dialog is opened with
`showModal()`, so it is in the top layer and the `is in the top layer`
assertion applies.

Both examples start closed (`closed` and `forced-action-closed`). The `given`
step's definition asserts that the example renders with nothing focused, and an
open modal moves focus into itself, so an open example would fail before any
step ran.

The markup-contract blocker of the existing fixtures (no top-level
`pathable-modal`) is resolved by the drafted replacements in `fixtures/`; see
"Markup-contract risks" below.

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
   - a press outside the dialog (on its backdrop) closes a dialog that is not
     forced-action;
   - focus returns to the opener.

## Fixture states

Every fixture is drafted in `fixtures/` in the C1 structure: the top-level
element is `<dialog class="pathable-modal">`, with `aria-labelledby` and
`aria-describedby` and no `role` or `aria-modal` (both are native to a modal
dialog). There is no overlay element; the scrim is
`.pathable-modal::backdrop` in the internal stylesheet. A forced-action
dialog carries `data-force-action="true"` itself, so the contract now checks
it.

Replacements for the existing open fixtures (copied from
`fixtures/modal/` and restructured; text unchanged):

| State           | Used by the spec?                                                                                       | Client-only (#1576)? |
| --------------- | ------------------------------------------------------------------------------------------------------- | -------------------- |
| `default`       | Reached, not an example. It is the open state of `closed`, with the same heading, text and buttons.     | **yes**              |
| `forced-action` | Indirectly. Its open structure is what `forced-action-closed` reaches.                                  | **yes**              |
| `large`         | No. It differs only in size, not behaviour. It stays a fixture for the styles and claims checks.        | **yes**              |

The open fixtures are **client-only**: the server cannot render a modal
dialog. It renders the closed `<dialog>`, and the client calls `showModal()`,
which adds `open` and puts the dialog in the top layer. The page must declare
`default`, `large` and `forced-action` client-only in its front matter and
name the open state under its guarantees (#1576). In the static fixture the
`open` attribute stands for that state; the styles' visual checks show no
scrim for it, because `::backdrop` exists only for a modal dialog.

Drafted closed fixtures:

| State                  | What it shows                                                                                                   | Client-only? |
| ---------------------- | --------------------------------------------------------------------------------------------------------------- | ------------ |
| `closed`               | The "Finish assessment" opener (`aria-controls="modal-closed"`) beside the `default` dialog, closed (no `open`)  | no           |
| `forced-action-closed` | The "Withdraw consent" opener beside a closed forced-action dialog ("Withdraw consent to share information?", with "Keep sharing" and "Withdraw") | no |

A closed dialog is `display: none` without `hidden`, so the closed modal stays
in the page with its root (C4). The opener is consumer markup, a top-level
sibling of the dialog; `modal.md` would need to name it under "The consumer
owns" (or Composition) so that fixture rule 1 holds. All five drafted
fixtures pass the repository's html-validate configuration (with
`no-missing-references` for `aria-controls`) and Prettier, both run
read-only.

## New steps

All approved, with the wording of the #1582 gap list; they are delivered by
the follow-up harness issue (a child of #1169) that this component waits for.

| # | Pattern | Kind | Meaning |
| --- | --- | --- | --- |
| S22 | `the page outside the {string} dialog is inert` | assertion | The dialog found as in `is open` either matches `:modal`, or every element of the document that is neither inside it nor one of its ancestors has the inert attribute or an ancestor with it. It expresses #1191's interaction lock as DOM state, and tells a modal dialog from a popover, which `is in the top layer` accepts too. |
| S13 | `I press outside the {string} {outside}` | action | `outside` = `panel` or `dialog`. For `dialog`: the user presses with a pointer at the top-left corner of the viewport, one CSS pixel in from each edge, which must lie outside the box of the visible dialog with exactly the given name; the step fails when no such dialog is visible or the point is inside its box. With a native modal dialog the press lands on `::backdrop` and is dispatched to the `<dialog>`; the implementation compares the press's coordinates with the dialog's box. Shared with Header and Language selector. Not a walk action (approved). |
| S23 | `while the {string} dialog is open, focus is inside it` | assertion | When an element with the role dialog and exactly the given name is visible, the focused element is that dialog or inside it. When none is visible, it holds. The conditional, invariant-friendly form of `focus is inside the {string} dialog`, and not ambiguous with it (Cucumber expressions are anchored). |

Escape needs no new step (`I press Escape`).

## Walk

- **Alphabet on `closed` and `forced-action-closed`:** with W2 (approved),
  `I press the "<name>" button` for each button whose `aria-controls` names an
  element with the role dialog, so the dialog opens at step 1; with W1
  (approved), Escape; plus Enter, Space, Tab and Shift+Tab: 6 actions.
- **Narrow width:** not needed. Nothing behaves differently at 320 px.
- **States only scenarios cover:** focus wrapping at either end (more than
  length 3), a repeated Escape on the forced-action modal, and a press outside
  (S13 is not a walk action).
- **Cost:** 258 sequences × 2 examples, 516 sequences, about 5 to 8 minutes per
  React target at about 0.6 to 0.9 s a sequence. Each of `react-modal` and
  `react-modal-controlled` runs in its own job with 10 scenarios, inside the
  20-minute soft budget.

## Markup-contract risks

1. **Root class, resolved by C1 (approved).**
   - `createMarkupContract` requires a fixture whose top-level element
     (`rootClassesIn`, the fragment's top-level nodes) has `pathable-modal`.
     Every existing fixture's top-level element is
     `div.pathable-modal-overlay`, so the contract throws for "modal" today.
   - Every drafted fixture's top-level element is now
     `<dialog class="pathable-modal">` (the closed ones have a top-level
     opener button beside it). The contract builds and checks the dialog and
     its descendants, including `data-force-action`.
   - The Modal pull request (#1191) replaces `fixtures/modal/` with these
     drafts and moves the scrim to `.pathable-modal::backdrop` in the internal
     stylesheet; the page guarantee "a closed modal has hidden on its overlay"
     becomes "a closed modal is a dialog without open".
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

## Check output

Re-run on 2026-12-23, read-only, from `/home/user/styles`.

With the approved steps (S1 to S24 and the `element` and `outside` parameter
types) added to an in-memory copy of the registry
(`scratchpad/tools/check-proposed.mjs`), only the expected undeclared-target
errors remain: no step is undefined or ambiguous.

```text
modal.feature:1: @target:react-modal names no declared target
modal.feature:1: @target:react-modal-controlled names no declared target
```

Against the current registry alone,
`node packages/behaviour-harness/check.mjs modal.feature` reports 5
undefined steps (each one an approved new step) and 0 ambiguous:

```text
modal.feature:56: undefined step "the page outside the "Submit the intake assessment?" dialog is inert": it matches no registry entry
modal.feature:88: undefined step "I press outside the "Submit the intake assessment?" dialog": it matches no registry entry
modal.feature:116: undefined step "I press outside the "Withdraw consent to share information?" dialog": it matches no registry entry
modal.feature:135: undefined step "while the "Submit the intake assessment?" dialog is open, focus is inside it": it matches no registry entry
modal.feature:145: undefined step "while the "Withdraw consent to share information?" dialog is open, focus is inside it": it matches no registry entry
modal.feature:1: @target:react-modal names no declared target
modal.feature:1: @target:react-modal-controlled names no declared target
exit 1
```
