# Character count (#1183), draft notes

## Summary

Character count becomes an interactive component, internal in styles and
public in React. Its defining behaviour: a field with a character limit shows
"N characters allowed" while empty, "N characters left" as the user types and
"N character(s) over limit" past the limit; the user may type past the limit
(nothing is truncated), and while over it the field is `aria-invalid="true"`
and the group, label and field take the error modifiers. A status region
(`role="status"`, named from the label) repeats the count for assistive
technology, assertively while over the limit, and may lag up to about two
seconds behind typing (USWDS debounces it by 1.2 s). Before hydration the
server renders USWDS's no-JavaScript markup: a native `maxlength` and a
visible "You can enter up to 20 characters" message. The draft has 6
scenarios and 1 invariant over one example, `default`, and governs
`react-character-count` and `react-character-count-controlled` (the value is
the controllable state). It needs 7 new steps, one of which carries a timing
bound that needs a decision.

## Deviations from USWDS and the WAI-ARIA Authoring Practices

The APG has no character-count pattern; the deviations are from USWDS and are
recorded in the feature:

- **The status role is present from the first client render**, where USWDS
  inserts a bare element and adds `aria-live` 100 ms later to stop iOS
  VoiceOver reading it on load. The delay is timing, and announcements are
  out of scope (#1169). Risk to flag: the iOS behaviour USWDS works around is
  real; the React implementation may still defer the region's text or
  insertion, which this specification allows.
- **The status region is named through `aria-labelledby` the label**, where
  USWDS leaves it unnamed. The live-region steps find a region by role and
  accessible name, and a name distinguishes several counts on one page.
- **`aria-invalid="true"` instead of `setCustomValidity`.** DOM state with
  no timing; it does not block native form submission, which stays the
  consumer's call. Alternative: also call `setCustomValidity` (native API
  first), which the specification would neither require nor forbid.
- **The status region's text is checked "within 2 seconds"**, allowing but
  not requiring USWDS's 1.2 s debounce. This is the one timing bound in the
  draft; see the new step below.

Not deviations: going over the limit is allowed and not truncated (as
USWDS, which removes `maxlength` on enhancement), and the messages use
USWDS's wording, including "Character limit exceeded." before the count
while over the limit.

## Fixture states

