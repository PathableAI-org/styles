# USWDS deviations: tooltip

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-tooltip-1: Tooltip shown by the hidden attribute

- **Component:** tooltip
- **Claim family:** name-role-state
- **Override:** packages/styles/src/internal/tooltip/_wrapper.scss
- **USWDS does:** Hides the body until its script adds the `is-set` and `is-visible` classes, and fades it in with those.
- **PathAble changes:** The body is shown unless it has `hidden`, with no state class and no visible fade.
- **Reason:** `@pathableai/styles` ships no script, and a closed tooltip left in the layout stays in the accessibility tree.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-tooltip/src/styles/_usa-tooltip.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-tooltip-2: Tooltip text wraps

- **Component:** tooltip
- **Claim family:** text-resize
- **Override:** packages/styles/src/internal/tooltip/_wrapper.scss
- **USWDS does:** Keeps the text on one line, and wraps it only after its script finds no position that fits the viewport.
- **PathAble changes:** The text always wraps, within a largest width.
- **Reason:** Without the script, one long line runs off the viewport at 200% text or a narrow width and is lost.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-tooltip/src/styles/_usa-tooltip.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-tooltip-3: Tooltip placed by its modifier class

- **Component:** tooltip
- **Claim family:** reflow
- **Override:** packages/styles/src/internal/tooltip/_wrapper.scss
- **USWDS does:** Positions the body with inline styles from its script, and moves it to another side when the viewport would clip it.
- **PathAble changes:** The stylesheet places the body on the side its modifier names, centred on the trigger with room for its focus ring, never moves it, and removes the trigger's end margin.
- **Reason:** The markup allows no inline style, so an unpositioned body would cover the trigger. Keeping the side is a recorded limit: the application leaves room for the tooltip.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-tooltip/src/index.js` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-tooltip-4: Tooltip edge in forced colours

- **Component:** tooltip
- **Claim family:** forced-colours
- **Override:** packages/styles/src/internal/tooltip/_wrapper.scss
- **USWDS does:** Marks the body out from the page by its background colour alone.
- **PathAble changes:** In forced colours the body has a 1px outline in `CanvasText`.
- **Reason:** Forced colours replaces the background with the page's, which leaves the tooltip text with no edge against the text it covers.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-tooltip/src/styles/_usa-tooltip.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
