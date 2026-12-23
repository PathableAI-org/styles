# USWDS deviations: link

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-003: External link icon in forced colours

- **Component:** link
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-link.scss
- **USWDS does:** Draws the external link launch icon as a CSS mask over a `currentColor` background, which forced colours replace with Canvas, so the icon is not drawn.
- **PathAble changes:** In forced colours the icon's pseudo-element takes `forced-color-adjust: none` and a `LinkText` background, so the icon is drawn in the link's forced text colour.
- **Reason:** <https://github.com/PathableAI-org/styles/issues/665>
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/general/external-link.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-042: Link visited colour

- **Component:** link
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-link.scss
- **USWDS does:** Draws a visited link in the theme visited colour, Tech Teal, except inside a dark container, where `usa-dark-background` draws every link, visited or not, in the reverse colour #eef0f4 (see DEV-120).
- **PathAble changes:** A visited link that is not hovered or pressed takes the link colour, Tech Teal, at a specificity that beats the USWDS visited rule. The rest, visited, hover and active colours each read a custom property (`--pathable-on-dark-link`, `--pathable-on-dark-link-visited`, `--pathable-on-dark-link-hover`, `--pathable-on-dark-link-active`) whose fallback is the colour the link has outside a dark container; the dark container and the light surfaces set those properties (DEV-120).
- **Reason:** USWDS compiles the visited colour from the theme settings, so a theme override of `--pathable-color-link` would not reach a visited link and it would no longer match an unvisited one. A visited link in an alert body inside `pathable-dark-background` would otherwise be #eef0f4 on the alert's light background, far under the 4.5:1 text needs. Tech Teal is 7.0:1 on the info alert's tint, #edf5fd.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/helpers/set-link-from-bg.scss` and `packages/uswds-core/src/styles/mixins/typography/typeset.scss` (`typeset-link`) in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-043: Link focus ring colour on a surface

- **Component:** link
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-link.scss
- **USWDS does:** Draws the focus outline of a link in the theme focus colour, Bright Blue Brooks (#4899e8).
- **PathAble changes:** The outline takes the surface's focus ring colour, `--pathable-surface-focus-ring`, when the surface sets one, and Bright Blue Brooks otherwise. Width, style and offset stay as USWDS sets them.
- **Reason:** Bright Blue Brooks is under 3:1 on the coloured surfaces whose utilities set a ring colour (Intelligent Jade, Shilling Silver, the error red and Tech Teal), so a link on those surfaces would have no visible focus indicator.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/general/focus-outline.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
