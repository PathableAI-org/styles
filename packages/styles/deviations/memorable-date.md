# USWDS deviations: memorable-date

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-085: Memorable date month select width

- **Component:** memorable-date
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-memorable-date.scss
- **USWDS does:** Sets the month select to 15rem wide (`units(card-lg)`, 240 px at a 16 px root font size), so it grows with the text size, inside a group that sizes to its content and cannot shrink.
- **PathAble changes:** The month group takes a 160 px (10rem) flex basis with `min-width: 0` so it can shrink, and the select fills it.
- **Reason:** At enlarged text on a narrow viewport, a 15rem select, 480 px at 200 % text, would force the fieldset wider than the viewport; a flex basis lets the group shrink when 10rem does not fit.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-memorable-date/src/styles/_usa-memorable-date.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
