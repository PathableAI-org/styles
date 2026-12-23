# USWDS deviations: site-alert

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-086: Site alert emergency focus ring colour

- **Component:** site-alert
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-site-alert.scss
- **USWDS does:** Draws the focus ring of a link inside an emergency site alert in the default focus colour, Bright Blue Brooks.
- **PathAble changes:** The nested alert sets the ring colour to the status danger text colour (white) on the emergency site alert. Width, style and offset stay as USWDS sets them.
- **Reason:** Bright Blue Brooks is 2.3:1 on the emergency red (#9c3d10), under the 3:1 a focus indicator needs. White is 6.8:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/general/focus-outline.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-087: Site alert emergency links take the text colour

- **Component:** site-alert
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-site-alert.scss
- **USWDS does:** Styles only `usa-link` inside the alert, with a reverse link colour chosen for the emergency fill; a `pathable-link` is not styled by it.
- **PathAble changes:** Links with `pathable-link` in the emergency site alert, visited or not, take the alert's white text colour (`inherit`).
- **Reason:** The Tech Teal link colour is under 2:1 on the emergency red; white is 6.8:1.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/helpers/alert-status-styles.scss` (`alert-status-body-styles`) in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-088: Site alert status icon in normal flow

- **Component:** site-alert
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-site-alert.scss
- **USWDS does:** Draws the status icon as a `position: absolute` `::before` on the nested alert body, with `left` set from the site alert padding.
- **PathAble changes:** The icon is a flex item of the body in normal flow, nudged by USWDS's optical offsets, as in the alert (DEV-038); the slim icon likewise. The rules are repeated with a doubled class so they out-rank the site-alert rules.
- **Reason:** It renders the same as USWDS. axe cannot tell what is behind text whose ancestor has an absolutely positioned pseudo-element larger than a quarter of the text's box, so the contrast of a short lead-in or a link was left undecided.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/helpers/alert-status-styles.scss` (`add-alert-icon`) in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-089: Site alert status icon in forced colours

- **Component:** site-alert
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-site-alert.scss
- **USWDS does:** Draws the status icon as a CSS mask over a background colour, which forced colours replace with Canvas, so the icon is not drawn and its indent is left empty.
- **PathAble changes:** In forced colours the icon takes `CanvasText`, with `forced-color-adjust: none`.
- **Reason:** The status icon must stay visible next to the heading and text in the user's palette, light or dark.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/helpers/alert-status-styles.scss` (`add-alert-icon`) in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-090: Site alert list after the heading

- **Component:** site-alert
- **Claim family:** text-spacing
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-site-alert.scss
- **USWDS does:** Leaves the list's own top margin after the heading, and the nested body is a flex column, where margins do not collapse.
- **PathAble changes:** A list that follows the heading takes `margin-top: calc(1em - 0.5rem)`, so the gap is the larger of the two margins, as in normal flow.
- **Reason:** Without it the list's 1em top margin and the heading's bottom margin add up, a gap wider than the one in a block flow.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/helpers/alert-status-styles.scss` (`alert-status-body-styles`) in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-091: Site alert no-heading lead-in weight

- **Component:** site-alert
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-site-alert.scss
- **USWDS does:** Styles nothing for `usa-site-alert--no-heading`, which its emergency example uses; the body keeps the icon, padding and indent of a site alert with a heading.
- **PathAble changes:** With `pathable-site-alert--no-heading` the bold lead-in in the message takes the PathAble bold weight.
- **Reason:** The lead-in stands in for the heading, and its weight decides how its contrast is measured.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-site-alert/src/styles/_usa-site-alert.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-092: Site alert with no status modifier is the info site alert

- **Component:** site-alert
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-site-alert.scss
- **USWDS does:** Gives a site alert with no status modifier the base alert look, with no info rules.
- **PathAble changes:** A site alert with no status modifier takes the info site alert's rules, so it looks like `pathable-site-alert--info`.
- **Reason:** An approved PathAble choice that USWDS settings cannot express: the component page makes info the default status, so a site alert always shows one of the documented status looks (see DEV-041).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-site-alert/src/styles/_usa-site-alert.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
