# Banner: draft behaviour specification notes (#1182)

Approved by the maintainer on 2026-12-23 as recommended in the #1582 gap list.

Draft only. Nothing here is in the repository. Files: `banner.feature`,
`fixtures/default.html`, `fixtures/expanded.html`.

## Summary

The banner is a single disclosure: one "Here’s how you know" button with
`aria-expanded` and `aria-controls`, and a guidance panel that has `hidden`
while collapsed. The specification covers pointer, Enter and Space toggling
with focus kept on the button, starting expanded, Tab reaching the button, the
same toggling at the 320 px width (where USWDS restyles the header as one large
button), and the accordion's three panel invariants plus `focus is not lost`.
Every step it uses is already in the registry, so the banner can run as soon
as its targets are declared. One choice is proposed for the lead: no
expanded modifier class (the styles key on `aria-expanded`, as the header's
drawer does). The fixtures keep placeholder PathAble wording in place of the
US-government wording; the final wording is an open item (see Open items).

## Deviations from USWDS and the WAI-ARIA Authoring Practices

- **No `pathable-banner__header--expanded` class.** USWDS's script toggles
  `usa-banner__header--expanded` on the header. Here the button's
  `aria-expanded` holds the state alone, and the wrapper SCSS uses
  `.pathable-banner__header:has(.pathable-banner__button[aria-expanded='true'])`
  (the pattern of DEV-132 in the header). Reason: a state then adds no class,
  so the client part writes one attribute and the markup contract has one
  thing to check. If the lead prefers to keep the class, add it to
  `expanded.html` and drop this deviation.
- **Can start expanded.** USWDS's `init` reads
  `button.getAttribute("usa-banner__header--expanded")`, an attribute no
  markup sets, so it always starts collapsed. Here the initial state comes from
  `defaultExpanded`/`expanded` (the expanded fixture). Reason: a consistent
  state API across the interactive components (#1169).
- **Not built on the accordion.** USWDS wraps the banner in `usa-accordion` and
  uses the accordion's toggle. Here it is one disclosure. Reason: no accordion
  rule (single-open, several sections) applies to one button, and the
  `pathable-accordion` classes would put a second component's root inside the
  banner.
- **Escape does not collapse.** Neither the APG disclosure pattern nor USWDS
  asks for it. Reason: the panel sits in the page flow and is not a popup.
- **No flag image and no layout-grid classes.** USWDS shows the US flag and
  lays the banner out with `grid-col-*`, `grid-row` and `usa-media-block`. The
  draft uses element classes (`__header-text-group`, `__guidance`, `__icon`,
  `__guidance-text`) and sprite icons (`verified`, `lock`). Reason: the flag is
  US-government branding, and the header's wrapper already avoids USWDS grid
  classes it does not ship (DEV-131). This is styling, not behaviour; the
  styles work decides it.
- APG Disclosure otherwise matches: button role, `aria-expanded`,
  `aria-controls`, Enter and Space.

## Fixture states

| State | File | Status | Client-only (#1576)? |
| --- | --- | --- | --- |
| default (collapsed) | `fixtures/default.html` | drafted | No |
| expanded | `fixtures/expanded.html` | drafted | No: `defaultExpanded` can produce it on the server |

No state is client-only, as long as React exposes the expanded state as a prop
(`defaultExpanded`, `expanded` and `onExpandedChange`). Both fixtures pass
`html-validate` with `fixtures/.htmlvalidate.json` and the repository's
Prettier configuration (checked from the scratchpad, read-only). Neither has a
`style` attribute, and the banner needs none.

## New steps

None. Every step is in the current registry. If the banner's guidance ever
held a link, it would use the approved S10, `focus is on the {string}
{element}` (as `focus is on the "…" link`); it does not.

## Open items

- **The banner's final wording is not decided.** The fixtures keep the
  placeholder wording ("An official website of PathAble", `pathable.ai`).
  Ask the maintainer what PathAble's banner says before the Banner pull
  request (#1182) is opened.

## Walk

- **Alphabet at 1280 px:** `I press the "Here’s how you know" button` plus
  Enter, Space, Tab and Shift+Tab: 5 actions. No new action is needed. Tab then
  Enter and Tab then Space reach the keyboard toggles.
- **Narrow walk:** not needed. The behaviour at 320 px is the same toggle, and
  the narrow scenario covers it.
- **Covered only by scenarios:** the narrow-width toggle, and starting
  expanded (the walk also starts from `expanded`).
- **Cost:** 5 + 25 + 125 = 155 sequences per example, 310 for the two examples.
  At the accordion's measured React rate (399 sequences take 4 to 6 minutes,
  about 0.6 to 0.9 s each) that is about 3 to 5 minutes, plus 6 scenarios:
  about 5 minutes per target job, well inside the 20-minute soft budget.

## Markup-contract risks

- **State classes:** if the implementation ports USWDS and adds
  `pathable-banner__header--expanded`, the contract fails unless
  `expanded.html` holds the class. Decide before building (see Deviations).
- **Content:** the PathAble wording ("An official website of PathAble",
  `pathable.ai`) is a placeholder. USWDS's banner is a US-government trust
  mark. See Open items: it blocks the fixtures' text, not the behaviour.
- **`aria-hidden` text group:** the visible "An official website…" text is
  `aria-hidden`, as in USWDS, and the section's `aria-label` names the
  landmark. ARIA rule 1 forbids an `aria-label` that replaces visible text.
  Here the label names the region, which is USWDS's pattern, but review it.
  The alternative is `aria-labelledby` on the header text, with the
  `aria-hidden` removed.
- **No root-less state:** every state keeps the `<section class="pathable-banner">`
  root.
- Panels use `hidden` (the invariants require it), so a popover- or
  CSS-only implementation would fail `every panel has hidden exactly when its
  button is collapsed`.

## Check output

Re-run on 2026-12-23, read-only, from `/home/user/styles`.

With the approved steps (S1 to S24 and the `element` and `outside` parameter
types) added to an in-memory copy of the registry
(`scratchpad/tools/check-proposed.mjs`), only the expected undeclared-target
errors remain: no step is undefined or ambiguous.

```text
banner.feature:1: @target:react-banner names no declared target
banner.feature:1: @target:react-banner-controlled names no declared target
```

Against the current registry alone,
`node packages/behaviour-harness/check.mjs banner.feature` reports no
undefined or ambiguous step:

```text
banner.feature:1: @target:react-banner names no declared target
banner.feature:1: @target:react-banner-controlled names no declared target
exit 1
```
