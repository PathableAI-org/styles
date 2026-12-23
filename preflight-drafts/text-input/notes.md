# Text input: password show and hide toggle (#1181), draft notes

## Summary

The Text input page stays static and public in `@pathableai/styles` and gains
an opt-in password show and hide toggle in `@pathableai/react` only. The
toggle is a `button` with `aria-pressed` and `aria-controls` placed after the
password field; pressing it (pointer, Enter or Space) flips the field between
`type="password"` and `type="text"`, keeps the value and keeps focus on the
button. The server renders a plain password field with no toggle (it works
and reads correctly without JavaScript); the toggle exists only after
hydration, so both toggle states are client-only fixtures under #1576. The
draft specification has 7 scenarios and 4 invariants over one example,
`password`, and governs `react-text-input` and `react-text-input-controlled`
(the shown state is controllable, for example `passwordShown` with
`onPasswordShownChange` and `defaultPasswordShown`). It needs 8 new steps and
is blocked on one markup-contract question: the contract requires a root
element with class `pathable-text-input`, which no text-input fixture or
public stylesheet has today.

## Deviations from USWDS and the WAI-ARIA Authoring Practices

Recorded in the feature's deviations paragraph:

- **Label stays "Show password" when pressed** (USWDS swaps to "Hide
  password"). The APG toggle-button rule forbids a label that changes with
  state; `aria-pressed` carries the state. This matches the Button
  specification's choice. Open alternative for the maintainer: a non-toggle
  button whose label swaps (no `aria-pressed`), as USWDS and GOV.UK do. That
  would also drop the toggle from the walk's alphabet (the walk only presses
  buttons with `aria-expanded` or `aria-pressed`) and would need a new
  "the button X has the label Y" style assertion.
- **No toggle before hydration** (USWDS markup has the button from the
  start). An inert button is a broken control; without JavaScript the field
  is a plain password field. This is what makes the toggle states
  client-only.
- **One field per toggle** (USWDS `aria-controls` may list several ids, for a
  password and its confirmation). One toggle per field keeps
  `aria-controls` to one id, which the new `controls the field` step
  requires.
- **`autocapitalize` and `spellcheck`** (USWDS sets `autocapitalize` and
  `autocorrect` to off on press). `spellcheck="false"` is on the field from
  the server render; `autocapitalize="off"` only while shown, because
  html-validate (`input-attributes`) refuses `autocapitalize` on
  `type="password"`; `autocorrect` is non-standard and is not set.

Not recorded as a deviation, but worth the maintainer's eye: USWDS styles
`usa-show-password` as an unstyled, link-like button. The draft uses one new
class, `pathable-text-input__toggle`, for that look and its pressed look
(through `[aria-pressed="true"]`, an attribute selector on the class, not a
structural selector).

## Fixture states

Existing text-input fixtures (all server-rendered, none used by the
specification): `default`, `with-hint`, `error`, `success`, `disabled`,
`aria-disabled`, `readonly`, `textarea`, `widths`, `width-aliases`. They stay
as they are and keep their React examples.

Drafted (in `fixtures/`):

