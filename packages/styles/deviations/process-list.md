# USWDS deviations: process-list

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-023: Process list marker box sizing

- **Component:** process-list
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-process-list.scss
- **USWDS does:** Sizes the marker as a 2.5rem content box, so its 0.25rem border adds to the size.
- **PathAble changes:** The marker is `box-sizing: border-box`, so the border sits inside the 2.5rem.
- **Reason:** The connector line is offset for a 2.5rem marker and must run through its centre; the numbered-marker guarantee sets the ring at 2.5rem overall.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-process-list/src/styles/_usa-process-list.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-024: Process list wraps long words

- **Component:** process-list
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-process-list.scss
- **USWDS does:** Leaves a step and its heading to break only at spaces.
- **PathAble changes:** A step takes `overflow-wrap: anywhere`, which its heading and description inherit, so a word breaks only when it does not fit its line.
- **Reason:** A long heading word such as application or appointment pushed the page sideways at 200% text on a 375px screen (<https://github.com/PathableAI-org/styles/issues/814>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-process-list/src/styles/_usa-process-list.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-025: Process list marker in forced colours

- **Component:** process-list
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-process-list.scss
- **USWDS does:** Leaves the marker to the forced colour palette. Its marker is a 2.5rem content box, 3rem across with its border, which has room for the backplate the browser paints behind the numeral, but the 2.5rem border-box marker of DEV-023 does not: the backplate overruns it and cuts into the top of its ring.
- **PathAble changes:** In forced colours the marker takes Canvas, CanvasText and no shadow, and opts out of forced colour adjustment (`forced-color-adjust: none`).
- **Reason:** The ring and numeral must stay a complete, visible ring in the user's palette, light or dark.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-process-list/src/styles/_usa-process-list.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-026: Process list heading typeface

- **Component:** process-list
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-process-list.scss
- **USWDS does:** Sets the step heading in the USWDS heading font at its default weight.
- **PathAble changes:** The heading takes the PathAble heading typeface, Fredoka, at normal weight (400).
- **Reason:** The approved brand heading typeface ships only Regular, and USWDS settings cannot set this heading's family and weight alone.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-process-list/src/styles/_usa-process-list.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
