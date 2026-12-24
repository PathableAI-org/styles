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

## DEV-text-input-1: Password show and hide toggle

- **Component:** text-input
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-input.scss
- **USWDS does:** Draws `usa-show-password` inside a `usa-form` as an unstyled button in small form text, floated right below the field, in the theme's link colours, and marks no pressed look: its script swaps the label between "Show password" and "Hide password".
- **PathAble changes:** The toggle is drawn the same way on any page, but is not floated right: it sits under the field at its start, its box in line with the field's left edge, 0.75rem below the field so that it stays clear of the field's focus outline. It has 0.25rem by 0.5rem of padding, so it is at least 24px high, and at least 2.75rem on a narrow or coarse-pointer device; the shared PathAble focus ring; the reverse link colours on a dark surface; and, while `aria-pressed="true"`, a 2px ring in its text colour inside its box.
- **Reason:** A width modifier narrows the input, and a right-floated toggle would then sit far from its field. The label of a toggle button must not change with its state, so the pressed state needs a look that does not rely on colour alone (WCAG 2.2 1.4.1) and stays in forced colours. The small text on its own is under the 24px target size (WCAG 2.2 2.5.8).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-form/src/styles/_usa-form.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
