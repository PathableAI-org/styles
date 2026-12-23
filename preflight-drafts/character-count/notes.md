# Character count (#1183), draft notes

Approved by the maintainer on 2026-12-23 as recommended in the #1582 gap list.

## Summary

Character count becomes an interactive component, internal in styles and
public in React. Its defining behaviour: a field with a character limit shows
"N characters allowed" while empty, "N characters left" as the user types and
"N character(s) over limit" past the limit; the user may type past the limit
(nothing is truncated), and while over it the field is `aria-invalid="true"`
and the group, label and field take the error modifiers. A status region
(`role="status"`, named from the label) repeats the count for assistive
technology, assertively while over the limit, and may lag behind typing (USWDS debounces it by 1.2 s); the approved S15
waits for it. Before hydration the
server renders USWDS's no-JavaScript markup: a native `maxlength` and a
visible "You can enter up to 20 characters" message. The draft has 6
scenarios and 1 invariant over one example, `default`, and governs
`react-character-count` and `react-character-count-controlled` (the value is
the controllable state). It uses seven approved new steps: S1, S2, S3, S7
(both forms), S14 and S15.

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
- **The status region is checked for the text it comes to say** (S15),
  allowing but not requiring USWDS's 1.2 s debounce. The bound S15 waits for
  is in the step's meaning, not in the specification's wording.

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

All approved, with the wording of the #1582 gap list. A **field** is the one
`input` or `textarea` whose accessible name is exactly the given text.

| # | Pattern | Kind | Meaning | Walk action? |
| --- | --- | --- | --- | --- |
| S1 | `I type {string} into the {string} field` | action | The user moves focus to the field, places the caret at the end of its value and types the first text one key at a time. Shared with text input, input mask and validation. | No |
| S2 | `I clear the {string} field` | action | The user moves focus to the field, selects its whole value and deletes it with the keyboard, so the field fires an input event and is left empty. Shared with input mask and validation. | No |
| S3 | `the {string} field has the value {string}` | assertion | The field's current value (the `value` property) is exactly the second text. | n/a |
| S7 | `the {string} field is invalid` | assertion | The field has `aria-invalid="true"`. Shared with file input. | n/a |
| S7 | `the {string} field is not invalid` | assertion | The field has no `aria-invalid` attribute or has `aria-invalid="false"`. | n/a |
| S14 | `the text {string} is visible` | assertion | Exactly one element that is shown and not visually hidden has text content, with runs of whitespace collapsed to one space and trimmed, exactly equal to the given text, and none of its element children has that text. Shown means rendered with a non-empty box and not `visibility: hidden`; visually hidden means clipped to a box of at most 1 by 1 pixel (the `pathable-sr-only` technique). `aria-hidden` does not matter. Shared with input mask. | n/a |
| S15 | `the {string} live region comes to say {string}` | assertion | As `the {string} live region says {string}`, but it passes as soon as the region says that text at any moment within 2 seconds, polling, and fails with the region's last text when the time runs out. The bound is in the meaning only. Shared with validation. | n/a |

S15 does not make the existing `the {string} live region says {string}`
ambiguous: a Cucumber expression is anchored.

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
  on the React targets. The scenarios add up to about 2 s per S15 step when
  the implementation debounces (4 such steps), so about 1 minute. Roughly 3
  minutes per target job.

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

Re-run on 2026-12-23, read-only, from `/home/user/styles`.

With the approved steps (S1 to S24 and the `element` and `outside` parameter
types) added to an in-memory copy of the registry
(`scratchpad/tools/check-proposed.mjs`), only the expected undeclared-target
errors remain: no step is undefined or ambiguous.

```text
character-count.feature:1: @target:react-character-count names no declared target
character-count.feature:1: @target:react-character-count-controlled names no declared target
```

Against the current registry alone,
`node packages/behaviour-harness/check.mjs character-count.feature` reports 24
undefined steps (each one an approved new step) and 0 ambiguous:

```text
character-count.feature:42: undefined step "the text "20 characters allowed" is visible": it matches no registry entry
character-count.feature:45: undefined step "the "Preferred name" field is not invalid": it matches no registry entry
character-count.feature:49: undefined step "I type "Amara" into the "Preferred name" field": it matches no registry entry
character-count.feature:50: undefined step "the text "15 characters left" is visible": it matches no registry entry
character-count.feature:51: undefined step "the "Preferred name" live region comes to say "15 characters left"": it matches no registry entry
character-count.feature:52: undefined step "the "Preferred name" field is not invalid": it matches no registry entry
character-count.feature:56: undefined step "I type "Amara Okafor-Nwosu Jr" into the "Preferred name" field": it matches no registry entry
character-count.feature:57: undefined step "the "Preferred name" field has the value "Amara Okafor-Nwosu Jr"": it matches no registry entry
character-count.feature:58: undefined step "the text "1 character over limit" is visible": it matches no registry entry
character-count.feature:59: undefined step "the "Preferred name" field is invalid": it matches no registry entry
character-count.feature:60: undefined step "the "Preferred name" live region comes to say "Character limit exceeded. 1 character over limit"": it matches no registry entry
character-count.feature:65: undefined step "I type "Amara Okafor-Nwosu Jr" into the "Preferred name" field": it matches no registry entry
character-count.feature:66: undefined step "I clear the "Preferred name" field": it matches no registry entry
character-count.feature:67: undefined step "I type "Amara" into the "Preferred name" field": it matches no registry entry
character-count.feature:68: undefined step "the text "15 characters left" is visible": it matches no registry entry
character-count.feature:69: undefined step "the "Preferred name" field is not invalid": it matches no registry entry
character-count.feature:70: undefined step "the "Preferred name" live region comes to say "15 characters left"": it matches no registry entry
character-count.feature:75: undefined step "I type "Amara" into the "Preferred name" field": it matches no registry entry
character-count.feature:76: undefined step "I clear the "Preferred name" field": it matches no registry entry
character-count.feature:77: undefined step "the text "20 characters allowed" is visible": it matches no registry entry
character-count.feature:78: undefined step "the "Preferred name" live region comes to say "20 characters allowed"": it matches no registry entry
character-count.feature:82: undefined step "I type "Amara Okafor-Nwosu J" into the "Preferred name" field": it matches no registry entry
character-count.feature:83: undefined step "the text "0 characters left" is visible": it matches no registry entry
character-count.feature:84: undefined step "the "Preferred name" field is not invalid": it matches no registry entry
character-count.feature:1: @target:react-character-count names no declared target
character-count.feature:1: @target:react-character-count-controlled names no declared target
exit 1
```
