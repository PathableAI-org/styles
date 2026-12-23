# USWDS deviations: pagination

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-066: Pagination list wraps

- **Component:** pagination
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-pagination.scss
- **USWDS does:** Keeps the list on one row (`flex-flow: row nowrap`) and grows each item from 40em (`flex: 1 0 auto`).
- **PathAble changes:** The list wraps onto further rows with an 8 px row gap, and items do not grow.
- **Reason:** With 44 px touch targets a seven-item row is wider than a 375 px viewport, and at 200 % text wider than 768 px, so the page would scroll sideways. Growing items would stretch them across each wrapped row.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-pagination/src/styles/_usa-pagination.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-067: Pagination focus ring

- **Component:** pagination
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-pagination.scss
- **USWDS does:** Draws the link focus outline in the theme focus colour from its element styles.
- **PathAble changes:** The page buttons and arrow links draw a 4 px outline in `--pathable-surface-focus-ring`, falling back to Bright Blue Brooks; the pagination resets that variable to `initial` so the ring is drawn on its own white background.
- **Reason:** The package does not load USWDS element styles, so the ring is drawn here. A light ring set by a coloured surface behind the pagination would be 1.0:1 on the white background.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-pagination/src/styles/_usa-pagination.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-068: Pagination padding holds the focus ring

- **Component:** pagination
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-pagination.scss
- **USWDS does:** Sets no padding on the pagination and a 1rem top and bottom margin.
- **PathAble changes:** Top and bottom padding of 0.25rem, with the top and bottom margin each reduced by the same amount. At a viewport of 640 px or narrower, or on a coarse pointer, the bottom padding is 0.5rem and the bottom margin is reduced to match; the top is unchanged.
- **Reason:** The 4 px outline is drawn outside the controls and would sit on the surface behind the pagination, under 3:1 on a coloured one. Padding keeps it inside the white box; the reduced margin keeps the space taken the same.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-pagination/src/styles/_usa-pagination.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-069: Pagination overflow mark box sizing

- **Component:** pagination
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-pagination.scss
- **USWDS does:** Sizes the overflow item as a 2.5rem content box.
- **PathAble changes:** The overflow item is `box-sizing: border-box`.
- **Reason:** Its 8 px padding made it 56 px tall instead of the 40 px item height. Filed under target-size because the register requires a claim family: the overflow mark is not a target, and this is a layout fix, not a fix for a measured target-size failure.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-pagination/src/styles/_usa-pagination.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-070: Pagination touch targets

- **Component:** pagination
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-pagination.scss
- **USWDS does:** Leaves the page buttons and arrow links at the height their content gives them.
- **PathAble changes:** At 640 px or narrower, and on a coarse pointer, each button and link is `box-sizing: border-box` with a 2.75rem minimum width and height.
- **Reason:** Touch targets of at least 44 px are the PathAble guarantee for a small screen or a finger.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-pagination/src/styles/_usa-pagination.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-071: Pagination arrow icon size

- **Component:** pagination
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-pagination.scss
- **USWDS does:** Sizes the arrow icon with px-to-rem(18px), which rounds to 1.13rem (18.08 px).
- **PathAble changes:** The arrow icons are exactly 1.125rem (18 px) wide and tall.
- **Reason:** The page guarantees 18 px. Filed under non-text-contrast because the register requires a claim family: it is an exact-size choice, not a fix for a measured contrast failure.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-pagination/src/styles/_usa-pagination.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-072: Pagination arrow label stays on one line

- **Component:** pagination
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-pagination.scss
- **USWDS does:** Leaves `usa-pagination__link-text` unstyled, so the visible "Previous" or "Next" label wraps like any text.
- **PathAble changes:** `pathable-pagination__link-text` has `white-space: nowrap`, so the label stays on one line beside its arrow icon.
- **Reason:** Keeps the label on one line inside the 40 px item. Filed under text-resize because the register requires a claim family: it is a layout choice, not a fix for a measured text-resize failure. A longer translated label widens the item instead of wrapping, and the list wraps onto further rows (DEV-066).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-pagination/src/styles/_usa-pagination.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
