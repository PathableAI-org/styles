# Header: draft behaviour specification notes (#1193)

Approved by the maintainer on 2026-12-23 as recommended in the #1582 gap list.

Draft only. Nothing here is in the repository. Files: `header.feature`,
`fixtures/two-submenus.html` (new). The specification also uses the existing
`fixtures/header/basic.html` and `megamenu.html`. The target may also declare
`extended.html`, `submenu-open.html` and `mobile-menu-open.html` as examples
(see Walk).

## Summary

The header has two behaviours. At every width, the primary navigation's
submenu and megamenu toggles are APG disclosure buttons (`aria-expanded`,
`aria-controls`, a panel with `hidden`). Only one submenu is open at a time. A
submenu closes on Escape (focus returns to its toggle), when focus leaves the
primary navigation, and on a press outside. At the narrow width, the "Menu"
button opens the navigation as a drawer: focus moves to "Close menu", Tab and
Shift+Tab wrap inside the "Primary navigation" landmark, and the close button,
Escape (after any open submenu) and a press outside close it, returning focus
to "Menu". The specification has 8 default-width scenarios, 5 narrow-width
scenarios and 6 invariants. It uses four approved new steps: S13 (`I press
outside the {string} {outside}`, as the panel form), S10 (`focus is on the
{string} {element}`, as the link form) and the two per-panel invariants of
S24. The general panel invariants cannot be used: at
1280 px the drawer's nav is visible while "Menu" has
`aria-expanded="false"`, and the nav never takes `hidden`. One new fixture,
`two-submenus`, is drafted so that "one submenu at a time" can be observed.
The existing fixtures have only one toggle.

## Deviations from USWDS and the WAI-ARIA Authoring Practices

- **The drawer is not a dialog** (approved). The APG's modal dialog contains focus and
  closes on Escape. The drawer does both but keeps its `nav` landmark, with no
  `role="dialog"` or `aria-modal`, as in USWDS. Reason: the navigation reads
  the same at every width, and no fixture holds a dialog role, so adding one
  would also need a new fixture state.
- **Escape closes the innermost part only.** In USWDS, an Escape inside an open
  submenu in the drawer runs both the nav's handler (closes the submenu) and
  the focus trap's handler (closes the drawer). Reason: closing both leaves
  the keyboard user outside the menu they were in.
- **No `is-visible` and no `usa-js-mobile-nav--active`.** The menu button's
  `aria-expanded` holds the drawer state, and the styles already key on it
  (DEV-132).
