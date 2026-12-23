# USWDS deviations: button

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-047: Button right margin below mobile-lg

- **Component:** button
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button.scss
- **USWDS does:** Gives every button a right margin of 0.5rem, including below mobile-lg, where the button is 100% wide, so its margin box is wider than its container.
- **PathAble changes:** The button has no right margin below mobile-lg and the USWDS 0.5rem margin from mobile-lg.
- **Reason:** A full-width button with a right margin pushed the margin box past its container and the page scrolled sideways at narrow widths (<https://github.com/PathableAI-org/styles/issues/716>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button/src/styles/_usa-button.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-048: Accent-cool button text colour

- **Component:** button
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button.scss
- **USWDS does:** Draws the accent-cool button, visited or not, with white text on the Bright Blue Brooks fill, which is 3.0:1.
- **PathAble changes:** The text, visited or not, takes the on-accent colour, #001a33, which is 5.9:1 on the fill. The fill and the hover and pressed colours stay as USWDS sets them.
- **Reason:** White text on Bright Blue Brooks is under the 4.5:1 that normal text needs.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button/src/styles/_usa-button.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-049: Secondary button text colour

- **Component:** button
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button.scss
- **USWDS does:** Draws the secondary button with PathAble Blue, #00365c, text on the Intelligent Jade fill, which is 4.48:1.
- **PathAble changes:** The text takes the secondary action text colour, #001a33, which is 6.3:1 on the fill. The fill and the hover and pressed colours stay as USWDS sets them.
- **Reason:** PathAble Blue on Intelligent Jade is just under the 4.5:1 that normal text needs.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button/src/styles/_usa-button.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-050: Button focus ring colour on a surface

- **Component:** button
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button.scss
- **USWDS does:** Draws the focus outline of a button 0.25rem (4 px) wide, solid, in the theme focus colour, Bright Blue Brooks (#4899e8), through a global element rule that this package does not include.
- **PathAble changes:** A button has a 2 px outline, in the surface's focus ring colour, `--pathable-surface-focus-ring`, when the surface sets one, and Bright Blue Brooks otherwise, shown on keyboard focus and with `:focus-within`. USWDS keeps the 0.25rem outline offset.
- **Reason:** Bright Blue Brooks is under 3:1 on the coloured surfaces whose utilities set a ring colour, so a button on those surfaces would have no visible focus indicator. The 2 px width is the shared PathAble focus ring that every control drawing its ring through `state-focus` uses, and it reaches 3:1 against the surface.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/uswds-core/src/styles/mixins/general/focus-outline.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-051: Unstyled button focus ring colour on a surface

- **Component:** button
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button.scss
- **USWDS does:** Draws the focus outline of an unstyled button in the theme focus colour, Bright Blue Brooks (#4899e8).
- **PathAble changes:** The outline takes the surface's focus ring colour, `--pathable-surface-focus-ring`, when the surface sets one, and Bright Blue Brooks otherwise. Width, style and offset stay as USWDS sets them.
- **Reason:** Bright Blue Brooks is under 3:1 on the coloured surfaces whose utilities set a ring colour, so an unstyled button on those surfaces would have no visible focus indicator.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button/src/styles/_usa-button.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-052: Button touch target height

- **Component:** button
- **Claim family:** target-size
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button.scss
- **USWDS does:** Sizes a button by its padding and a line height of 1, so a button is 2.5rem high at the standard size.
- **PathAble changes:** At a viewport width of 39.99em or narrower, and on a device with a coarse pointer at any width, a button is at least 2.75rem high. The inline flex box and centring in the same rule repeat what USWDS already sets.
- **Reason:** A touch target needs about 44 px, which the USWDS height does not give.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button/src/styles/_usa-button.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-150: Pressed toggle button

- **Component:** button
- **Claim family:** text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button.scss
- **USWDS does:** Has no toggle button: it draws the active colours only while a button is being pressed, or for the `usa-button--active` class.
- **PathAble changes:** A button with `aria-pressed="true"` takes the active colours of its variant and a 2px ring in its text colour: set 2px in from the edge, with the pressed fill showing between them and corners that follow the button's (2px inside the border of an outline button), drawn by an `::after` pseudo-element that leaves the box unchanged; or just outside the text of an unstyled button, which has no padding for a ring inside it. In forced colours it opts out of the forced palette and is drawn in system colours, with a `Highlight` border and ring (the outside ring alone when unstyled). A disabled button keeps its disabled look, and buttons in a segmented group are left as they are.
- **Reason:** An approved brand choice: a toggle button that is on reads as held down. Colour is not the only cue (WCAG 2.2 1.4.1), and the state stays visible in forced colours, which drop box shadows.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button/src/styles/_usa-button.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