| State             | Reached by                      | Client-only (#1576) | Notes                                                                                                                                                                    |
| ----------------- | ------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `password`        | server render, before hydration | no                  | The example's own fixture; gets `password.jsx` (for example `<TextInput label="Password" type="password" passwordToggle />`). Pre-hydration parity (V-005) compares it. |
| `password-toggle` | hydration                       | **yes**             | Masked, toggle `aria-pressed="false"`. What the walk and every scenario start from.                                                                                      |
| `password-shown`  | pressing the toggle             | **yes**             | `type="text"`, `autocapitalize="off"`, toggle `aria-pressed="true"`.                                                                                                     |

The page must declare `password-toggle` and `password-shown` as client-only
in its front matter and name the toggle state under its guarantees (#1576).
Open question for the controlled target and `defaultPasswordShown`: a
server render with the password shown would be a prop-produced server state,
which #1576 says is not client-only. The draft assumes the server always
renders `type="password"` with no toggle, and the shown default applies only
after hydration. If the maintainer wants a server-rendered shown state, it
needs a non-client-only fixture and its own React example.

All drafted fixtures pass html-validate with `fixtures/.htmlvalidate.json`
and Prettier (run read-only against the scratch copies).

## New steps

All shared with the other three drafts where the wording allows. "Field"
throughout means: the one `input` or `textarea` element whose accessible name
is exactly the given text (Playwright `getByLabel(name, { exact: true })`
restricted to `input, textarea`). It cannot be a role query, because
`<input type="password">` has no ARIA role. Each field step fails when no
such element or several exist.

| Pattern                                                          | Kind      | Meaning                                                                                                                                                                                                                                                                                                                                       | Walk action? |
| ---------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `I type {string} into the {string} field`                        | action    | The user moves focus to the field whose accessible name is exactly the second text, places the caret at the end of its value, and types the first text one key at a time, as keyboard input (each key fires keydown, input and keyup). Shared by all four components.                                                                         | No: the walk has no text to choose; typed states belong to scenarios. |
| `the {string} field has the value {string}`                      | assertion | The field whose accessible name is exactly the first text has exactly the second text as its current value (the `value` property, not the attribute). Shared by all four.                                                                                                                                                                    | n/a          |
| `focus is on the {string} field`                                 | assertion | The focused element is the field whose accessible name is exactly the given text. The field analogue of `focus is on the {string} button`.                                                                                                                                                                                                  | n/a          |
| `the {string} field is masked`                                   | assertion | The field whose accessible name is exactly the given text is an `input` with `type="password"`.                                                                                                                                                                                                                                              | n/a          |
| `the {string} field is not masked`                               | assertion | The field whose accessible name is exactly the given text is an `input` whose type is not `password`.                                                                                                                                                                                                                                       | n/a          |
| `the {string} button controls the {string} field`                | assertion | The button whose accessible name is exactly the first text names exactly one id in `aria-controls`, exactly one element in the document has that id, and it is the field whose accessible name is exactly the second text. (The existing `the {string} {owner} controls the {string} {popup}` requires a popup role, so it cannot be reused.) | n/a          |
| `the {string} field is masked exactly when the {string} button is not pressed` | assertion | The field whose accessible name is exactly the first text has `type="password"` when the button whose accessible name is exactly the second text has `aria-pressed="false"`, and has another type when it has `aria-pressed="true"`. Intended for an `@invariant` scenario.                                                        | n/a          |

`I clear the {string} field` (used by the other drafts) is not needed here.

Existing steps reused: `the {example} example`, `I press the {string} button`,
`I press {key} on the {string} button`, `I press {key}`,
`focus is on the {string} button`, `the {string} button is pressed`,
`the {string} button is not pressed`,
`every toggle button is pressed or not pressed`, `focus is not lost`.

## Walk

- **Alphabet:** the toggle (`aria-pressed`) plus Enter, Space, Tab,
  Shift+Tab: 5 actions. No new walk action is needed.
- **Narrow width:** not needed; nothing about the toggle depends on width.
- **Covered only by scenarios:** typed text and value preservation across
  toggling. The walk can type a space into the field (Tab, then Space) but
  never a real password.
- **Hydration risk:** the walk computes its alphabet from the rendered page.
  If the `password` example's renderer returns before hydration, the toggle
  is not on the page and the alphabet silently drops it. The target's
  renderer must wait for the client part (for example for the toggle
  button) before returning.
- **Cost:** 5 + 25 + 125 = 155 sequences at length 3, one example. The
  accordion's React walk runs about 400 sequences per example in 4 to 6
  minutes, so about 1.5 to 2.5 minutes here, plus under a minute of
  scenarios: roughly 3 minutes per target job, well inside the 20-minute
  soft budget. Two jobs (plain and controlled).

## Markup-contract risks

- **Blocker: no root element.** The contract's root is `pathable-<slug>`,
  so `pathable-text-input`. No existing fixture has a top-level element with
  that class, so `createMarkupContract('text-input')` throws, and the class
  must also be in the styles class list (a public manifest class, since
  this page has no internal stylesheet). The draft wraps the three password
  fixtures in `<div class="pathable-text-input">`, which needs the
  maintainer to accept a new public class (it can also carry the toggle's
  layout). Alternatives, each needing a person's approval: let the contract
  take the root from the page (for example its `styles-class`,
  `pathable-input`, which would then check only the input and miss the
  toggle), or name a different root per page.
- **New public class `pathable-text-input__toggle`.** Needs maintainer
  acceptance before work starts (#1181, #1576), and must exist in the
  compiled CSS or the contract rejects it.
- **The React component's other markup inside the root.** Everything the
  password example renders inside `pathable-text-input` (a required marker,
  hint, error message, form group) must be classes that some text-input
  fixture holds. The draft example has none; a richer password example
  would need its classes in a fixture.
- **Attribute names:** `aria-pressed` and `aria-controls` are in the
  client-only fixtures, so they pass. `type`, `value`, `autocapitalize` and
  `spellcheck` are not contract-checked.
- **No `style` attribute** is needed.

## Check output

`node packages/behaviour-harness/check.mjs <feature>` from `/home/user/styles`
exited 1. It reported no lint error and no ambiguous step. Undefined steps
(17 lines, 7 distinct patterns): `field is masked`, `field is not masked`,
`button controls the field`, `I type … into the … field`,
`field has the value`, `focus is on the … field`,
`field is masked exactly when … button is not pressed`. The two target tags
are undeclared, as expected.

```text
text-input.feature:42: undefined step "the "Password" field is masked": it matches no registry entry
text-input.feature:44: undefined step "the "Show password" button controls the "Password" field": it matches no registry entry
text-input.feature:50: undefined step "the "Password" field is not masked": it matches no registry entry
text-input.feature:57: undefined step "the "Password" field is masked": it matches no registry entry
text-input.feature:62: undefined step "the "Password" field is not masked": it matches no registry entry
text-input.feature:65: undefined step "the "Password" field is masked": it matches no registry entry
text-input.feature:71: undefined step "the "Password" field is not masked": it matches no registry entry
text-input.feature:74: undefined step "the "Password" field is masked": it matches no registry entry
text-input.feature:79: undefined step "I type "Harbour-light-42" into the "Password" field": it matches no registry entry
text-input.feature:81: undefined step "the "Password" field has the value "Harbour-light-42"": it matches no registry entry
text-input.feature:82: undefined step "the "Password" field is not masked": it matches no registry entry
text-input.feature:84: undefined step "the "Password" field has the value "Harbour-light-42"": it matches no registry entry
text-input.feature:85: undefined step "the "Password" field is masked": it matches no registry entry
text-input.feature:90: undefined step "focus is on the "Password" field": it matches no registry entry
text-input.feature:94: undefined step "focus is on the "Password" field": it matches no registry entry
text-input.feature:102: undefined step "the "Show password" button controls the "Password" field": it matches no registry entry
text-input.feature:106: undefined step "the "Password" field is masked exactly when the "Show password" button is not pressed": it matches no registry entry
text-input.feature:1: @target:react-text-input names no declared target
text-input.feature:1: @target:react-text-input-controlled names no declared target
exit=1
```
