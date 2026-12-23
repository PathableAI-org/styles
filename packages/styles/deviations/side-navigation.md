# USWDS deviations: side-navigation

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-106: Side navigation current bar

- **Component:** side-navigation
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-sidenav.scss
- **USWDS does:** Draws the current-page bar in a darker colour, 4px in from the left below 40em, and hides it on a current link in a nested list.
- **PathAble changes:** The bar is a 0.25rem solid left border, in the theme link colour, on the bar's own zero-width, transparent-background box at the left edge of the current link, at every width and nesting level.
- **Reason:** The page guarantees the bar in the link text colour at every width and level, so the bar and the text read as one mark and a current link in a nested list is marked.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-sidenav/src/styles/_usa-sidenav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-107: Side navigation focus ring

- **Component:** side-navigation
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-sidenav.scss
- **USWDS does:** Leaves the browser default outline on a focused link.
- **PathAble changes:** A link focused with the keyboard has a 2px solid outline in `--pathable-surface-focus-ring`, falling back to the PathAble ink colour, with no offset.
- **Reason:** The default outline is not the design-system ring and is not guaranteed to be visible on every link, current or not. The theme focus ring colour is about 2.6:1 on the 1 px item dividers the ring crosses, so the ring is ink.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-sidenav/src/styles/_usa-sidenav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-108: Side navigation focus ring in forced colours

- **Component:** side-navigation
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-sidenav.scss
- **USWDS does:** Leaves the browser default outline on a focused link.
- **PathAble changes:** In forced colours the focus ring of a link is `SelectedItem`, not the `Highlight` the other PathAble rings use there.
- **Reason:** The ring must use a palette colour that forced colours keep. Forced colours draw the 1 px item dividers in `CanvasText`, and the ring's top and bottom sit on them. Chromium's light palette gives `Highlight` as a translucent dark navy, about 1.1:1 against the black divider, so those sides were lost. `SelectedItem` is an opaque blue there, about 3.8:1 on the divider and 4.6:1 on Canvas. On some Windows contrast themes `SelectedItem` is the same colour as `Highlight`.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-sidenav/src/styles/_usa-sidenav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-109: Side navigation current bar in forced colours

- **Component:** side-navigation
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-sidenav.scss
- **USWDS does:** Draws the bar with a background colour, which forced colours replace with Canvas, so the bar is not drawn.
- **PathAble changes:** The bar is drawn with a border (DEV-106), not a background colour, so forced colours keep it in a system colour with no `forced-color-adjust: none` and no forced-colours rule.
- **Reason:** The current page must still be marked by more than text weight, as the page guarantees the bar. The technique is the one for solid bars that mark a state in `packages/styles/AGENTS.md`, "Forced Colours".
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-sidenav/src/styles/_usa-sidenav.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
