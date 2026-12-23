# USWDS deviations: text-input

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-111: Text input focus ring

- **Component:** text-input
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input.scss
- **USWDS does:** Draws the input's focus outline only from its element styles (uswds-elements): a 4 px solid outline at no offset in the theme focus colour, on `:focus`.
- **PathAble changes:** The input takes the shared PathAble focus ring: on `:focus-visible` and `:focus-within`, a 2 px solid outline at a 2 px offset in the surface focus ring colour (`--pathable-surface-focus-ring`, falling back to `--pathable-color-focus-ring`), `Highlight` in forced colours.
- **Reason:** The package does not load USWDS element styles, so without this the input would show only the browser's own focus ring. The shared ring is the focus indicator every other PathAble control shows, and it takes the ring colour of the surface it is drawn on.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input/src/styles/_usa-input.scss` and `packages/uswds-elements/src/styles/_focus.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-112: Textarea focus ring

- **Component:** text-input
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-textarea.scss
- **USWDS does:** Draws the textarea's focus outline only from its element styles (uswds-elements): a 4 px solid outline at no offset in the theme focus colour, on `:focus`.
- **PathAble changes:** The textarea takes the shared PathAble focus ring: on `:focus-visible` and `:focus-within`, a 2 px solid outline at a 2 px offset in the surface focus ring colour (`--pathable-surface-focus-ring`, falling back to `--pathable-color-focus-ring`), `Highlight` in forced colours.
- **Reason:** The package does not load USWDS element styles, so without this the textarea would show only the browser's own focus ring. It is the same ring as the input's (DEV-111).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-textarea/src/styles/_usa-textarea.scss` and `packages/uswds-elements/src/styles/_focus.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-113: Text input success border colour

- **Component:** text-input
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input.scss
- **USWDS does:** Draws the success input border in the theme's success colour.
- **PathAble changes:** The success input border takes the dark success colour, `success-dark`.
- **Reason:** The theme's success colour, Intelligent Jade, is 2.8:1 on white, and a state border needs 3:1. The dark jade is 5.3:1, as the error state uses `error-dark`.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-input/src/styles/_usa-input.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
