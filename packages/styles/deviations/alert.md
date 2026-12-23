# USWDS deviations: alert

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-035: Alert focus ring colours

- **Component:** alert
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-alert.scss
- **USWDS does:** Draws the focus ring of a link inside an alert in the default focus colour, Bright Blue Brooks.
- **PathAble changes:** The alert sets the ring colour for what it holds: PathAble Blue (#00365c) on the info alert, the on-accent dark blue (#001a33) on the success, warning and error alerts, and the emergency alert's white text colour on the emergency alert. Width, style and offset stay as USWDS sets them.
- **Reason:** Bright Blue Brooks is 2.7:1 on the info tint, 2.3:1 on the emergency red and under 3:1 on the success, warning and error fills, under the 3:1 a focus indicator needs. The ring colours are about 11:1, 6.8:1, 6.3:1, 8.7:1 and 3.9:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/general/focus-outline.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-036: Alert status fills

- **Component:** alert
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-alert.scss
- **USWDS does:** Gives the success, warning and error alerts a pale tint of the status colour, with a bar in the status colour and a dark text colour chosen for the tint.
- **PathAble changes:** These alerts fill the whole alert, body included, with the PathAble status colour (#1cae96, #f5a623, #dc3545), and set the text, heading, icon and links in the status text colour (#001a33, #001a33, #ffffff).
- **Reason:** An approved PathAble brand choice that USWDS settings cannot express: USWDS settings choose the status colours but always tint the alert with a pale shade of them. Every text pairing has at least 4.5:1 contrast.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-alert/src/styles/_usa-alert.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-037: Alert wraps long words

- **Component:** alert
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-alert.scss
- **USWDS does:** Leaves the alert body to break text only at spaces.
- **PathAble changes:** The body takes `overflow-wrap: break-word`, so a word breaks only when it does not fit its line.
- **Reason:** A long heading word, enlarged by browser text zoom on a narrow screen, ran out of the alert, where the white text of the emergency and error alerts landed on the page behind it.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-alert/src/styles/_usa-alert.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-038: Alert status icon in normal flow

- **Component:** alert
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-alert.scss
- **USWDS does:** Draws the status icon as a `position: absolute` `::before` on the body.
- **PathAble changes:** The icon is a flex item of the body in normal flow, nudged by USWDS's optical offsets with `position: relative`, and its negative bottom margin gives back its height, so the heading and text sit beside it where USWDS puts them.
- **Reason:** It renders the same as USWDS. axe cannot tell what is behind text whose ancestor has an absolutely positioned pseudo-element larger than a quarter of the text's own box, so the contrast of a short lead-in such as "Warning:" or of a link was left undecided.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/helpers/alert-status-styles.scss` (`add-alert-icon`) in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-040: Alert status icon in forced colours

- **Component:** alert
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-alert.scss
- **USWDS does:** Draws the status icon as a CSS mask over a background colour, which forced colours replace with Canvas, so the icon is not drawn and its indent is left empty.
- **PathAble changes:** In forced colours the icon takes `CanvasText`, with `forced-color-adjust: none`.
- **Reason:** The status icon must stay visible next to the heading and text in the user's palette, light or dark.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/helpers/alert-status-styles.scss` (`add-alert-icon`) in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-041: Alert with no status modifier is the info alert

- **Component:** alert
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-alert.scss
- **USWDS does:** Gives an alert with no status modifier the neutral base alert look: a light grey bar on a lighter grey surface.
- **PathAble changes:** An alert with no status modifier takes the info alert's rules, so it looks like `pathable-alert--info`.
- **Reason:** An approved PathAble choice that USWDS settings cannot express: the component page makes info the default status, so an alert always shows one of the documented status colours, each with a declared text contrast.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-alert/src/styles/_usa-alert.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
