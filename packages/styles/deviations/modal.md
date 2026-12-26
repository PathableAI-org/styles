# USWDS deviations: modal

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-123: Modal is a native dialog element

- **Component:** modal
- **Claim family:** focus-visible
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Its script wraps an overlay element around the dialog in `.usa-modal-wrapper`, which is shown and hidden by class and holds the stacking order. The overlay draws the scrim.
- **PathAble changes:** The `<dialog>` is the outermost element: there is no wrapper or overlay. The scrim is its `::backdrop`, the browser's dialog border and padding are removed, and a dialog without `open` is not shown.
- **Reason:** PathAble styles ship no JavaScript and no script classes. A native modal dialog is in the top layer and makes the rest of the page inert, so no stacking order or pointer rule is needed; USWDS's `display: inline-block` would otherwise show a closed dialog.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-124: Modal boxes are border-box

- **Component:** modal
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Sizes the dialog and its parts with its global `box-sizing: border-box` rule.
- **PathAble changes:** The modal's own boxes set `box-sizing: border-box`, since this package ships no global rule.
- **Reason:** A part as wide as the dialog, with padding, is wider than the dialog as a content box, so its content is cut off at the edge.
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

## DEV-128: Modal dialog centring and scrolling

- **Component:** modal
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/modal/_wrapper.scss
- **USWDS does:** Centres the dialog as an inline block beside a full-height `::before` strut in the overlay, and scrolls the overlay.
- **PathAble changes:** The open modal dialog is fixed to the viewport, centred by automatic margins, at most the viewport's height less USWDS's block margins, and scrolls its own content.
- **Reason:** There is no overlay to hold the strut or to scroll, and a tall dialog must keep its start and end reachable.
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
- **USWDS does:** Pads the overlay around the dialog and the dialog's main part in rem at any width, breaks the dialog's text only at spaces, and hides the overlay's sideways overflow.
- **PathAble changes:** The gap at each side of the open modal dialog is at most 7.5vw and the main part's side padding at most 10vw, which changes nothing at default text size from 320px. The main part is at most as wide as the dialog, and the dialog takes `overflow-wrap: break-word`, so only a word that cannot fit breaks. A footer button is at most as wide as the dialog and takes `overflow-wrap: anywhere`, which lets its label shrink.
- **Reason:** At 200% text on a narrow screen the rem padding leaves too little width, so words are broken or clipped and the content reaches past the dialog.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-modal/src/styles/_usa-modal.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
