# USWDS deviations: file input

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-file-input-1: File input refused-type message placement

- **Component:** file input
- **Claim family:** text-spacing
- **Override:** packages/styles/src/internal/file-input/_wrapper.scss
- **USWDS does:** Pulls the message up by a negative margin into the instructions it follows.
- **PathAble changes:** The message comes before the instructions and has a small margin above and beside it.
- **Reason:** In this order the negative margin would draw the message over the hint.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-file-input/src/styles/_usa-file-input.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-file-input-2: File input focus ring

- **Component:** file input
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/file-input/_wrapper.scss
- **USWDS does:** Relies on its global focus outline.
- **PathAble changes:** The focused input has a 2px focus ring around the drop zone.
- **Reason:** The global styles are not shipped.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-file-input/src/styles/_usa-file-input.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-file-input-3: File input in forced colours

- **Component:** file input
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/file-input/_wrapper.scss
- **USWDS does:** Draws the file type icon as a background image and marks a drag by the border colour and a background.
- **PathAble changes:** The icon is a mask filled with `CanvasText`, and the dragged-over drop zone has a solid `Highlight` border.
- **Reason:** A background image keeps its own colour on a dark canvas, and forced colours drop both drag marks.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-file-input/src/styles/_usa-file-input.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-file-input-4: File input border box sizing

- **Component:** file input
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/file-input/_wrapper.scss
- **USWDS does:** Relies on its global border box sizing.
- **PathAble changes:** The file input and its parts set border box sizing.
- **Reason:** The global styles are not shipped, and the padded parts would widen the page past 320px.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-file-input/src/styles/_usa-file-input.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-file-input-5: File input text on a dark background

- **Component:** file input
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/file-input/_wrapper.scss
- **USWDS does:** Paints the drop zone white and leaves its text colour to inherit.
- **PathAble changes:** The drop zone sets the text colour.
- **Reason:** Inside `pathable-dark-background` the inherited colour is white on the white drop zone.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-file-input/src/styles/_usa-file-input.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-file-input-6: File input refused-type colour

- **Component:** file input
- **Claim family:** colour-alone
- **Override:** packages/styles/src/internal/file-input/_wrapper.scss
- **USWDS does:** Colours a refused file's message `secondary-dark` and its drop zone border `accent-warm`.
- **PathAble changes:** Both are `error-dark`.
- **Reason:** In the PathAble theme those colours are green and lime, which read as success and, for the border, do not show on white.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-file-input/src/styles/_usa-file-input.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-file-input-7: File input body font

- **Component:** file input
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/file-input/_wrapper.scss
- **USWDS does:** Leaves the component's font to its body typography.
- **PathAble changes:** The file input sets the PathAble body font, `var(--pathable-font-body)`, which its parts inherit.
- **Reason:** The global styles are not shipped, so the text renders in the browser's default serif instead of the brand body font.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-file-input/src/styles/_usa-file-input.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-file-input-8: File input drop zone border colour

- **Component:** file input
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/internal/file-input/_wrapper.scss
- **USWDS does:** Draws the drop zone's dashed border in the theme's `base-light` colour, and in `base` on hover.
- **PathAble changes:** The border takes `base-dark`, and `base-darker` on hover. A disabled drop zone keeps `base-dark` on hover.
- **Reason:** The theme's `base-light` is 1.2:1 on white, and the drop zone boundary needs 3:1. `base-dark` is 6.7:1 on white and 5.6:1 on the selected-file preview background.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-file-input/src/styles/_usa-file-input.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-file-input-9: File input thicker error border

- **Component:** file input
- **Claim family:** colour-alone
- **Override:** packages/styles/src/internal/file-input/_wrapper.scss
- **USWDS does:** Keys the thicker error border of the drop zone on `.usa-form-group--error`.
- **PathAble changes:** It is keyed on the input's `aria-invalid="true"`, which the page's error and invalid file type markup carry.
- **Reason:** The internal stylesheet must not name the public error group class, which other components render (the React CSS coverage check). A refused file then also gets the thicker border, a cue beyond colour.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-file-input/src/styles/_usa-file-input.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
