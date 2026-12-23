# USWDS deviations: breadcrumb

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-027: Breadcrumb focus ring colour

- **Component:** breadcrumb
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** Leaves the focus ring colour to the surface behind the trail.
- **PathAble changes:** The breadcrumb resets `--pathable-surface-focus-ring` to its initial value, so its links take the default ring colour.
- **Reason:** The outline is drawn on the breadcrumb's own white background, where a light surface ring would be 1.0:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-028: Breadcrumb truncate modifier wraps

- **Component:** breadcrumb
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** With `usa-breadcrumb--truncate`, keeps the trail on one line from 480px and cuts off what does not fit with an ellipsis (`white-space: nowrap`, `overflow: hidden`, `text-overflow: ellipsis`, inline items).
- **PathAble changes:** `pathable-breadcrumb--truncate` does not take those rules, so the trail wraps like the default trail. The class is kept, and its one rule, `overflow: visible` on the list, is the list's own value.
- **Reason:** The cut-off trail loses text at 200% text and under text spacing (WCAG 1.4.4 and 1.4.12). A trail that scrolled sideways instead could not be scrolled with a keyboard alone, because Chromium does not scroll a partly visible focused link into view and does not make a list of links a Tab stop (<https://github.com/PathableAI-org/styles/issues/1086>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-029: Breadcrumb link underline

- **Component:** breadcrumb
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** Underlines the span inside each link, not the link.
- **PathAble changes:** From 480px the link carries the underline and its span has none, so the text looks the same.
- **Reason:** It renders the same as USWDS. When the trail wraps, axe's link-in-text-block rule takes the links for links in running text and does not see an underline on the inner span, so the required contrast checks cannot decide the links without it. A person accepted this reason for #1086.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-030: Breadcrumb parent item is a block

- **Component:** breadcrumb
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** Leaves the parent item inline below 480px, around an inline-block link.
- **PathAble changes:** The parent item is `display: block` below 480px.
- **Reason:** It renders the same as USWDS. The link is taller than the item's line, so the item overlaps it and the required contrast checks cannot decide the link's contrast without it. A person accepted this reason for #1086.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-031: Breadcrumb focused item returns to the line

- **Component:** breadcrumb
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** Moves the other items off screen below 480px and leaves one with focus there.
- **PathAble changes:** An item that contains the focused link takes `position: static` below 480px.
- **Reason:** The focused link, and its focus indicator, must be visible.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-032: Breadcrumb focused item paints above the next line

- **Component:** breadcrumb
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** Paints each item in order, so the items on the next line of a wrapped trail paint over the focus outline of a link above them.
- **PathAble changes:** From 480px the item holding the focused link is `position: relative` with `z-index: 1`, and `left: auto` clears the off-screen offset USWDS gives every item.
- **Reason:** In forced colours the text backplate of the next line covered the bottom of the focus outline (<https://github.com/PathableAI-org/styles/issues/1086>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-033: Breadcrumb link focus outline

- **Component:** breadcrumb
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** Draws the link's focus outline from its element styles, which this package does not load.
- **PathAble changes:** The link draws the standard focus outline itself, in the breadcrumb's ring colour.
- **Reason:** Without it the links have no visible focus indicator.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-034: Breadcrumb separators and back arrow in forced colours

- **Component:** breadcrumb
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** Draws the separators and the back arrow as masks over a background colour, which forced colours replace with Canvas.
- **PathAble changes:** In forced colours the separators take CanvasText and the back arrow takes LinkText, with `forced-color-adjust: none`.
- **Reason:** The separators and the back arrow must stay visible in the user's palette, light or dark.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-115: Breadcrumb separator stays on its link's line

- **Component:** breadcrumb
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-breadcrumb.scss
- **USWDS does:** From 480px draws each separator as an inline-block after the link, preceded by the word space in the markup, so when a link's last line fills its item the separator wraps onto a line of its own.
- **PathAble changes:** From 480px each item but the current page is `position: relative` (with `left: auto`, clearing the narrow layout's off-screen offset) and takes an end padding of 0.2578125em plus the separator's 2ex width. Its separator is absolutely positioned at its place in the line, with a 0.2578125em start margin (the width of a word space in Nunito) standing in for the word space, which now collapses, and moves down by the half-leading beyond a 1.5 line height plus 0.3em, which puts it within a pixel of the USWDS height at 100% to 200% text in Nunito, at any line height. The stylesheet now draws that gap, so markup with no space before `</li>`, such as the `@pathableai/react` `Breadcrumb`, shows the same gap as the fixtures.
- **Reason:** At 200% text a separator alone on a line split it from the link it follows and made the trail's hierarchy unclear (<https://github.com/PathableAI-org/styles/issues/1212>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
