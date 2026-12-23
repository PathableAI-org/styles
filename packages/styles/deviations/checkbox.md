# USWDS deviations: checkbox

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-001: Checkbox tile focus ring colour

- **Component:** checkbox
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-checkbox.scss
- **USWDS does:** The focus ring of a checked or indeterminate tile is the default USWDS focus colour, Bright Blue Brooks.
- **PathAble changes:** On a focused checked or indeterminate tile that is not disabled, the ring takes the PathAble ink colour. Width, style and offset stay as USWDS sets them.
- **Reason:** The tile is tinted rgba(1, 90, 118, 0.1), and Bright Blue Brooks on that tint is 2.55:1, under the 3:1 a focus indicator needs. Ink is 10.6:1 on the tint.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-checkbox/src/styles/_usa-checkbox.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-002: Checkbox disabled mark in forced colours

- **Component:** checkbox
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-checkbox.scss
- **USWDS does:** In forced colours, USWDS fills a disabled or `aria-disabled` checked or indeterminate box GrayText and draws the dark `-alt` mark images, so the mark is 1.28:1 or 1.50:1 against the fill in a light palette, and the checked and indeterminate states look alike.
- **PathAble changes:** In forced colours, such a box keeps the disabled fill USWDS uses outside forced colours (#757575) and the white mark images, with `forced-color-adjust: none`, so the mark is about 4.6:1 on the fill and the fill is at least 3:1 against a white or a black Canvas. The box-shadow is removed and the outline is `GrayText`, so the box has the same 2 px ring and outer size as the unchecked boxes beside it. A focused one takes a `CanvasText` ring.
- **Reason:** <https://github.com/PathableAI-org/styles/issues/661>
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-checkbox/src/styles/_usa-checkbox.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
