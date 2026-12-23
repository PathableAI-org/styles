# USWDS deviations: select

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-093: Select focus ring

- **Component:** select
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-select.scss
- **USWDS does:** Draws the select's focus outline only from its element styles (uswds-elements): a 4 px solid outline at no offset in the theme focus colour, on `:focus` of a select that is not disabled.
- **PathAble changes:** The select takes the shared PathAble focus ring: on `:focus-visible` and `:focus-within`, a 2 px solid outline at a 2 px offset in the surface focus ring colour (`--pathable-surface-focus-ring`, falling back to `--pathable-color-focus-ring`), `Highlight` in forced colours.
- **Reason:** The package does not load USWDS element styles, so without this the select would show only the browser's own focus ring. The shared ring is the focus indicator every other PathAble control shows, and it takes the ring colour of the surface it is drawn on.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-select/src/styles/_usa-select.scss` and `packages/uswds-elements/src/styles/_focus.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-094: Select value wraps and the select grows

- **Component:** select
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-select.scss
- **USWDS does:** Fixes the select at 2.5rem high (`units(5)`) with 0.5rem of padding, where the browser keeps the selected value on one line, so a long value at a larger text size is cut off behind the arrow. In the error state the 0.25rem border is drawn inside that fixed height.
- **PathAble changes:** Outside forced colours, a select without `multiple` has `height: auto`, a 2.5rem minimum height, `white-space: normal` and block padding sized so a one-line select is exactly 2.5rem high (at least 0.25rem). With `pathable-input--error`, the block padding is sized for the 0.25rem error border on both sides, so a one-line error select is 2.5rem high too. A multiple select and a select in forced colours keep the USWDS sizing.
- **Reason:** At 200 % text on a narrow viewport, the selected value must stay readable: it wraps and the select grows instead of clipping the text (WCAG 1.4.4). A multiple select already sizes itself to its list, and in forced colours the select is drawn natively and ignores the wrapping.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-select/src/styles/_usa-select.scss` and `%block-input-styles` in `packages/uswds-core/src/styles/placeholders/_forms.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-095: Select arrow drawn with ::picker-icon

- **Component:** select
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-select.scss
- **USWDS does:** Sets `appearance: none` and draws the `unfold_more` arrow as a 1.25rem background image, 0.5rem from the right edge and centred vertically.
- **PathAble changes:** In browsers that support `appearance: base-select`, a select without `multiple`, outside forced colours, has `appearance: base-select`, no background image, `display: flex` with its value centred vertically and `position: relative`. Its `::picker-icon` draws the same icon as a black mask, 1.25rem square, 0.5rem from the right edge and centred vertically. The 2rem right padding stays, so the value wraps clear of the icon. Other browsers keep the USWDS background image.
- **Reason:** A background image on a `<select>` makes axe's colour-contrast result incomplete, so the contrast of the selected value cannot be decided (<https://github.com/PathableAI-org/styles/issues/736>); a mask on the pseudo-element does not.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-select/src/styles/_usa-select.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-096: Select touch target height

- **Component:** select
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-select.scss
- **USWDS does:** Sizes the select 2.5rem high (`units(5)`) at every width and pointer.
- **PathAble changes:** At a viewport width of 39.99em or narrower, and on a device with a coarse pointer at any width, a select is at least 2.75rem high.
- **Reason:** A touch target needs about 44 px, which the USWDS height does not give.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-select/src/styles/_usa-select.scss` and `%block-input-styles` in `packages/uswds-core/src/styles/placeholders/_forms.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
