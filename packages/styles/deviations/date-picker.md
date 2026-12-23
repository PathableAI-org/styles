# USWDS deviations: date picker

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-151: Date picker calendar placement

- **Component:** date picker
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Shows the field wrapper and sets the calendar's position from its script, with no border on the calendar.
- **PathAble changes:** The wrapper is always shown, and the calendar sits 4px under it with a border.
- **Reason:** The styles ship no script, and the calendar would cover the focus ring of the input and have no edge on a white page.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-152: Date picker button size

- **Component:** date picker
- **Claim family:** target-size
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Makes the toggle and the calendar navigation buttons smaller than 44px in one direction, and pads them in px and em.
- **PathAble changes:** The toggle and the navigation buttons are at least 44px wide and high, the toggle has no fill, and the buttons that step through the years are 44px wide, which leaves the years the rest of the row.
- **Reason:** The buttons are too small a target for touch, and a fill behind the toggle lowers the contrast of its focus ring.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-153: Date picker icons

- **Component:** date picker
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Draws the icons as background images, gives a disabled button none, and in forced colours masks the buttons themselves.
- **PathAble changes:** Each icon is a masked `::before` of its button, `GrayText` in forced colours when disabled.
- **Reason:** A disabled button was blank, and the mask cuts off the focus ring of the button.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-154: Date picker selected date, month and year

- **Component:** date picker
- **Claim family:** colour-alone
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Fills the chosen date, month and year through classes its script adds, with `aria-selected` on the button.
- **PathAble changes:** The grid cell holds `aria-selected="true"`, and its button is filled with a bar under its text. The calendar is a dialog rather than `role="application"`, and the day, month and year tables are grids.
- **Reason:** `aria-selected` is not allowed on a button, the styles ship no script, and the fill alone tells the state by colour.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-155: Date picker today

- **Component:** date picker
- **Claim family:** colour-alone
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Gives today no style.
- **PathAble changes:** The date with `aria-current="date"` has a border.
- **Reason:** Today is not marked for a sighted user.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-156: Date picker unavailable dates

- **Component:** date picker
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Fades a disabled button to 60%.
- **PathAble changes:** An unavailable date, month or year is unfaded, dimmed by colour and struck through.
- **Reason:** The opacity fades a focus ring with the button.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-157: Date picker focus ring

- **Component:** date picker
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Relies on its global focus outline, and rings a focused date through a class its script adds.
- **PathAble changes:** Each button has a 2px ring inside it, white on a selected one.
- **Reason:** The global styles are not shipped, and the styles ship no script.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-158: Date picker months at large text

- **Component:** date picker
- **Claim family:** text-resize
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Keeps three months in a row, and stacks them only below the mobile breakpoint.
- **PathAble changes:** Each row of months wraps when its months no longer fit, at any screen width.
- **Reason:** With large text the month names are cut off, overlap and run off a narrow screen.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-159: Date picker hover and press in forced colours

- **Component:** date picker
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** In forced colours, fills a calendar button on hover and press with `ButtonText`, or `GrayText` when disabled.
- **PathAble changes:** The calendar buttons have no fill on hover or press, and an enabled one has a `ButtonText` outline inside it unless it shows its focus ring.
- **Reason:** The fill is the colour of the button's text or icon, which disappears.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-160: Date picker dates of other months

- **Component:** date picker
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/date-picker/_rules.scss
- **USWDS does:** Dims the dates of the months before and after in `gray-warm-60`.
- **PathAble changes:** They take the base family's dark grade, `gray-cool-60`, the grey of the unavailable dates.
- **Reason:** `gray-warm-60` is outside the PathAble palette, and one calendar showed two different greys.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
