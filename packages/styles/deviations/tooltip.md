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
- **PathAble changes:** The stylesheet prefers the side the body's modifier names, with room for the trigger's focus ring, and removes the trigger's end margin. With CSS anchor positioning, scoped to each tooltip, it takes the opposite side and then below the button when the viewport would clip the body, and a body above or below also shifts sideways; its width is the room that side gives. The transparent strip the pointer crosses surrounds the body, and the body has no arrow. Without anchor positioning the body stays on the named side, with its arrow.
- **Reason:** The markup allows no inline style, so an unpositioned body would cover the trigger, and one that keeps its side runs off the viewport. The stylesheet cannot turn the arrow to the side the browser chose. Keeping the side in browsers without anchor positioning is a recorded limit: the application leaves room for the tooltip there. With anchor positioning the body is fixed, so an ancestor that contains fixed-position elements, such as one with a `transform`, `filter`, `contain` or `container-type`, confines it to that ancestor; inside one no larger than the trigger it covers the trigger. That is a recorded limit too: the application does not put the tooltip inside such an element.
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

## DEV-tooltip-5: Tooltip text in the brand body font

- **Component:** tooltip
- **Claim family:** text-contrast
- **Override:** packages/styles/src/internal/tooltip/_wrapper.scss
- **USWDS does:** Sets the body's colour and size but no font family, so the text takes whatever font the page around it has.
- **PathAble changes:** The body's `font-family` is the PathAble body font, `var(--pathable-font-body)`, as the accordion button (DEV-122) and the date range picker set it.
- **Reason:** An approved PathAble brand choice that USWDS settings cannot express: without it the tooltip text renders in the browser's default serif beside the Nunito button label. Text contrast measures the text as rendered, so the font decides its size and weight.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-tooltip/src/styles/_usa-tooltip.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