- **The page behind the drawer is made `inert`, not `aria-hidden` with
  `data-nav-hidden`** on every element outside the header. Reason: native
  first (#1169). `inert` also removes the elements from the tab order. No step
  observes the outside page, and the page's "The consumer owns" currently
  gives it to the consumer. The React page must say which side owns it.
- **No arrow, Home or End keys.** These are optional in the APG disclosure
  navigation example, and USWDS has none.
- **Following a link is not specified.** USWDS closes the drawer and any
  submenu on a link press. The fixture links leave the page. In a client-side
  router they would not, so the React page should still state the rule.
- **No resize scenario.** USWDS closes the drawer when the close button stops
  being shown on resize. No step resizes a rendered page.
- **At 1280 px "Menu" and "Close menu" are not rendered** (`display: none`), so
  no scenario names them at that width, and `getByRole` would not find them.
- **No body scroll lock and no Safari padding hack** in the specification. That
  is viewport behaviour on `body`, outside the root.

## Fixture states

| State | File | Status | Used by the spec | Client-only (#1576)? |
| --- | --- | --- | --- | --- |
| basic (all closed) | `fixtures/header/basic.html` | existing | yes (default and narrow) | No |
| extended | `fixtures/header/extended.html` | existing | walk example only (optional) | No |
| megamenu (menu and megamenu open) | `fixtures/header/megamenu.html` | existing | yes | No, if React takes a default open submenu as a prop; otherwise yes |
| submenu-open (menu and submenu open) | `fixtures/header/submenu-open.html` | existing | holds the "drawer open + submenu open" state of the narrow Escape scenario | As megamenu |
| mobile-menu-open (drawer open) | `fixtures/header/mobile-menu-open.html` | existing | holds the "drawer open" state of the narrow scenarios | No, if React has `defaultMenuOpen` (or similar); otherwise yes |
| two-submenus (two closed submenus) | `fixtures/two-submenus.html` | **drafted** | yes | No |

- **Decision for the lead:** which header states are props. The
  `-controlled` target assumes at least one controllable state. Exposing both
  the open submenu (`defaultOpenSubmenu`, `openSubmenu` and
  `onOpenSubmenuChange`) and the drawer (`defaultMenuOpen`, `menuOpen` and
  `onMenuOpenChange`) keeps every existing fixture server-reachable, with a JSX
  example beside each. If either is client-only, the fixtures that show it
  (`megamenu` and `submenu-open`, or `mobile-menu-open`, `submenu-open` and
  `megamenu`, since all three have "Menu" expanded) must be declared
  client-only on the page, and lose their React examples.
- `two-submenus.html` is `basic.html` with "Assessments" turned into a second
  toggle and submenu (Intake assessment, Mobility review, Care plan review).
  It passes `html-validate` and Prettier with the repository's configuration.
  The page needs no new class for it.
- No `style` attribute is needed. A body scroll lock, if React adds one, is on
  `body`, outside the root.

## New steps

All approved, with the wording of the #1582 gap list; they are delivered by
the follow-up harness issue (a child of #1169) that this component waits for.

| # | Pattern | Kind | Meaning | Walk takes it? |
| --- | --- | --- | --- | --- |
| S10 | `focus is on the {string} {element}` | assertion | The focused element is the one link, field or heading (`element` = `link`, `field` or `heading`) whose accessible name is exactly the given text. Used here as the link form. Shared with In-page navigation, Language selector, Text input and File input. | n/a |
| S13 | `I press outside the {string} {outside}` | action | `outside` = `panel` or `dialog`. For `panel`: the user presses, with a pointer, a point in the viewport outside both the button whose accessible name is exactly the given text and the element it names in `aria-controls`: the point nearest the viewport's top-left corner that neither box covers. Shared with Language selector and Modal. For the drawer it lands on the overlay, which is inside the header root. | No (approved: the press outside is scenario-only). |
| S24 | `the {string} panel is visible exactly when its button is expanded` | assertion | The button whose accessible name is exactly the given text has `aria-expanded="true"` and the element it names in `aria-controls` is visible, or it has another value and that element is not visible. The single-button form of the `every panel…` invariant, for components where some other `aria-expanded` button's panel is shown by layout. | n/a (invariant) |
| S24 | `the {string} panel has hidden exactly when its button is collapsed` | assertion | The element that the button with exactly the given accessible name names in `aria-controls` has the `hidden` attribute when that button's `aria-expanded` is not `"true"`, and does not have it when it is `"true"`. | n/a (invariant) |

## Walk

- **Alphabet at 1280 px:** "Menu" and "Close menu" are `display: none`, so
  they are ignored nodes in the accessibility tree and not in the alphabet. The
  close button also has no `aria-expanded`. With W1 (approved), Escape joins
  the alphabet. So the alphabet is each submenu toggle plus the five keys: 6
  actions for basic, extended and megamenu, and 7 for two-submenus.
- **Examples:** four, basic, extended, megamenu and two-submenus (approved).
  `submenu-open` and `mobile-menu-open` stay fixtures for the drawer
  scenarios.
- **Narrow walk (320 px), W4 (approved):** the drawer's focus containment and
  Escape are its defining behaviour. The feature names an example `at a
  narrow viewport`, so that example is also walked at 320 px; the alphabet is
  recomputed after each step, so "Close menu" and the toggles inside the
  drawer join once shown, and invariants may apply at the narrow width.
- **Covered only by scenarios:** the press outside (S13 is not a walk
  action), focus moving to "Close menu" and back to "Menu", and focus wrap
  beyond length 3.
- **Cost:** about 10 to 13 minutes for the default walk plus 4 to 6 minutes
  for the narrow walk per React target job, so the header runs in **2
  shards** (approved).

## Markup-contract risks

- **A dialog role or `aria-modal` on the open drawer**, or a `<dialog>` wrapper,
  fails the contract: no fixture holds them. See Deviations.
- **Focus-trap sentinels** (extra focusable elements with `data-*` or classes,
  as focus-trap libraries insert) fail the contract. Trap by keydown on the nav
  and `inert` on the outside page instead.
- **`is-visible` on the overlay or nav**, a USWDS port, fails. The styles do not
  need it.
- **The overlay is inside the root.** It is `pathable-header__overlay`, so a
  press on it is inside the component. Nothing is outside the root except the
  page made `inert` and any body scroll lock. Neither is checked by the
  contract, and neither is observed by a step.
- **`inert` on the header's own navbar** while the drawer is open is not a
  checked attribute, so it passes the contract.
- **`megamenu` and `submenu-open` at 1280 px** have "Menu" with
  `aria-expanded="true"` while the menu button is not rendered. The React
  implementation must allow that state (or reset it at wide widths, which would
  then differ from the fixture at hydration).
- **The general panel invariants** (`every panel is visible exactly when its
  button is expanded`, `every panel has hidden exactly when its button is
  collapsed`) fail on every header example at 1280 px because of the drawer
  nav. This is why the per-panel steps (S24) are used.

## Check output

Re-run on 2026-12-23, read-only, from `/home/user/styles`.

With the approved steps (S1 to S24 and the `element` and `outside` parameter
types) added to an in-memory copy of the registry
(`scratchpad/tools/check-proposed.mjs`), only the expected undeclared-target
errors remain: no step is undefined or ambiguous.

```text
header.feature:1: @target:react-header names no declared target
header.feature:1: @target:react-header-controlled names no declared target
```

Against the current registry alone,
`node packages/behaviour-harness/check.mjs header.feature` reports 12
undefined steps (each one an approved new step) and 0 ambiguous:

```text
header.feature:68: undefined step "focus is on the "Care team roster" link": it matches no registry entry
header.feature:102: undefined step "focus is on the "PathAble Care" link": it matches no registry entry
header.feature:109: undefined step "I press outside the "Care team" panel": it matches no registry entry
header.feature:164: undefined step "I press outside the "Menu" panel": it matches no registry entry
header.feature:176: undefined step "the "Care team" panel is visible exactly when its button is expanded": it matches no registry entry
header.feature:177: undefined step "the "Care team" panel has hidden exactly when its button is collapsed": it matches no registry entry
header.feature:182: undefined step "the "Care team" panel is visible exactly when its button is expanded": it matches no registry entry
header.feature:183: undefined step "the "Care team" panel has hidden exactly when its button is collapsed": it matches no registry entry
header.feature:188: undefined step "the "Care team" panel is visible exactly when its button is expanded": it matches no registry entry
header.feature:189: undefined step "the "Care team" panel has hidden exactly when its button is collapsed": it matches no registry entry
header.feature:190: undefined step "the "Assessments" panel is visible exactly when its button is expanded": it matches no registry entry
header.feature:191: undefined step "the "Assessments" panel has hidden exactly when its button is collapsed": it matches no registry entry
header.feature:1: @target:react-header names no declared target
header.feature:1: @target:react-header-controlled names no declared target
exit 1
```
