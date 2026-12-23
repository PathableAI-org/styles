# USWDS deviations: radio

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-064: Radio tile focus ring colour

- **Component:** radio
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-radio.scss
- **USWDS does:** The focus ring of a checked tile is the default USWDS focus colour, Bright Blue Brooks.
- **PathAble changes:** On a focused checked tile that is not disabled, the ring takes the PathAble ink colour. Width, style and offset stay as USWDS sets them.
- **Reason:** The tile is tinted rgba(1, 90, 118, 0.1), and Bright Blue Brooks on that tint is 2.55:1, under the 3:1 a focus indicator needs. Ink is 10.6:1 on the tint.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-radio/src/styles/_usa-radio.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-065: Radio circle in normal flow

- **Component:** radio
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-radio.scss
- **USWDS does:** Draws the circle as a `position: absolute` `::before` on the label.
- **PathAble changes:** The circle is a block in the label's normal flow with `position: relative`, pulled back over the label's start padding by a negative start margin, and its negative bottom margin gives back its height, so the label's size and text do not move and the circle sits where USWDS puts it.
- **Reason:** It renders the same as USWDS. axe cannot tell what is behind text whose ancestor has an absolutely positioned pseudo-element with an opaque background larger than a quarter of the text's own box, so the contrast of a short label was left undecided.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-radio/src/styles/_usa-radio.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
