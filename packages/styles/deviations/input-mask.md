# USWDS deviations: input mask

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-input-mask-1: Input mask field keeps a white background

- **Component:** input mask
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/input-mask/_wrapper.scss
- **USWDS does:** Makes the masked field's background transparent.
- **PathAble changes:** The field stays white unless it is disabled.
- **Reason:** A transparent field shows a dark container through it, where the field's dark text and the drawn format do not reach the text contrast minimum.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input-mask/src/styles/_usa-input-mask.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-input-mask-2: Drawn format starts where the typed value starts

- **Component:** input mask
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/input-mask/_wrapper.scss
- **USWDS does:** Places the drawn format 2px from the field's left edge, inherits the page's letter and word spacing, and removes its border in forced colours.
- **PathAble changes:** The drawn format starts at the field's left edge with the field's spacing, and in forced colours its padding replaces the removed border.
- **Reason:** The drawn format must lie under the typed value; offset, the rest of the format is out of line and in forced colours the typed copy shows beside the value.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input-mask/src/styles/_usa-input-mask.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