| State        | Reached by                      | Client-only (#1576) | Notes                                                                                                                                                                                                                                                       |
| ------------ | ------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default`    | server render, before hydration | no                  | Native `maxlength="20"`, visible limit message, no status. The example's fixture and React example; pre-hydration parity compares it.                                                                                                                      |
| `counting`   | hydration                       | **yes**             | `maxlength` removed, message gains `pathable-sr-only`, visible status (`aria-hidden="true"`) and the named status region both say "20 characters allowed". Start state of the walk and every scenario.                                                   |
| `over-limit` | typing past the limit           | **yes**             | Error modifiers on group, label and field, `aria-invalid="true"`, `pathable-character-count__status--invalid`, status region `aria-live="assertive"`.                                                                                                      |

Not drafted, but the page will want them (they are not needed by the
specification): a `textarea` fixture (USWDS's second example) and disabled
or `aria-disabled` fixtures. They would each be server states with React
examples. Each hydrated variant of them is structurally the same as
`counting`; whether #1576 requires a client-only fixture per hydrated
variant or one per distinct markup shape is a question for the maintainer.

Open question: a React `defaultValue` longer than the limit. The draft
assumes the server still renders `default`'s shape (native `maxlength`, no
error) and the over-limit state appears only after hydration, so
`over-limit` stays client-only. If the server should render the error for
such a value, `over-limit` becomes a prop-produced server state with its own
React example.

All drafted fixtures pass html-validate and Prettier.

## New steps

Shared with the other drafts: `I type {string} into the {string} field`,
`the {string} field has the value {string}` (see
`text-input/notes.md` for "field" and both meanings). New here:

| Pattern                                                          | Kind      | Meaning                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Walk action? |
| ---------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `I clear the {string} field`                                     | action    | The user moves focus to the field whose accessible name is exactly the given text, selects its whole value and deletes it with the keyboard, so the field fires an input event and is left empty. Shared with input mask and validation.                                                                                                                                                                                                                                                         | No           |
| `the {string} field is invalid`                                  | assertion | The field whose accessible name is exactly the given text has `aria-invalid="true"`.                                                                                                                                                                                                                                                                                                                                                                                                              | n/a          |
| `the {string} field is not invalid`                              | assertion | The field whose accessible name is exactly the given text has no `aria-invalid` attribute or has `aria-invalid="false"`.                                                                                                                                                                                                                                                                                                                                                                         | n/a          |
| `the text {string} is visible`                                   | assertion | Exactly one element that is shown and not visually hidden has text content, with runs of whitespace collapsed to one space and trimmed, exactly equal to the given text, and none of its element children has that text. Shown means rendered with a non-empty box and not `visibility: hidden`; visually hidden means clipped to a box of at most 1 by 1 pixel (the `pathable-sr-only` technique). `aria-hidden` does not matter: this observes what is drawn, not the accessibility tree. Shared with input mask. | n/a          |
| `the {string} live region says {string} within {int} second(s)`  | assertion | As `the {string} live region says {string}`, but it passes as soon as the region says that text at any moment within the given number of seconds, polling, and fails with the region's last text when the time runs out. Shared with validation.                                                                                                                                                                                                                                                | n/a          |

Checked: the last pattern does not make the existing
`the {string} live region says {string}` ambiguous (the check reported no
ambiguity), because a Cucumber expression is anchored and `{string}` matches
only a quoted string.

Decision for the maintainer: the bound (2 s) is timing in the step
vocabulary, which #1169 asks to avoid "where possible". The alternative is to
require the region to update on the same input event (no debounce), recorded
as a deviation from USWDS, at the cost of a screen reader possibly being
interrupted on every keystroke.

`the {string} field is invalid`, `the {string} field is not invalid` and
`focus is on the {string} field` are worded as in the file-input draft
(`drafts/file-input/file-input.feature`), so one entry serves both.

Existing steps reused: `the {example} example`,
`the {string} live region says {string}`,
`the {string} live region is {politeness}`, `focus is not lost`.

## Walk

- **Alphabet:** no button has `aria-expanded` or `aria-pressed`, so only
  Enter, Space, Tab and Shift+Tab: 4 actions. No new walk action is needed.
- **Narrow width:** not needed.
- **Reached by the walk:** Tab into the field, then Space types spaces, so
  the walk does reach a few "N characters left" states, but never the
  over-limit state (at most 3 characters against a limit of 20).
- **Covered only by scenarios:** every typed state, going over and coming
  back under the limit, clearing.
- **Invariant gap:** only `focus is not lost`. A stronger invariant (for
  example "the field is invalid exactly when its value is longer than 20
  characters") would need a new step and could never fail in the walk,
  since the walk cannot reach the limit; the draft leaves it out.
- **Cost:** 4 + 16 + 64 = 84 sequences, one example: about 1 to 1.5 minutes
  on the React targets. The scenarios add up to about 2 s per
  `within 2 seconds` step when the implementation debounces (6 such steps),
  so about 1 to 1.5 minutes. Roughly 3 minutes per target job.

## Markup-contract risks

- **Hook-only classes.** The contract accepts a class only if it is both in
  the fixtures and in the styles class list (manifest module classes, the
  component's `dist/internal/character-count.css`, or the utilities). USWDS
  styles only `__status` (and `--invalid`); `pathable-character-count`,
  `__field`, `__message` and `__sr-status` are JavaScript hooks in USWDS
  with no rule. Either the internal stylesheet gives each a rule, or the
  fixtures and the React component drop them. The root
  `pathable-character-count` must survive in the internal CSS regardless.
- **Classes from other modules** (`pathable-form-group`, `--error`,
  `pathable-label--error`, `pathable-input--error`, `pathable-hint`,
  `pathable-sr-only`) are manifest classes and in the drafted fixtures, so
  they pass.
- **Attribute names** the hydrated states add: `aria-invalid`, `aria-live`,
  `aria-hidden`, `aria-labelledby`, `role`; all are in the client-only
  fixtures. USWDS also adds `data-maxlength`, `data-enhanced` and
  `data-character-count-over-limit`; the React component must not, as no
  fixture holds them (a `data-*` name outside the fixtures fails).
- **No `style` attribute** is needed.

## Check output

`node packages/behaviour-harness/check.mjs <feature>` exited 1. No lint
error and no ambiguous step. Undefined steps (24 lines, 7 distinct patterns):
`the text … is visible`, `field is not invalid`, `field is invalid`,
`I type … into the … field`, `I clear the … field`, `field has the value`,
`live region says … within 2 seconds`. The two target tags are undeclared, as
expected.

```text
character-count.feature:41: undefined step "the text "20 characters allowed" is visible": it matches no registry entry
character-count.feature:44: undefined step "the "Preferred name" field is not invalid": it matches no registry entry
character-count.feature:48: undefined step "I type "Amara" into the "Preferred name" field": it matches no registry entry
character-count.feature:49: undefined step "the text "15 characters left" is visible": it matches no registry entry
character-count.feature:50: undefined step "the "Preferred name" live region says "15 characters left" within 2 seconds": it matches no registry entry
character-count.feature:51: undefined step "the "Preferred name" field is not invalid": it matches no registry entry
character-count.feature:55: undefined step "I type "Amara Okafor-Nwosu Jr" into the "Preferred name" field": it matches no registry entry
character-count.feature:56: undefined step "the "Preferred name" field has the value "Amara Okafor-Nwosu Jr"": it matches no registry entry
character-count.feature:57: undefined step "the text "1 character over limit" is visible": it matches no registry entry
character-count.feature:58: undefined step "the "Preferred name" field is invalid": it matches no registry entry
character-count.feature:59: undefined step "the "Preferred name" live region says "Character limit exceeded. 1 character over limit" within 2 seconds": it matches no registry entry
character-count.feature:64: undefined step "I type "Amara Okafor-Nwosu Jr" into the "Preferred name" field": it matches no registry entry
character-count.feature:65: undefined step "I clear the "Preferred name" field": it matches no registry entry
character-count.feature:66: undefined step "I type "Amara" into the "Preferred name" field": it matches no registry entry
character-count.feature:67: undefined step "the text "15 characters left" is visible": it matches no registry entry
character-count.feature:68: undefined step "the "Preferred name" field is not invalid": it matches no registry entry
character-count.feature:69: undefined step "the "Preferred name" live region says "15 characters left" within 2 seconds": it matches no registry entry
character-count.feature:74: undefined step "I type "Amara" into the "Preferred name" field": it matches no registry entry
character-count.feature:75: undefined step "I clear the "Preferred name" field": it matches no registry entry
character-count.feature:76: undefined step "the text "20 characters allowed" is visible": it matches no registry entry
character-count.feature:77: undefined step "the "Preferred name" live region says "20 characters allowed" within 2 seconds": it matches no registry entry
character-count.feature:81: undefined step "I type "Amara Okafor-Nwosu J" into the "Preferred name" field": it matches no registry entry
character-count.feature:82: undefined step "the text "0 characters left" is visible": it matches no registry entry
character-count.feature:83: undefined step "the "Preferred name" field is not invalid": it matches no registry entry
character-count.feature:1: @target:react-character-count names no declared target
character-count.feature:1: @target:react-character-count-controlled names no declared target
exit=1
```
