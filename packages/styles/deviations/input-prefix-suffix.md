# USWDS deviations: input-prefix-suffix

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-073: Input group success border colour

- **Component:** input-prefix-suffix
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input-prefix-suffix.scss
- **USWDS does:** Draws the success group border in the theme's success colour.
- **PathAble changes:** The success group border takes the dark success colour, `success-dark`.
- **Reason:** The theme's success colour, Intelligent Jade, is 2.8:1 on white, and a state border needs 3:1 (issue #705). The dark jade is 5.3:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input-prefix-suffix/src/styles/_usa-input-prefix-suffix.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-074: Input group state focus ring offset

- **Component:** input-prefix-suffix
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input-prefix-suffix.scss
- **USWDS does:** Moves the focused input's outline offset out by the state border width, which leaves the ring flush against the 4px state border.
- **PathAble changes:** In an error or success group the focused input's outline offset is the state border width plus 1px.
- **Reason:** The default group keeps a 1px gap between its border and the focus ring. The same gap keeps the ring distinct from the state border.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input-prefix-suffix/src/styles/_usa-input-prefix-suffix.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-075: Input group width modifiers include the affix

- **Component:** input-prefix-suffix
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input-prefix-suffix.scss
- **USWDS does:** Caps the whole group at the input width named by a width modifier.
- **PathAble changes:** A width modifier caps the group at that width plus the input's affix-side padding (3rem) and the 2px border, so the width names the room left for the value.
- **Reason:** At 2xs the affix spilled out of the group and no value fit.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input-prefix-suffix/src/styles/_usa-input-prefix-suffix.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-076: Input affix text colour

- **Component:** input-prefix-suffix
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input-prefix-suffix.scss
- **USWDS does:** Colours the affix text with the base colour, Shilling Silver.
- **PathAble changes:** The affix text takes the muted text colour, `--pathable-color-text-muted`, Tech Teal.
- **Reason:** Shilling Silver is 1.3:1 on white (issue #619); Tech Teal is 7.71:1. The disabled look keeps its own colours.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input-prefix-suffix/src/styles/_usa-input-prefix-suffix.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-077: Input affix line height and media display

- **Component:** input-prefix-suffix
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input-prefix-suffix.scss
- **USWDS does:** Sets the affix line height to 0, so a text affix has a box 0px tall.
- **PathAble changes:** The affix takes `line-height: normal`, and an `svg` or `img` directly in it is `display: block`, so the box has the height of its text and an icon or image sets the height alone.
- **Reason:** The glyphs overflowed the 0px box, so contrast checkers could not measure the text and reported it obscured over the disabled grey background.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input-prefix-suffix/src/styles/_usa-input-prefix-suffix.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
