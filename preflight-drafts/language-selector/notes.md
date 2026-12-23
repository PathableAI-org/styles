# Language selector: draft behaviour specification notes (#1189)

Approved by the maintainer on 2026-12-23 as recommended in the #1582 gap list.

Draft only. Nothing here is in the repository. Files:
`language-selector.feature`, `fixtures/default.html`, `fixtures/open.html`,
`fixtures/two-languages.html`.

## Summary

For three or more languages, the selector is an APG disclosure: a "Languages"
button with `aria-expanded` and `aria-controls`, and a list of language links
that has `hidden` while closed. Each link is named in its own language
(`lang` on that name only) and then in English, and carries `hreflang`. The
specification covers: pointer, Enter and Space toggling; Tab into the list;
Escape from a link (closes and returns focus to the button) and from the
button; closing when focus moves past the last link or before the button;
and closing on a press outside. Its invariants are the accordion's three
panel invariants plus `focus is not lost`. For two languages the selector is a
single link with no behaviour, so no scenario names that fixture. It uses two
approved new steps: S13, `I press outside the {string} {outside}` (as the
panel form, shared with Header and Modal), and S10, `focus is on the {string}
{element}` (as the link form).

## Deviations from USWDS and the WAI-ARIA Authoring Practices

- **No focus trap.** USWDS creates a `FocusTrap` on the submenu but never calls
  `update(true)`, so it never traps; the APG disclosure has no trap. Reason:
  focus leaving the list is the cue to close it.
- **No arrow, Home or End keys.** The APG disclosure navigation example makes
  them optional, and USWDS has none. Reason: Tab and Shift+Tab reach every
  link. Adding them would bring the roving steps in.
- **The two-language selector is a link.** USWDS draws a `usa-button` with no
  behaviour. Reason: switching language is navigation, which a link with
  `hreflang` does without JavaScript. Styled as a button by the wrapper if
  wanted.
- **`lang` only on the native name.** USWDS sets `lang` (and `xml:lang`) on a
  span that also holds the English name. Reason: the English name would be
  read in the other language.
- **No outer `ul.usa-language__primary`.** USWDS wraps the single button in a
  one-item list. Reason: a list of one item that is not a list. The draft's
  root holds the button and the submenu directly.
- **Following a link is not specified.** USWDS closes an enclosing accordion
  on a link press. Reason: the link leaves the page, so no later state remains
  to observe.
- **The press outside closes the list,** as USWDS's body click handler does. It
  is specified with the approved S13. Not a deviation; listed here because no
  existing step could observe it.
- **The `usa-language--small` variant, the `role` option and `usa-focus`** are
  styling or test options, not behaviour. The header placement
  (`usa-language-selector--header`) is composition with the Header and is
  outside this specification.

## Fixture states

| State | File | Status | Client-only (#1576)? |
| --- | --- | --- | --- |
| default (closed) | `fixtures/default.html` | drafted | No |
| open | `fixtures/open.html` | drafted | No, if React has `defaultExpanded` (or `defaultOpen`); otherwise yes |
| two-languages | `fixtures/two-languages.html` | drafted | No (static) |

The `-controlled` target assumes `expanded` and `onExpandedChange`. If the lead
decides the open state is not a prop (a menu rarely renders open on the
server), `open.html` must be declared client-only on the page, and its React
example dropped. All three fixtures pass `html-validate` and Prettier
(repository configuration). No `style` attribute is needed.

## New steps

All approved, with the wording of the #1582 gap list; they are delivered by
the follow-up harness issue (a child of #1169) that this component waits for.

| # | Pattern | Kind | Meaning | Walk takes it? |
| --- | --- | --- | --- | --- |
| S10 | `focus is on the {string} {element}` | assertion | The focused element is the one link, field or heading (`element` = `link`, `field` or `heading`) whose accessible name is exactly the given text. Used here as the link form. Shared with In-page navigation, Header, Text input and File input. | n/a |
| S13 | `I press outside the {string} {outside}` | action | `outside` = `panel` or `dialog`. For `panel`: the user presses, with a pointer, a point in the viewport outside both the button whose accessible name is exactly the given text and the element that button names in `aria-controls`, the point nearest the viewport's top-left corner that neither box covers. Fails when no such point exists, or when the button or panel is missing or duplicated. Shared with Header and Modal. | No (approved: the press outside is scenario-only). |

## Walk

- **Alphabet at 1280 px:** `I press the "Languages" button` plus Enter,
  Space, Tab, Shift+Tab and, with W1 (approved), Escape: 6 actions. Enter or
  Space on the focused button opens the list, Tab moves into it, Tab past the
  last link leaves the page and closes it, and Escape closes it.
- **Narrow walk:** not needed. The behaviour does not change with width.
- **Covered only by scenarios:** the press outside (S13 is not a walk
  action).
- **Cost:** about 6 to 7 minutes per React target job, as the #1582 gap list
  estimates, inside the 20-minute soft budget.

## Markup-contract risks

- **The Popover API** (`popover` on the list) would show and hide without
  `hidden`. The contract does not check `popover`, but the invariant `every
  panel has hidden exactly when its button is collapsed` fails. Use `hidden`,
  as the fixtures do, or change the specification on purpose.
- **A focus-trap helper** that inserts sentinel elements with `data-*` or
  classes fails the contract. None is needed (see Deviations).
- **`aria-current` or `lang` on the current language:** if React marks the
  page's own language in the list, add a fixture that holds the attribute.
- **No root-less state:** the root `div.pathable-language-selector` is present
  in every state.
- **Pressing outside in the harness** lands on the harness `<main>` around the
  fixture, so the document-level listener must not depend on a
  Storybook-specific element.

## Check output

Re-run on 2026-12-23, read-only, from `/home/user/styles`.

With the approved steps (S1 to S24 and the `element` and `outside` parameter
types) added to an in-memory copy of the registry
(`scratchpad/tools/check-proposed.mjs`), only the expected undeclared-target
errors remain: no step is undefined or ambiguous.

```text
language-selector.feature:1: @target:react-language-selector names no declared target
language-selector.feature:1: @target:react-language-selector-controlled names no declared target
```

Against the current registry alone,
`node packages/behaviour-harness/check.mjs language-selector.feature` reports 4
undefined steps (each one an approved new step) and 0 ambiguous:

```text
language-selector.feature:55: undefined step "focus is on the "Español Spanish" link": it matches no registry entry
language-selector.feature:57: undefined step "focus is on the "Tiếng Việt Vietnamese" link": it matches no registry entry
language-selector.feature:91: undefined step "focus is on the "中文 Chinese" link": it matches no registry entry
language-selector.feature:104: undefined step "I press outside the "Languages" panel": it matches no registry entry
language-selector.feature:1: @target:react-language-selector names no declared target
language-selector.feature:1: @target:react-language-selector-controlled names no declared target
exit 1
```
