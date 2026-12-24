# USWDS deviations: validation

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-validation-1: Validation check mark drawn as a mask

- **Component:** validation
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/validation/_wrapper.scss
- **USWDS does:** Draws the check mark of a met requirement as a background image from `usa-icons-bg`, in a fixed blue.
- **PathAble changes:** The mark is the USWDS `check` icon as a mask on the item's `::before`, filled with the ink colour, and with `CanvasText` in forced colours.
- **Reason:** A fixed colour may not show against the forced palette, and the mark is the requirement's visible state. The ink colour is the PathAble brand text colour, which USWDS settings cannot give a fixed image.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-checklist/src/styles/_usa-checklist.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-validation-2: Validation mark slot taken out of the line

- **Component:** validation
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/validation/_wrapper.scss
- **USWDS does:** Makes the mark slot of a checklist item from an inline-block `::before` and a negative `text-indent`, so white space at the start of the item's content renders as a space that indents the first line only.
- **PathAble changes:** The item has no text indent, and its `::before` is absolutely positioned with a left margin that puts it at the same horizontal place as USWDS, so the leading white space is at the start of the line and does not render. Vertically the slot's top meets the top of the item's first line box, where USWDS sits it on the text baseline, so the mark is about 2 px higher at the default text size, and a little more with enlarged text.
- **Reason:** Items must start at the same indent however their markup is formatted, and the first line of a wrapped item must align with the lines below it, also with enlarged text. USWDS settings cannot change how the slot is built.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/general/add-checkbox-placeholder.scss` in USWDS 3.14.0, which `usa-checklist` includes. No issue is filed; a person decides whether to file one.
