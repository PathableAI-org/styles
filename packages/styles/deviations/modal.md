# USWDS deviations: modal

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-123: Modal overlay is the outermost element

- **Component:** modal
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Its script wraps the overlay in `.usa-modal-wrapper`, which is shown and hidden by class and holds the stacking order and centred text. A forced-action overlay takes `pointer-events: none`, and the wrapper around it still receives the clicks.
- **PathAble changes:** There is no wrapper element. The overlay takes the wrapper's `z-index`, is hidden by `hidden`, and keeps its pointer events when it has `data-force-action="true"`.
- **Reason:** PathAble styles ship no JavaScript and key on attributes, not script classes. Without the wrapper, `pointer-events: none` would let a click on the scrim of a forced-action modal reach the page behind it. The stacking order keeps a focused control of the dialog from being covered by page content.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-124: Modal boxes are border-box

- **Component:** modal
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Sizes the overlay, dialog and its parts with its global `box-sizing: border-box` rule.
- **PathAble changes:** The modal's own boxes set `box-sizing: border-box`, since this package ships no global rule.
- **Reason:** The overlay is 100% wide with padding, so as a content box it is wider than the viewport and the dialog is cut off at its edge.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-125: Modal heading weight

- **Component:** modal
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Leaves the heading at the browser's bold weight.
- **PathAble changes:** The heading takes the PathAble normal weight.
- **Reason:** An approved PathAble brand choice: the heading typeface ships only Regular, so bold would be synthesised.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-126: Modal dialog edge in forced colours

- **Component:** modal
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Sets the dialog apart from the scrim by background colour only.
- **PathAble changes:** In forced colours the dialog has a 2px `CanvasText` border.
- **Reason:** Forced colours replace both backgrounds with `Canvas`, so the dialog has no visible edge.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-127: Modal close icon colour

- **Component:** modal
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Draws the close button's icon in the theme `base` colour, and in ink on hover.
- **PathAble changes:** The icon takes the PathAble text colour at rest.
- **Reason:** The PathAble theme's `base` colour is a pale grey, under the 3:1 a graphic needs on the white dialog.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-128: Modal dialog centring

- **Component:** modal
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Centres the dialog as an inline block beside a full-height `::before` strut in the overlay.
- **PathAble changes:** The overlay is a flex column without the strut, and the dialog is centred with automatic block margins.
- **Reason:** A dialog as wide as the overlay wraps below the strut, so on a narrow screen it starts below the viewport.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-129: Modal close button inset

- **Component:** modal
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Puts the close button flush with the dialog's top and end edges.
- **PathAble changes:** The button sits 0.5rem inside both edges.
- **Reason:** The 2px focus ring is offset 0.25rem, so it reaches 6px past the button (at a 16px root font size); flush with the edges it is drawn on the dark scrim, where it cannot be seen. The 0.5rem inset holds the whole ring on the white dialog at any root font size from 8px.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-130: Modal at large text on narrow screens

- **Component:** modal
- **Claim family:** text-resize
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Pads the overlay and the dialog's main part in rem at any width, breaks the dialog's text only at spaces, and hides the overlay's sideways overflow.
- **PathAble changes:** The overlay's side padding is at most 7.5vw and the main part's at most 10vw, which changes nothing at default text size from 320px. The main part is at most as wide as the dialog, and the dialog takes `overflow-wrap: break-word`, so only a word that cannot fit breaks. A footer button is at most as wide as the dialog and takes `overflow-wrap: anywhere`, which lets its label shrink.
- **Reason:** At 200% text on a narrow screen the rem padding leaves too little width, so words are broken or clipped and the content reaches past the dialog.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
