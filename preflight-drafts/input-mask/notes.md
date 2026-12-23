# Input mask (#1188), draft notes

## Summary

Input mask becomes an interactive component, internal in styles and public
in React. Its defining behaviour: as the user types into a field with a
fixed format, the value is reformatted on every input: separators are
inserted, characters the format does not allow at that position are dropped
(digits-only formats strip everything but digits; a format with letter
positions refuses a digit there and keeps nothing after it, as USWDS does),
and the value stops at the format's length. A drawn copy of the format,
hidden from assistive technology, shows the rest of the format after the
typed part. Before hydration the server renders a field whose native
`placeholder` shows the format, inside the `pathable-input-mask` shell; after
hydration the placeholder is replaced by the drawn format. The draft has 9
scenarios and 3 invariants over two examples, `default` (US phone number)
and `alphanumeric` (case number `AA-#####`), and governs
`react-input-mask` and `react-input-mask-controlled` (the value is the
controllable state). It needs 5 new steps, one of them mask-specific.

## Deviations from USWDS and the WAI-ARIA Authoring Practices

The APG has no input-mask pattern. Recorded in the feature:

- **Reformat on `input`, not `keyup`.** Covers paste, drag and drop,
  dictation and autofill; the native event for a changed value.
- **The typed part is a `span` with its own class**
  (`pathable-input-mask__typed`), not an `i` styled by a descendant
  selector: #1576 requires a named class for a client-only part.
- **No `data-placeholder` or `data-mask`.** The React component holds the
  format as a prop. Dropping them also keeps two `data-*` names out of the
  contract.
- **Caret position is unspecified.** USWDS's `value` assignment moves the
  caret to the end on every keystroke, which breaks editing in the middle;
  the component should keep the caret, but caret position is not in the step
  vocabulary (a possible later step: "the caret of the field is at N").
- **Letter case is kept as typed**, as USWDS.

Also a naming difference, not a behaviour one: USWDS's `usa-input-mask--content`
(a modifier-shaped name for an element) maps to `pathable-input-mask__content`,
and the hook `usa-masked` to `pathable-input-mask__field`.

## Fixture states

