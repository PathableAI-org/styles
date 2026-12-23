# USWDS deviations: search

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-079: Search submit text hidden in place

- **Component:** search
- **Claim family:** name-role-state
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-search.scss
- **USWDS does:** Hides `usa-search__submit-text` with `display: none` below 480px, which removes the icon-only button's only accessible name.
- **PathAble changes:** `pathable-search__submit-text` is visually hidden in place, as `pathable-sr-only` does, below 480px, and shows as block text from 480px.
- **Reason:** The button keeps its accessible name at every width.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-search/src/styles/_usa-search.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-080: Search field and button flex sizing

- **Component:** search
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-search.scss
- **USWDS does:** Sets no flex basis on the search field and lets the submit button shrink at every width.
- **PathAble changes:** The field has `flex: 1 1 50%`, and below 480px the submit button has `flex-shrink: 0`.
- **Reason:** A long translated label wraps instead of squeezing the field, and the icon-only button keeps its 3rem width in a very narrow row.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-search/src/styles/_usa-search.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-081: Search touch-target height

- **Component:** search
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-search.scss
- **USWDS does:** Leaves the field and button at 2rem tall at every width and pointer.
- **PathAble changes:** At a viewport 639.84px wide or narrower, or on a coarse pointer, the field and button inside the search are at least 2.75rem tall.
- **Reason:** A target needs 44px. Only a height is set, so the small modifier's width floor is kept.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-search/src/styles/_usa-search.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-082: Search field right border

- **Component:** search
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-search.scss
- **USWDS does:** Sets `border-right: none` on the search field, so the field has no boundary on its right.
- **PathAble changes:** The field keeps a 1px right border in the pathable-input border colour (`base-dark`). Its right corners stay square. In forced colours a disabled or `aria-disabled` field keeps the 2 px `GrayText` border on its right, like the other three sides.
- **Reason:** A field boundary needs 3:1 against the page on every side that identifies it, and the field is visible on all four sides at rest, hovered and focused.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-search/src/styles/_usa-search.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-083: Search focus ring stacking

- **Component:** search
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-search.scss
- **USWDS does:** Leaves the field and the button in source order, so the later sibling covers the neighbour's focus outline.
- **PathAble changes:** Whichever has focus is `position: relative` with `z-index: 1`. At rest both stay in normal flow, unpositioned.
- **Reason:** The focus ring must be visible on every side of the focused control, with at least 3:1 contrast.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-search/src/styles/_usa-search.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-084: Search submit focus offset in forced colours

- **Component:** search
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-search.scss
- **USWDS does:** Sets `outline-offset: 0` on the focused submit button in forced colours, so the ring sits on the field's right border.
- **PathAble changes:** In forced colours, the focused submit button keeps a 0.25rem outline offset.
- **Reason:** The ring covered the field's right border, so the boundary was lost while the button had focus.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-search/src/styles/_usa-search.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-118: Search submit button ring beside a disabled field

- **Component:** search
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-search.scss
- **USWDS does:** Leaves the focused submit button's ring (2px, offset 0.25rem) to draw over whatever lies behind it, which on its left side is the disabled field's grey fill.
- **PathAble changes:** While the submit button is focused and the search field is disabled or `aria-disabled`, the field gets a white background strip along its right edge, as wide as the ring's offset plus twice its width (0.25rem + 4px, 8px), so the ring has white on both sides and the grey fill does not touch its outer edge. The ring's left side sits on white, and the field's own borders, including the 1px right border (DEV-082), are drawn over the strip. The ring's colour, width and offset are unchanged. The rule does not apply in forced colours, where the ring is drawn against system colours.
- **Reason:** The ring over the disabled fill measured about 1.8:1 and needs 3:1 on every side; over white it is 3.0:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-search/src/styles/_usa-search.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
