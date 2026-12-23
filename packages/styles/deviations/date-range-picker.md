# USWDS deviations: date range picker

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-161: Date range picker range ends

- **Component:** date range picker
- **Claim family:** colour-alone
- **Override:** packages/styles/src/internal/date-range-picker/_wrapper.scss
- **USWDS does:** Fills the other end of the range through its range classes, by colour alone, in `gray-2` text. In forced colours it adds a border that makes the date taller.
- **PathAble changes:** The other end of the range is filled with white text, a bar under it and a white focus ring, like the chosen date, and keeps the height of the other dates.
- **Reason:** The fill alone tells the state by colour.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-162: Date range picker dates within the range

- **Component:** date range picker
- **Claim family:** colour-alone
- **Override:** packages/styles/src/internal/date-range-picker/_wrapper.scss
- **USWDS does:** Fills the dates within the range in `blue-10v`, by colour alone. In forced colours it adds a border that makes them taller.
- **PathAble changes:** They take the PathAble Blue tint `primary-lighter` and a dotted line under the text, and keep the height of the other dates.
- **Reason:** The fill alone tells the state by colour, and `blue-10v` is outside the PathAble palette.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-date-picker/src/styles/_usa-date-picker.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