| State            | Reached by                      | Client-only (#1576) | Notes                                                                                                                       |
| ---------------- | ------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `default`        | server render, before hydration | no                  | Phone field with `placeholder="___-___-____"` and `pattern`, inside the shell. React example; pre-hydration parity.        |
| `alphanumeric`   | server render, before hydration | no                  | Case-number field, `placeholder="__-_____"`. React example.                                                                 |
| `masked`         | hydration                       | **yes**             | Placeholder removed, `maxlength="12"`, `pathable-input-mask__content` (`aria-hidden="true"`) draws `___-___-____`.         |
| `masked-partial` | typing                          | **yes**             | Value `555-012`; the drawn format is `<span class="pathable-input-mask__typed">555-012</span>-____`.                       |

The hydrated `alphanumeric` state has the same markup shape as `masked` and
is not drafted; whether #1576 wants one client-only fixture per example or
per markup shape is a question for the maintainer.

Why the shell is in the server markup: the client part inserts the drawn
format inside it. If hydration had to wrap the input in a new element, React
would remount the input (losing focus and any typed value) and the
pre-hydration markup would differ in structure, not just in a declared state.

All drafted fixtures pass html-validate and Prettier.

## New steps

Shared: `I type {string} into the {string} field`, `I clear the {string} field`,
`the {string} field has the value {string}`, `the text {string} is visible`
(meanings in `text-input/notes.md` and `character-count/notes.md`). The
"visible" step matches the drawn format's text content, which includes the
typed part even though that part is `visibility: hidden`; it observes the
DOM text of a drawn element, not pixels. New here:

| Pattern                                       | Kind      | Meaning                                                                                                                                                                                                                                                                                                                                                                                                                         | Walk action? |
| --------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `the {string} field fits the mask {string}`   | assertion | The value of the field whose accessible name is exactly the first text is no longer than the second text (the mask) and, at every position it has, holds a digit where the mask has `#`, a letter where the mask has `A`, and exactly the mask's character anywhere else. An empty value fits. Intended for an `@invariant` scenario; the mask notation is the step's own, not the component's API. | n/a          |

Optional: the invariant could be dropped if the maintainer prefers not to add
a component-specific step; the scenarios cover the same rules on fixed
inputs.

Existing steps reused: `the {example} example`, `focus is not lost`.

## Walk

- **Alphabet:** Enter, Space, Tab, Shift+Tab: 4 actions. No new walk
  action.
- **Narrow width:** not needed.
- **Reached by the walk:** Space typed into either field, which the mask
  must drop (a useful invariant check: the value stays empty and still fits
  the mask).
- **Covered only by scenarios:** every digit or letter typed, separators,
  the length limit, the drawn format's text.
- **Cost:** 84 sequences per example, 2 examples, 168 sequences: about 2 to
  3 minutes on the React targets, plus about a minute of scenarios. Roughly
  4 minutes per target job.

## Markup-contract risks

- **Root at the shell.** The draft follows the combo box: the label and
  hint sit outside the root, so the contract checks only the shell and its
  descendants. That is enough for every class and attribute the client part
  adds, which all go inside the shell.
- **Classes in the styles class list.** `pathable-input-mask`, `__content`
  and `__field` map to rules USWDS has (`.usa-input-mask`,
  `.usa-input-mask--content`, `.usa-masked`); `__typed` needs a rule in the
  internal stylesheet (visibility hidden, and visible in forced colours, as
  USWDS's `i` rule). All four must be in `dist/internal/input-mask.css`.
- **Attribute names:** `aria-hidden` (in the client-only fixtures) and
  `aria-describedby` (everywhere). `maxlength`, `placeholder`, `pattern`,
  `inputmode` and `id` are not contract-checked. The drawn element's `id`
  (`…-mask`) is kept for parity with USWDS, but nothing references it; it
  could be dropped.
- **Placement:** the drawn format is absolutely positioned over the field
  by the stylesheet; no `style` attribute is needed.

## Check output

`node packages/behaviour-harness/check.mjs <feature>` exited 1. No lint
error and no ambiguous step. Undefined steps (24 lines, 5 distinct patterns):
`field has the value`, `the text … is visible`, `I type … into the … field`,
`I clear the … field`, `field fits the mask`. The two target tags are
undeclared, as expected.

```text
input-mask.feature:42: undefined step "the "Phone number" field has the value """: it matches no registry entry
input-mask.feature:43: undefined step "the text "___-___-____" is visible": it matches no registry entry
input-mask.feature:47: undefined step "I type "5550123456" into the "Phone number" field": it matches no registry entry
input-mask.feature:48: undefined step "the "Phone number" field has the value "555-012-3456"": it matches no registry entry
input-mask.feature:52: undefined step "I type "555012" into the "Phone number" field": it matches no registry entry
input-mask.feature:53: undefined step "the "Phone number" field has the value "555-012"": it matches no registry entry
input-mask.feature:54: undefined step "the text "555-012-____" is visible": it matches no registry entry
input-mask.feature:58: undefined step "I type "555abc0123" into the "Phone number" field": it matches no registry entry
input-mask.feature:59: undefined step "the "Phone number" field has the value "555-012-3"": it matches no registry entry
input-mask.feature:63: undefined step "I type "555-012-3456" into the "Phone number" field": it matches no registry entry
input-mask.feature:64: undefined step "the "Phone number" field has the value "555-012-3456"": it matches no registry entry
input-mask.feature:68: undefined step "I type "555012345678" into the "Phone number" field": it matches no registry entry
input-mask.feature:69: undefined step "the "Phone number" field has the value "555-012-3456"": it matches no registry entry
input-mask.feature:73: undefined step "I type "555012" into the "Phone number" field": it matches no registry entry
input-mask.feature:74: undefined step "I clear the "Phone number" field": it matches no registry entry
input-mask.feature:75: undefined step "the "Phone number" field has the value """: it matches no registry entry
input-mask.feature:76: undefined step "the text "___-___-____" is visible": it matches no registry entry
input-mask.feature:80: undefined step "I type "CW20418" into the "Case number" field": it matches no registry entry
input-mask.feature:81: undefined step "the "Case number" field has the value "CW-20418"": it matches no registry entry
input-mask.feature:85: undefined step "I type "20418" into the "Case number" field": it matches no registry entry
input-mask.feature:86: undefined step "the "Case number" field has the value """: it matches no registry entry
input-mask.feature:87: undefined step "the text "__-_____" is visible": it matches no registry entry
input-mask.feature:92: undefined step "the "Phone number" field fits the mask "###-###-####"": it matches no registry entry
input-mask.feature:97: undefined step "the "Case number" field fits the mask "AA-#####"": it matches no registry entry
input-mask.feature:1: @target:react-input-mask names no declared target
input-mask.feature:1: @target:react-input-mask-controlled names no declared target
exit=1
```
