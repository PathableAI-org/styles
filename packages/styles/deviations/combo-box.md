# USWDS deviations: combo box

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-144: Combo box highlighted option

- **Component:** combo box
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/combo-box/_wrapper.scss
- **USWDS does:** Fills and outlines the highlighted and chosen options through classes its script adds.
- **PathAble changes:** The option with `aria-selected="true"` is filled and has a 2px ring inside it, `Highlight` in forced colours.
- **Reason:** The styles ship no script, and the USWDS focus outline colour does not show on the fill.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-145: Combo box focus ring

- **Component:** combo box
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/combo-box/_wrapper.scss
- **USWDS does:** Relies on its global focus outline, and draws the toggle and clear buttons at 60% opacity. Draws the list against the input, with no top border.
- **PathAble changes:** The input and both buttons have a 2px focus ring, and the buttons are opaque unless disabled. The list sits 4px below the input, with a top border.
- **Reason:** The global styles are not shipped, the opacity fades the ring with the button, and the list covers the ring of the input.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-146: Combo box button size

- **Component:** combo box
- **Claim family:** target-size
- **Override:** packages/styles/src/internal/combo-box/_wrapper.scss
- **USWDS does:** Makes the toggle and clear buttons narrower and shorter than 44px, sized in rem and em.
- **PathAble changes:** Both buttons are 44px wide and at least 44px high at every text size, and the input is at least 46px high and padded to match.
- **Reason:** The buttons are too small a target for touch, and buttons that grow with the text leave the value no room.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-147: Combo box clear button

- **Component:** combo box
- **Claim family:** name-role-state
- **Override:** packages/styles/src/internal/combo-box/_wrapper.scss
- **USWDS does:** Shows the clear button while its script marks the combo box as holding a choice.
- **PathAble changes:** The clear button is shown unless it has `hidden`.
- **Reason:** The styles ship no script.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-148: Combo box icons in forced colours

- **Component:** combo box
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/combo-box/_wrapper.scss
- **USWDS does:** Masks the toggle button itself and draws the clear icon as a fixed image.
- **PathAble changes:** Each icon is a masked `::before` of its button in `ButtonText`, `GrayText` when disabled.
- **Reason:** The mask shrinks the toggle and cuts off its focus ring, and the fixed image can vanish into the palette.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-149: Combo box list text colour

- **Component:** combo box
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/combo-box/_wrapper.scss
- **USWDS does:** Paints the list white and lets its text colour inherit.
- **PathAble changes:** The list has the PathAble text colour.
- **Reason:** Inside `pathable-dark-background` the inherited text is white on the white list.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
