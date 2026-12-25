# USWDS deviations: time picker

The [register guide](README.md) says how these entries are kept and numbered.
The USWDS time picker is a combo box, so entries 1 to 6 make the same
corrections, for the same reasons, as the [combo box register](combo-box.md).

## DEV-time-picker-1: Time picker highlighted option

- **Component:** time picker
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/time-picker/_wrapper.scss
- **USWDS does:** Fills and outlines the highlighted and chosen options through classes its script adds.
- **PathAble changes:** The option with `aria-selected="true"` is filled and has a 2px ring inside it, `Highlight` in forced colours.
- **Reason:** The styles ship no script, and the USWDS focus outline colour does not show on the fill.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-time-picker-2: Time picker focus ring

- **Component:** time picker
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/time-picker/_wrapper.scss
- **USWDS does:** Relies on its global focus outline, and draws the toggle and clear buttons at 60% opacity. Draws the list against the input, with no top border.
- **PathAble changes:** The input and both buttons have a 2px focus ring, and the buttons are opaque unless disabled. The list sits 4px below the input, with a top border.
- **Reason:** The global styles are not shipped, the opacity fades the ring with the button, and the list covers the ring of the input.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-time-picker-3: Time picker button size

- **Component:** time picker
- **Claim family:** target-size
- **Override:** packages/styles/src/internal/time-picker/_wrapper.scss
- **USWDS does:** Makes the toggle and clear buttons narrower and shorter than 44px, sized in rem and em.
- **PathAble changes:** Both buttons are 44px wide and at least 44px high at every text size, and the input is at least 46px high and padded to match.
- **Reason:** The buttons are too small a target for touch, and buttons that grow with the text leave the value no room.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-time-picker-4: Time picker clear button

- **Component:** time picker
- **Claim family:** name-role-state
- **Override:** packages/styles/src/internal/time-picker/_wrapper.scss
- **USWDS does:** Shows the clear button while its script marks the combo box as holding a choice.
- **PathAble changes:** The clear button is shown unless it has `hidden`.
- **Reason:** The styles ship no script.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-time-picker-5: Time picker icons in forced colours

- **Component:** time picker
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/time-picker/_wrapper.scss
- **USWDS does:** Masks the toggle button itself and draws the clear icon as a fixed image.
- **PathAble changes:** Each icon is a masked `::before` of its button in `ButtonText`, `GrayText` when disabled.
- **Reason:** The mask shrinks the toggle and cuts off its focus ring, and the fixed image can vanish into the palette.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-time-picker-6: Time picker list text colour

- **Component:** time picker
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/time-picker/_wrapper.scss
- **USWDS does:** Paints the list white and lets its text colour inherit.
- **PathAble changes:** The list has the PathAble text colour.
- **Reason:** Inside `pathable-dark-background` the inherited text is white on the white list.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-time-picker-7: Time picker width

- **Component:** time picker
- **Claim family:** text-resize
- **Override:** packages/styles/src/internal/time-picker/_wrapper.scss
- **USWDS does:** Makes the time picker 10em wide.
- **PathAble changes:** The field is 6rem and 91px wide, the 91px being the room of the two 44px buttons.
- **Reason:** Beside the buttons of DEV-time-picker-3 the value has about 59px, which clips times such as "12:00pm".
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-time-picker/src/styles/_usa-time-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-time-picker-8: Time picker option background

- **Component:** time picker
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/time-picker/_wrapper.scss
- **USWDS does:** Leaves an option that is not chosen without a background of its own.
- **PathAble changes:** An option that is not chosen inherits the background of the list.
- **Reason:** The list scrolls, and the contrast of a time scrolled out of view cannot be determined against the list behind it.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-combo-box/src/styles/_usa-combo-box.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
