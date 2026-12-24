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
