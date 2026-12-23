# USWDS deviations: button-group

The [register guide](README.md) says how these entries are kept and numbered.

## DEV-016: Button group row gap and item margins

- **Component:** button-group
- **Claim family:** focus-visible
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button-group.scss
- **USWDS does:** Gives each item 0.25rem of margin on every side and no row gap, so stacked buttons are 0.5rem apart at most and their focus rings can touch.
- **PathAble changes:** The group has a row gap of 0.5rem, and its items have no top or bottom margin, so the gap is the whole vertical space between stacked buttons and wrapped rows.
- **Reason:** The focus ring of a focused button has to be visible on all four sides, which needs 8px between stacked buttons.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button-group/src/styles/_usa-button-group.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-017: Button group row wraps from mobile-lg

- **Component:** button-group
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button-group.scss
- **USWDS does:** Sets the group not to wrap from mobile-lg, so a row of buttons that does not fit runs past its container.
- **PathAble changes:** From mobile-lg the group wraps, so the last button moves to a new line.
- **Reason:** Long labels, more than three buttons or enlarged text would otherwise make the page scroll sideways.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button-group/src/styles/_usa-button-group.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-018: Segmented button group widths

- **Component:** button-group
- **Claim family:** reflow
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button-group.scss
- **USWDS does:** Spreads the items with `space-between` below mobile-lg, shrinks them in step from `width: 100%`, and sets button widths with rules that beat a width class such as `width-auto`.
- **PathAble changes:** Items start at the left edge (`flex-start`). Below mobile-lg items grow from zero, an item whose button has a width class takes the width of that button, and each width class is repeated for a segmented button so it wins at every viewport width.
- **Reason:** A strip of narrowed buttons has to stay joined, and labels that do not fit have to wrap inside the group, so the page does not scroll sideways.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button-group/src/styles/_usa-button-group.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-019: Segmented button group joint overlap below mobile-lg

- **Component:** button-group
- **Claim family:** non-text-contrast
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button-group.scss
- **USWDS does:** Makes each segmented button 2px wider than its item below mobile-lg and pulls it back with negative margins, so the first and last joints overlap by 3px or 4px.
- **PathAble changes:** Every button but the first is pulled 1px left, and the first and last are 1px wider than their item, so every joint overlaps by the 2px border width.
- **Reason:** Two borders drawn over each other made a divider wider than the outer border, so the button boundary was uneven.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button-group/src/styles/_usa-button-group.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-020: Segmented button group separators in forced colours

- **Component:** button-group
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button-group.scss
- **USWDS does:** Draws a separator on each button but the last, in every colour mode.
- **PathAble changes:** In forced colours the separators are not drawn.
- **Reason:** The buttons' own borders are drawn and overlap, so they already form the divider, and the separator made some dividers double.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button-group/src/styles/_usa-button-group.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-021: Segmented button group column at enlarged text

- **Component:** button-group
- **Claim family:** text-resize
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button-group.scss
- **USWDS does:** Keeps a segmented group in one row that never wraps, and each button is no narrower than its longest word, so at enlarged text on a narrow screen the strip is wider than the viewport.
- **PathAble changes:** Below a viewport width of 20em (320px at the default text size: a screen narrower than 320px, or a narrow screen with enlarged text) the strip is one joined column: each button fills the group whatever its width class, neighbours overlap by the 2px border width with no gap, only the top corners of the first button and the bottom corners of the last are rounded, and the vertical separators are not drawn.
- **Reason:** At 200% text on a 375px screen the strip was 516px to 532px wide and the page scrolled sideways (<https://github.com/PathableAI-org/styles/issues/1088>).
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button-group/src/styles/_usa-button-group.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.

## DEV-022: Segmented button group current segment in forced colours

- **Component:** button-group
- **Claim family:** forced-colours
- **Override:** packages/styles/src/pathable-component-wrappers/pathable-button-group.scss
- **USWDS does:** Leaves the filled segment to the forced colour palette, which paints it like the outline segments.
- **PathAble changes:** In forced colours the current segment, a `pathable-button` without `pathable-button--outline`, takes the system colours SelectedItem and SelectedItemText with an inset CanvasText boundary, opts out of forced colour adjustment (`forced-color-adjust: none`), and is not matched when disabled. The focus ring of a segmented button, on `:focus-visible` and `:focus-within`, is CanvasText instead of Highlight.
- **Reason:** The current view was shown by fill alone, which forced colours remove, so it looked like the other views (<https://github.com/PathableAI-org/styles/issues/648>). With forced colour adjustment on, Chromium draws its canvas text backplate inside a SelectedItem fill and the label shows as a solid rectangle, so the segment sets every colour it paints itself. Highlight is the same colour as SelectedItem, so the ring of a button beside the current one was lost against it.
- **USWDS version:** 3.14.0
- **Upstream:** `packages/usa-button-group/src/styles/_usa-button-group.scss` in USWDS 3.14.0. No issue is filed; a person decides whether to file one.
